import { useEffect, useId, useState, type FormEvent } from "react";
import { useAuthStore, type AuthView } from "../../store/authStore";

const COPY: Record<AuthView, { title: string; description: string; submit: string }> = {
  login: {
    title: "Log in",
    description: "This admin panel is a public demo. Log in to resolve and reopen tickets.",
    submit: "Log in",
  },
  signup: {
    title: "Create an account",
    description:
      "Anyone can create one to try the admin actions. Use a real email if you want to try password reset.",
    submit: "Create account",
  },
  forgot: {
    title: "Reset your password",
    description: "Enter your account email and we'll send you a link to set a new password.",
    submit: "Send reset link",
  },
};

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20";
const linkClass = "font-medium text-indigo-600 hover:text-indigo-700";

// Opened by authStore.requireAuth when a logged-out visitor tries an admin action.
// One dialog with three views: log in, create an account, forgot password.
export const AuthModal = () => {
  const isOpen = useAuthStore((s) => s.isModalOpen);
  const view = useAuthStore((s) => s.view);
  const error = useAuthStore((s) => s.error);
  const isSubmitting = useAuthStore((s) => s.isSubmitting);
  const resetEmailSentTo = useAuthStore((s) => s.resetEmailSentTo);
  const { closeModal, setView, login, signup, forgotPassword } = useAuthStore.getState();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // Unique ids tie the "Password" label and the hint to the input (see the password field below).
  const passwordId = useId();
  const passwordHintId = useId();

  // Escape closes the dialog, like a native one.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeModal();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, closeModal]);

  // Never keep a typed password around once the dialog closes.
  useEffect(() => {
    if (!isOpen) setPassword("");
  }, [isOpen]);

  if (!isOpen) return null;
  const copy = COPY[view];

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (view === "login") void login(email, password);
    else if (view === "signup") void signup(email, password);
    else void forgotPassword(email);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
        onClick={closeModal}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
        className="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl ring-1 ring-slate-200"
      >
        <button
          type="button"
          onClick={closeModal}
          aria-label="Close"
          className="absolute top-3 right-3 rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
            <path d="M4.3 4.3a1 1 0 0 1 1.4 0L10 8.6l4.3-4.3a1 1 0 1 1 1.4 1.4L11.4 10l4.3 4.3a1 1 0 0 1-1.4 1.4L10 11.4l-4.3 4.3a1 1 0 0 1-1.4-1.4L8.6 10 4.3 5.7a1 1 0 0 1 0-1.4Z" />
          </svg>
        </button>

        <h2 id="auth-title" className="text-lg font-semibold text-slate-900">
          {copy.title}
        </h2>
        <p className="mt-1 text-sm text-slate-500">{copy.description}</p>

        {view === "forgot" && resetEmailSentTo ? (
          <div className="mt-5 space-y-4">
            <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 ring-1 ring-emerald-200">
              If an account exists for <strong>{resetEmailSentTo}</strong>, a reset link is on its
              way. It works once, for 30 minutes.
            </p>
            <button
              type="button"
              onClick={() => setView("login")}
              className={"text-sm " + linkClass}
            >
              Back to log in
            </button>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="mt-5 space-y-4">
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-700">Email</span>
              <input
                type="email"
                required
                autoFocus
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            </label>

            {view !== "forgot" && (
              // Not one <label> around everything: a label belongs to the first control inside it,
              // which would be the "Forgot password?" button, not the input. So the label points
              // at the input by id, the button sits beside it, and the hint is read as a description.
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label htmlFor={passwordId} className="text-sm font-medium text-slate-700">
                    Password
                  </label>
                  {view === "login" && (
                    <button
                      type="button"
                      onClick={() => setView("forgot")}
                      className={"text-xs " + linkClass}
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  id={passwordId}
                  type="password"
                  required
                  minLength={view === "signup" ? 8 : undefined}
                  autoComplete={view === "signup" ? "new-password" : "current-password"}
                  aria-describedby={view === "signup" ? passwordHintId : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={inputClass}
                />
                {view === "signup" && (
                  <p id={passwordHintId} className="mt-1 text-xs text-slate-500">
                    At least 8 characters.
                  </p>
                )}
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
            >
              {isSubmitting ? "Please wait…" : copy.submit}
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-sm text-slate-500">
          {view === "signup" ? (
            <>
              Already have an account?{" "}
              <button type="button" onClick={() => setView("login")} className={linkClass}>
                Log in
              </button>
            </>
          ) : (
            <>
              New here?{" "}
              <button type="button" onClick={() => setView("signup")} className={linkClass}>
                Create an account
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  );
};
