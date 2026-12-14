import { useAuthStore } from "../../store/authStore";

// Top of every admin page. Logged out: says the panel is a read-only demo and offers a login.
// Logged in: who you are and a logout button.
export const AccountBar = () => {
  const user = useAuthStore((s) => s.user);
  const isReady = useAuthStore((s) => s.isReady);
  const openModal = useAuthStore((s) => s.openModal);
  const logout = useAuthStore((s) => s.logout);

  // Wait for /me, so a logged-in admin doesn't see the "read-only" banner flash on reload.
  if (!isReady) return <div className="mb-6 h-10" aria-hidden="true" />;

  if (user) {
    return (
      <div className="mb-6 flex h-10 items-center justify-end gap-3 text-sm text-slate-600">
        <span className="truncate">
          Signed in as <span className="font-medium text-slate-900">{user.email}</span>
        </span>
        <button
          type="button"
          onClick={() => void logout()}
          className="rounded-full bg-white px-3 py-1.5 text-xs font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50"
        >
          Log out
        </button>
      </div>
    );
  }

  return (
    <div className="mb-6 flex flex-col gap-3 rounded-xl bg-indigo-50 px-4 py-3 text-sm text-indigo-900 ring-1 ring-indigo-200 sm:flex-row sm:items-center sm:justify-between">
      <p>
        <span className="font-semibold">Read-only demo.</span> Look around freely. Log in or create
        an account to resolve and reopen tickets.
      </p>
      <div className="flex shrink-0 gap-2">
        <button
          type="button"
          onClick={() => openModal("login")}
          className="rounded-full bg-white px-3 py-1.5 text-xs font-medium text-indigo-700 ring-1 ring-indigo-200 hover:bg-indigo-100"
        >
          Log in
        </button>
        <button
          type="button"
          onClick={() => openModal("signup")}
          className="rounded-full bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
        >
          Create account
        </button>
      </div>
    </div>
  );
};
