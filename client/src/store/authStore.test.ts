import { beforeEach, describe, expect, it, vi } from "vitest";
import * as authApi from "../api/auth";
import { HttpError } from "../api/http";
import { useAuthStore } from "./authStore";

vi.mock("../api/auth", () => ({
  getMe: vi.fn(),
  signup: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
  forgotPassword: vi.fn(),
  resetPassword: vi.fn(),
}));
const api = vi.mocked(authApi);

const user = { id: "user-1", email: "staff@example.com", role: "user" as const };
const state = () => useAuthStore.getState();

beforeEach(() => {
  // Reset, not just clear: also drops queued mockResolvedValueOnce answers a test left unused.
  vi.resetAllMocks();
  useAuthStore.setState(useAuthStore.getInitialState(), true);
});

describe("loadUser", () => {
  it("loads the logged-in user and marks auth as ready", async () => {
    api.getMe.mockResolvedValue({ user });
    await state().loadUser();
    expect(state()).toMatchObject({ user, isReady: true });
  });

  it("is ready (logged out) even when /me fails, so the UI doesn't wait forever", async () => {
    api.getMe.mockRejectedValue(new Error("offline"));
    await state().loadUser();
    expect(state()).toMatchObject({ user: null, isReady: true });
  });
});

describe("requireAuth", () => {
  it("runs the action at once when logged in", async () => {
    useAuthStore.setState({ user });
    const action = vi.fn(async () => undefined);

    await state().requireAuth(action);

    expect(action).toHaveBeenCalledTimes(1);
    expect(state().isModalOpen).toBe(false);
  });

  it("asks a logged-out visitor to log in, then runs the action once they're in", async () => {
    const action = vi.fn(async () => undefined);

    await state().requireAuth(action);

    expect(action).not.toHaveBeenCalled();
    expect(state()).toMatchObject({ isModalOpen: true, view: "login" });

    api.login.mockResolvedValue({ user });
    await state().login(user.email, "correct-password");

    expect(action).toHaveBeenCalledTimes(1);
    expect(state()).toMatchObject({ user, isModalOpen: false, pendingAction: undefined });
  });

  it("also runs the action after the visitor creates an account instead", async () => {
    const action = vi.fn(async () => undefined);
    await state().requireAuth(action);

    api.signup.mockResolvedValue({ user });
    await state().signup(user.email, "long-enough");

    expect(action).toHaveBeenCalledTimes(1);
  });

  it("drops the action when the visitor closes the dialog instead", async () => {
    const action = vi.fn(async () => undefined);
    await state().requireAuth(action);

    state().closeModal();
    api.login.mockResolvedValue({ user });
    await state().login(user.email, "correct-password");

    expect(action).not.toHaveBeenCalled();
  });
});

describe("login", () => {
  it("keeps the dialog open with the server's message when it fails, and runs nothing", async () => {
    const action = vi.fn(async () => undefined);
    await state().requireAuth(action);
    api.login.mockRejectedValue(new HttpError("Wrong email or password.", 401));

    await state().login(user.email, "wrong-password");

    expect(state()).toMatchObject({
      user: null,
      isModalOpen: true,
      isSubmitting: false,
      error: "Wrong email or password.",
    });
    expect(action).not.toHaveBeenCalled();
  });

  it("is busy while the request is in flight", async () => {
    let busyDuringRequest: boolean | undefined;
    api.login.mockImplementation(async () => {
      busyDuringRequest = state().isSubmitting;
      return { user };
    });

    await state().login(user.email, "correct-password");

    expect(busyDuringRequest).toBe(true);
    expect(state().isSubmitting).toBe(false);
  });
});

describe("dialog views", () => {
  it("clears the error and the 'email sent' notice when switching views", () => {
    useAuthStore.setState({ error: "Wrong email or password.", resetEmailSentTo: "a@b.co" });

    state().setView("signup");

    expect(state()).toMatchObject({
      view: "signup",
      error: undefined,
      resetEmailSentTo: undefined,
    });
  });
});

describe("forgotPassword", () => {
  it("remembers where the link was sent, to show 'check your inbox'", async () => {
    api.forgotPassword.mockResolvedValue({ ok: true });
    await state().forgotPassword("staff@example.com");
    expect(state().resetEmailSentTo).toBe("staff@example.com");
  });

  it("shows the error and no 'email sent' notice when the request fails", async () => {
    api.forgotPassword.mockRejectedValue(new HttpError("Too many attempts.", 429));
    await state().forgotPassword("staff@example.com");
    expect(state().error).toBe("Too many attempts.");
    expect(state().resetEmailSentTo).toBeUndefined();
  });
});

describe("resetPassword", () => {
  it("logs the user in and reports success", async () => {
    api.resetPassword.mockResolvedValue({ user });
    expect(await state().resetPassword("token", "new-password")).toBe(true);
    expect(state().user).toEqual(user);
  });

  it("reports failure with the server's message for a used or expired link", async () => {
    api.resetPassword.mockRejectedValue(new HttpError("This reset link is invalid.", 400));
    expect(await state().resetPassword("token", "new-password")).toBe(false);
    expect(state()).toMatchObject({ user: null, error: "This reset link is invalid." });
  });
});

describe("logout", () => {
  it("logs out here even when the request fails, so the UI never looks logged in", async () => {
    useAuthStore.setState({ user });
    api.logout.mockRejectedValue(new Error("offline"));

    await state().logout();

    expect(state().user).toBeNull();
  });
});

describe("sessionExpired", () => {
  it("logs out here and opens the login dialog", () => {
    useAuthStore.setState({ user });
    state().sessionExpired();
    expect(state()).toMatchObject({ user: null, isModalOpen: true, view: "login" });
  });

  it("runs the refused request again once the visitor logs back in", async () => {
    useAuthStore.setState({ user });
    const retry = vi.fn(async () => undefined);

    state().sessionExpired(retry);
    expect(retry).not.toHaveBeenCalled();

    api.login.mockResolvedValue({ user });
    await state().login(user.email, "correct-password");

    expect(retry).toHaveBeenCalledTimes(1);
  });
});
