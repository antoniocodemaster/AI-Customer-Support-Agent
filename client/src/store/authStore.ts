import { create } from "zustand";
import * as authApi from "../api/auth";
import type { User } from "../api/auth";

export type AuthView = "login" | "signup" | "forgot";

type AuthState = {
  user: User | null;
  /** False until /me has answered, so the UI doesn't flash "logged out" on reload. */
  isReady: boolean;
  isModalOpen: boolean;
  view: AuthView;
  isSubmitting: boolean;
  error?: string;
  /** Set after a forgot-password request, to show "check your inbox". */
  resetEmailSentTo?: string;
  /** What the visitor tried to do before logging in. It runs once they are in. */
  pendingAction?: () => Promise<void>;
  loadUser: () => Promise<void>;
  /** Runs `action` when logged in; otherwise opens the login modal and runs it after login. */
  requireAuth: (action: () => Promise<void>) => Promise<void>;
  openModal: (view?: AuthView) => void;
  closeModal: () => void;
  setView: (view: AuthView) => void;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string) => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  resetPassword: (token: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  /**
   * Called when the server says the session is gone (401): log out here and ask again.
   * `retry` is the request that was refused; it runs once the visitor is back in, so their click isn't lost.
   */
  sessionExpired: (retry?: () => Promise<void>) => void;
};

export const useAuthStore = create<AuthState>((set, get) => {
  /** Shared submit handling for the forms: busy flag and the server's error message. */
  const submit = async (task: () => Promise<void>) => {
    set({ isSubmitting: true, error: undefined });
    try {
      await task();
      return true;
    } catch (err) {
      set({ error: err instanceof Error ? err.message : String(err) });
      return false;
    } finally {
      set({ isSubmitting: false });
    }
  };

  /** After login or sign-up: close the modal and finish what the visitor was trying to do. */
  const signedIn = async (user: User) => {
    const { pendingAction } = get();
    set({ user, isModalOpen: false, pendingAction: undefined });
    await pendingAction?.();
  };

  return {
    user: null,
    isReady: false,
    isModalOpen: false,
    view: "login",
    isSubmitting: false,

    loadUser: async () => {
      try {
        const { user } = await authApi.getMe();
        set({ user });
      } catch {
        set({ user: null });
      } finally {
        set({ isReady: true });
      }
    },

    requireAuth: async (action) => {
      if (get().user) {
        await action();
        return;
      }
      set({ pendingAction: action });
      get().openModal("login");
    },

    openModal: (view = "login") =>
      set({ isModalOpen: true, view, error: undefined, resetEmailSentTo: undefined }),

    closeModal: () => set({ isModalOpen: false, pendingAction: undefined, error: undefined }),

    setView: (view) => set({ view, error: undefined, resetEmailSentTo: undefined }),

    login: async (email, password) => {
      let user: User | undefined;
      await submit(async () => {
        user = (await authApi.login(email, password)).user;
      });
      if (user) await signedIn(user);
    },

    signup: async (email, password) => {
      let user: User | undefined;
      await submit(async () => {
        user = (await authApi.signup(email, password)).user;
      });
      if (user) await signedIn(user);
    },

    forgotPassword: async (email) => {
      await submit(async () => {
        await authApi.forgotPassword(email);
        set({ resetEmailSentTo: email });
      });
    },

    resetPassword: (token, password) =>
      submit(async () => {
        const { user } = await authApi.resetPassword(token, password);
        set({ user });
      }),

    logout: async () => {
      await authApi.logout().catch(() => undefined);
      set({ user: null });
    },

    sessionExpired: (retry) => {
      set({ user: null, pendingAction: retry });
      get().openModal("login");
    },
  };
});
