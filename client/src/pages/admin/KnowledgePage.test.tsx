import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as adminApi from "../../api/admin";
import type { KnowledgeDocument } from "../../api/admin";
import * as authApi from "../../api/auth";
import type { User } from "../../api/auth";
import { HttpError } from "../../api/http";
import { AuthModal } from "../../components/admin/AuthModal";
import { useAdminStore } from "../../store/adminStore";
import { useAuthStore } from "../../store/authStore";
import { KnowledgePage } from "./KnowledgePage";

vi.mock("../../api/admin", () => ({ getDocuments: vi.fn(), updateDocument: vi.fn() }));
vi.mock("../../api/auth", () => ({ login: vi.fn() }));
const admin = vi.mocked(adminApi);
const auth = vi.mocked(authApi);

const returns: KnowledgeDocument = {
  id: "returns",
  title: "Returns and refunds",
  content: "Return items within 30 days.",
  updatedAt: "2026-12-15T10:00:00.000Z",
  chunkCount: 1,
};
const shipping: KnowledgeDocument = {
  ...returns,
  id: "shipping",
  title: "Shipping",
  content: "Standard shipping takes 3–5 days.",
};
const owner: User = { id: "user-1", email: "owner@example.com", role: "admin" };

const renderPage = async (user: User | null) => {
  useAuthStore.setState({ user, isReady: true });
  render(
    <>
      <KnowledgePage />
      <AuthModal />
    </>,
  );
  await screen.findByText(returns.content);
};

const editor = () => screen.getByRole("textbox", { name: "Returns and refunds (Markdown)" });

/** Opens the returns document, changes 30 days to 10 and presses Save. */
const changeReturnWindow = async () => {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Edit Returns and refunds" }));
  await user.clear(editor());
  await user.type(editor(), "Return items within 10 days.");
  await user.click(screen.getByRole("button", { name: "Save" }));
  return user;
};

beforeEach(() => {
  vi.resetAllMocks();
  useAdminStore.setState(useAdminStore.getInitialState(), true);
  useAuthStore.setState(useAuthStore.getInitialState(), true);
  admin.getDocuments.mockResolvedValue([returns, shipping]);
});

describe("reading the knowledge base", () => {
  it.each([
    ["a logged-out visitor", null],
    ["a logged-in user who isn't an admin", { ...owner, role: "user" as const }],
  ])("shows every document to %s, without edit buttons", async (_who, user) => {
    await renderPage(user);

    expect(screen.getByText(shipping.content)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Edit/ })).not.toBeInTheDocument();
  });
});

describe("an admin editing a document", () => {
  it("saves the new text and shows it", async () => {
    admin.updateDocument.mockResolvedValue({ ...returns, content: "Return items within 10 days." });
    await renderPage(owner);

    await changeReturnWindow();

    expect(admin.updateDocument).toHaveBeenCalledWith("returns", "Return items within 10 days.");
    const card = within(screen.getByRole("article", { name: "Returns and refunds" }));
    expect(await card.findByText("Return items within 10 days.")).toBeInTheDocument();
    expect(card.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.getByText(shipping.content)).toBeInTheDocument();
  });

  it("keeps the draft and shows the error when saving fails", async () => {
    admin.updateDocument.mockRejectedValue(new HttpError("Connection error.", 500));
    await renderPage(owner);

    await changeReturnWindow();

    expect(await screen.findByRole("alert")).toHaveTextContent("Connection error.");
    expect(editor()).toHaveValue("Return items within 10 days.");
  });

  it("changes nothing on Cancel", async () => {
    await renderPage(owner);
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Edit Returns and refunds" }));
    await user.type(editor(), " Extra text.");
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.getByText(returns.content)).toBeInTheDocument();
    expect(admin.updateDocument).not.toHaveBeenCalled();
  });

  it("can't save an unchanged or empty document", async () => {
    await renderPage(owner);
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Edit Returns and refunds" }));
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();

    await user.clear(editor());
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });

  it("keeps the draft when the session expired, and saves it after logging back in", async () => {
    admin.updateDocument
      .mockRejectedValueOnce(new HttpError("Please log in to do that.", 401))
      .mockResolvedValueOnce({ ...returns, content: "Return items within 10 days." });
    auth.login.mockResolvedValue({ user: owner });
    await renderPage(owner);

    const user = await changeReturnWindow();
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(editor()).toHaveValue("Return items within 10 days.");

    await user.type(screen.getByRole("textbox", { name: "Email" }), owner.email);
    await user.type(screen.getByLabelText("Password", { selector: "input" }), "correct-password");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(admin.updateDocument).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(await screen.findByText("Return items within 10 days.")).toBeInTheDocument();
  });
});
