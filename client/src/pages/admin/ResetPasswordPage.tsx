import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { AdminPageHeader } from "../../components/admin/AdminPageHeader";
import { useAuthStore } from "../../store/authStore";

// Opened from the link in the password reset email: /admin/reset-password?token=...
export const ResetPasswordPage = () => {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const navigate = useNavigate();
  const resetPassword = useAuthStore((s) => s.resetPassword);
  const isSubmitting = useAuthStore((s) => s.isSubmitting);
  const error = useAuthStore((s) => s.error);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [mismatch, setMismatch] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      setMismatch(true);
      return;
    }
    setMismatch(false);
    // The server logs this browser in with the new password, so go straight to the panel.
    if (await resetPassword(token, password)) navigate("/admin", { replace: true });
  };

  return (
    <section className="max-w-md">
      <AdminPageHeader
        title="Set a new password"
        description="Choose a new password for your admin account. Every other device gets logged out."
      />
      {!token ? (
        <p className="text-sm text-slate-600">
          This link is missing its reset token. Ask for a new one from the{" "}
          <Link to="/admin" className="font-medium text-indigo-600 hover:text-indigo-700">
            log in dialog
          </Link>
          .
        </p>
      ) : (
        <form
          onSubmit={onSubmit}
          className="space-y-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200"
        >
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">New password</span>
            <input
              type="password"
              required
              minLength={8}
              autoFocus
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
            <span className="mt-1 block text-xs text-slate-500">At least 8 characters.</span>
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">Repeat it</span>
            <input
              type="password"
              required
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </label>
          {(mismatch || error) && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200"
            >
              {mismatch ? "The two passwords don't match." : error}
            </p>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
          >
            {isSubmitting ? "Saving…" : "Save new password"}
          </button>
        </form>
      )}
    </section>
  );
};
