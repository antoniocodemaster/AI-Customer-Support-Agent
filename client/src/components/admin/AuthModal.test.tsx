import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as adminApi from "../../api/admin";
import * as authApi from "../../api/auth";
import { HttpError } from "../../api/http";
import { useAdminStore } from "../../store/adminStore";
import { useAuthStore } from "../../store/authStore";
import { AuthModal } from "./AuthModal";
import { TicketStatusButton } from "./TicketStatusButton";

vi.mock("../../api/admin", () => ({ updateTicketStatus: vi.fn() }));
vi.mock("../../api/auth", () => ({
  login: vi.fn(),
  signup: vi.fn(),
  forgotPassword: vi.fn(),
}));
const admin = vi.mocked(adminApi);
const auth = vi.mocked(authApi);

const staff = { id: "user-1", email: "staff@example.com", role: "user" as const };

// The tickets page renders both: the button and, at the app's top level, the dialog.
const renderTicketPage = () =>
  render(
    <>
      <TicketStatusButton ticketId="t1" status="open" />
      <AuthModal />
    </>,
  );

const dialog = () => screen.queryByRole("dialog");
const emailInput = () => screen.getByRole("textbox", { name: "Email" });
// The password box must be the control its "Password" label names (a screen reader reads it,
// and clicking the label focuses it), not the "Forgot password?" button next to it.
const passwordInput = () => screen.getByLabelText("Password", { selector: "input" });

beforeEach(() => {
  vi.resetAllMocks();
  useAuthStore.setState(useAuthStore.getInitialState(), true);
  useAdminStore.setState(useAdminStore.getInitialState(), true);
  admin.updateTicketStatus.mockResolvedValue({
    id: "t1",
    conversationId: "conv-1",
    reason: "Refund",
    status: "resolved",
    createdAt: "",
  });
});

describe("a logged-out visitor resolving a ticket", () => {
  it("logs in through the dialog, then the ticket is resolved without a second click", async () => {
    auth.login.mockResolvedValue({ user: staff });
    const user = userEvent.setup();
    renderTicketPage();

    await user.click(screen.getByRole("button", { name: "Mark resolved" }));

    expect(admin.updateTicketStatus).not.toHaveBeenCalled();
    expect(dialog()).toHaveAccessibleName("Log in");

    await user.type(emailInput(), staff.email);
    await user.type(passwordInput(), "correct-password");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(auth.login).toHaveBeenCalledWith(staff.email, "correct-password");
    expect(admin.updateTicketStatus).toHaveBeenCalledWith("t1", "resolved");
    expect(dialog()).not.toBeInTheDocument();
  });

  it("shows the server's error and changes nothing when the password is wrong", async () => {
    auth.login.mockRejectedValue(new HttpError("Wrong email or password.", 401));
    const user = userEvent.setup();
    renderTicketPage();

    await user.click(screen.getByRole("button", { name: "Mark resolved" }));
    await user.type(emailInput(), staff.email);
    await user.type(passwordInput(), "wrong-password");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Wrong email or password.");
    expect(dialog()).toBeInTheDocument();
    expect(admin.updateTicketStatus).not.toHaveBeenCalled();
  });

  it("changes nothing when the visitor closes the dialog with Escape", async () => {
    const user = userEvent.setup();
    renderTicketPage();

    await user.click(screen.getByRole("button", { name: "Mark resolved" }));
    await user.keyboard("{Escape}");

    expect(dialog()).not.toBeInTheDocument();
    expect(useAuthStore.getState().pendingAction).toBeUndefined();
  });

  it("works straight away for a logged-in user, with no dialog", async () => {
    useAuthStore.setState({ user: staff });
    const user = userEvent.setup();
    renderTicketPage();

    await user.click(screen.getByRole("button", { name: "Mark resolved" }));

    expect(admin.updateTicketStatus).toHaveBeenCalledWith("t1", "resolved");
    expect(dialog()).not.toBeInTheDocument();
  });
});

describe("AuthModal views", () => {
  it("clicking the word 'Password' focuses the password box, not 'Forgot password?'", async () => {
    useAuthStore.getState().openModal("login");
    const user = userEvent.setup();
    render(<AuthModal />);

    await user.click(screen.getByText("Password", { selector: "label, label *" }));

    expect(useAuthStore.getState().view).toBe("login");
    expect(passwordInput()).toHaveFocus();
  });

  it("creates an account from the sign-up view", async () => {
    auth.signup.mockResolvedValue({ user: staff });
    useAuthStore.getState().openModal("login");
    const user = userEvent.setup();
    render(<AuthModal />);

    await user.click(screen.getByRole("button", { name: "Create an account" }));
    expect(dialog()).toHaveAccessibleName("Create an account");

    await user.type(emailInput(), staff.email);
    await user.type(passwordInput(), "long-enough");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(auth.signup).toHaveBeenCalledWith(staff.email, "long-enough");
    expect(useAuthStore.getState().user).toEqual(staff);
  });

  it("sends a reset link from the forgot-password view and says where it went", async () => {
    auth.forgotPassword.mockResolvedValue({ ok: true });
    useAuthStore.getState().openModal("login");
    const user = userEvent.setup();
    render(<AuthModal />);

    await user.click(screen.getByRole("button", { name: "Forgot password?" }));
    expect(screen.queryByLabelText("Password", { selector: "input" })).not.toBeInTheDocument();

    await user.type(emailInput(), staff.email);
    await user.click(screen.getByRole("button", { name: "Send reset link" }));

    expect(auth.forgotPassword).toHaveBeenCalledWith(staff.email);
    expect(screen.getByText(/a reset link is on its way/)).toHaveTextContent(staff.email);
  });

  it("forgets the typed password when the dialog closes", async () => {
    useAuthStore.getState().openModal("login");
    const user = userEvent.setup();
    render(<AuthModal />);

    await user.type(passwordInput(), "secret-password");
    await user.click(screen.getByRole("button", { name: "Close" }));
    useAuthStore.getState().openModal("login");

    expect(await screen.findByLabelText("Password", { selector: "input" })).toHaveValue("");
  });
});
