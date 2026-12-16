import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as authApi from "../../api/auth";
import { HttpError } from "../../api/http";
import { useAuthStore } from "../../store/authStore";
import { ResetPasswordPage } from "./ResetPasswordPage";

vi.mock("../../api/auth", () => ({ resetPassword: vi.fn() }));
const auth = vi.mocked(authApi);

const token = "a".repeat(64);

// The page reads ?token= from the URL and redirects on success, so it needs a router.
// MemoryRouter is a router that lives in memory, starting at the URL the test gives it.
const openResetLink = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/admin/reset-password" element={<ResetPasswordPage />} />
        <Route path="/admin" element={<p>Admin overview</p>} />
      </Routes>
    </MemoryRouter>,
  );

// The first label also holds the "At least 8 characters." hint, so match its start.
const newPassword = () => screen.getByLabelText(/^New password/);
const repeatPassword = () => screen.getByLabelText("Repeat it");
const save = () => screen.getByRole("button", { name: "Save new password" });

beforeEach(() => {
  vi.resetAllMocks();
  useAuthStore.setState(useAuthStore.getInitialState(), true);
});

describe("ResetPasswordPage", () => {
  it("saves the new password with the link's token and opens the admin panel", async () => {
    auth.resetPassword.mockResolvedValue({
      user: { id: "user-1", email: "staff@example.com", role: "user" as const },
    });
    const user = userEvent.setup();
    openResetLink(`/admin/reset-password?token=${token}`);

    await user.type(newPassword(), "new-password");
    await user.type(repeatPassword(), "new-password");
    await user.click(save());

    expect(auth.resetPassword).toHaveBeenCalledWith(token, "new-password");
    expect(await screen.findByText("Admin overview")).toBeInTheDocument();
  });

  it("catches a typo before asking the server", async () => {
    const user = userEvent.setup();
    openResetLink(`/admin/reset-password?token=${token}`);

    await user.type(newPassword(), "new-password");
    await user.type(repeatPassword(), "new-pasword");
    await user.click(save());

    expect(screen.getByRole("alert")).toHaveTextContent("The two passwords don't match.");
    expect(auth.resetPassword).not.toHaveBeenCalled();
  });

  it("stays on the page with the server's message for a used or expired link", async () => {
    auth.resetPassword.mockRejectedValue(
      new HttpError("This reset link is invalid or has expired. Please ask for a new one.", 400),
    );
    const user = userEvent.setup();
    openResetLink(`/admin/reset-password?token=${token}`);

    await user.type(newPassword(), "new-password");
    await user.type(repeatPassword(), "new-password");
    await user.click(save());

    expect(await screen.findByRole("alert")).toHaveTextContent(/invalid or has expired/);
    expect(screen.queryByText("Admin overview")).not.toBeInTheDocument();
  });

  it("explains what to do when the link has no token", () => {
    openResetLink("/admin/reset-password");

    expect(screen.getByText(/missing its reset token/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save new password" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "log in dialog" })).toHaveAttribute("href", "/admin");
  });
});
