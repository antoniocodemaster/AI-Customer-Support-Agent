import { beforeEach, describe, expect, it, vi } from "vitest";
import * as adminApi from "../api/admin";
import type { ConversationDetail, Ticket, TicketListItem } from "../api/admin";
import * as authApi from "../api/auth";
import { HttpError } from "../api/http";
import { useAdminStore } from "./adminStore";
import { useAuthStore } from "./authStore";

vi.mock("../api/admin", () => ({
  getStats: vi.fn(),
  getConversations: vi.fn(),
  getConversationDetail: vi.fn(),
  getTickets: vi.fn(),
  updateTicketStatus: vi.fn(),
  getOrders: vi.fn(),
}));
const api = vi.mocked(adminApi);
// The session-expiry test logs back in through authStore, which calls this module.
vi.mock("../api/auth", () => ({ login: vi.fn() }));
const auth = vi.mocked(authApi);

const ticket = (id: string, status: Ticket["status"] = "open"): Ticket => ({
  id,
  conversationId: "conv-1",
  reason: "Refund",
  status,
  createdAt: "2026-12-13T10:00:00.000Z",
});
const listItem = (id: string, status: Ticket["status"] = "open"): TicketListItem => ({
  ...ticket(id, status),
  firstCustomerMessage: "Where is my order?",
});

const state = () => useAdminStore.getState();

beforeEach(() => {
  // Reset, not just clear: also drops queued mockResolvedValueOnce answers a test left unused.
  vi.resetAllMocks();
  useAdminStore.setState(useAdminStore.getInitialState(), true);
  useAuthStore.setState(useAuthStore.getInitialState(), true);
});

describe("loading and errors", () => {
  it("is busy while loading and stores the result", async () => {
    const stats = { conversations: 3, messages: 12, openTickets: 1, tickets: 2, orders: 5 };
    let busyDuringRequest: boolean | undefined;
    api.getStats.mockImplementation(async () => {
      busyDuringRequest = state().isLoading;
      return stats;
    });

    await state().loadStats();

    expect(busyDuringRequest).toBe(true);
    expect(state()).toMatchObject({ stats, isLoading: false, error: undefined });
  });

  it("shows the server's message when a request fails", async () => {
    api.getOrders.mockRejectedValue(new HttpError("Internal error", 500));
    await state().loadOrders();
    expect(state()).toMatchObject({ error: "Internal error", isLoading: false });
  });

  it("asks the visitor to log in again when the session is gone (401), instead of an error", async () => {
    useAuthStore.setState({
      user: { id: "user-1", email: "staff@example.com", role: "user" as const },
    });
    api.updateTicketStatus.mockRejectedValue(new HttpError("Please log in to do that.", 401));

    await state().setTicketStatus("t1", "resolved");

    expect(state().error).toBeUndefined();
    expect(useAuthStore.getState()).toMatchObject({ user: null, isModalOpen: true });
  });

  it("forgets the previous conversation while the next one loads", async () => {
    useAdminStore.setState({
      conversation: { id: "old", createdAt: "", messages: [], tickets: [] },
    });
    let shownWhileLoading: ConversationDetail | undefined;
    api.getConversationDetail.mockImplementation(async (id) => {
      shownWhileLoading = state().conversation;
      return { id, createdAt: "", messages: [], tickets: [] };
    });

    await state().loadConversation("new");

    expect(shownWhileLoading).toBeUndefined();
    expect(state().conversation?.id).toBe("new");
  });
});

describe("session expired on the server", () => {
  // The client still thinks it's logged in, so the click goes straight to the server,
  // which refuses it. After logging in again, the same change must go through without
  // a second click.
  it("resolves the ticket after the visitor logs back in", async () => {
    const staff = { id: "user-1", email: "staff@example.com", role: "user" as const };
    useAuthStore.setState({ user: staff });
    useAdminStore.setState({ ticketFilter: "open", tickets: [listItem("t1")] });
    api.updateTicketStatus
      .mockRejectedValueOnce(new HttpError("Please log in to do that.", 401))
      .mockResolvedValueOnce(ticket("t1", "resolved"));

    await state().setTicketStatus("t1", "resolved");
    expect(state().tickets.map((t) => t.id)).toEqual(["t1"]);
    expect(useAuthStore.getState().isModalOpen).toBe(true);

    auth.login.mockResolvedValue({ user: staff });
    await useAuthStore.getState().login(staff.email, "correct-password");

    expect(api.updateTicketStatus).toHaveBeenCalledTimes(2);
    expect(api.updateTicketStatus).toHaveBeenLastCalledWith("t1", "resolved");
    expect(state().tickets).toEqual([]);
    expect(useAuthStore.getState().isModalOpen).toBe(false);
  });

  it("drops the change if the visitor closes the login dialog instead", async () => {
    useAuthStore.setState({
      user: { id: "user-1", email: "staff@example.com", role: "user" as const },
    });
    api.updateTicketStatus.mockRejectedValueOnce(new HttpError("Please log in to do that.", 401));

    await state().setTicketStatus("t1", "resolved");
    useAuthStore.getState().closeModal();

    expect(useAuthStore.getState().pendingAction).toBeUndefined();
    expect(api.updateTicketStatus).toHaveBeenCalledTimes(1);
  });
});

describe("ticket filter", () => {
  it("shows open tickets by default", async () => {
    api.getTickets.mockResolvedValue([]);
    await state().loadTickets();
    expect(api.getTickets).toHaveBeenCalledWith("open");
  });

  it("asks for every ticket when the filter is 'all'", async () => {
    api.getTickets.mockResolvedValue([]);
    await state().setTicketFilter("all");
    expect(state().ticketFilter).toBe("all");
    expect(api.getTickets).toHaveBeenCalledWith(undefined);
  });
});

describe("setTicketStatus", () => {
  it("removes a resolved ticket from the 'open' list", async () => {
    useAdminStore.setState({ ticketFilter: "open", tickets: [listItem("t1"), listItem("t2")] });
    api.updateTicketStatus.mockResolvedValue(ticket("t1", "resolved"));

    await state().setTicketStatus("t1", "resolved");

    expect(api.updateTicketStatus).toHaveBeenCalledWith("t1", "resolved");
    expect(state().tickets.map((t) => t.id)).toEqual(["t2"]);
  });

  it("keeps the ticket, with its new status, in the 'all' list", async () => {
    useAdminStore.setState({ ticketFilter: "all", tickets: [listItem("t1"), listItem("t2")] });
    api.updateTicketStatus.mockResolvedValue(ticket("t1", "resolved"));

    await state().setTicketStatus("t1", "resolved");

    expect(state().tickets.map((t) => [t.id, t.status])).toEqual([
      ["t1", "resolved"],
      ["t2", "open"],
    ]);
  });

  it("updates the ticket on the open conversation page too", async () => {
    useAdminStore.setState({
      conversation: { id: "conv-1", createdAt: "", messages: [], tickets: [ticket("t1")] },
    });
    api.updateTicketStatus.mockResolvedValue(ticket("t1", "resolved"));

    await state().setTicketStatus("t1", "resolved");

    expect(state().conversation?.tickets[0].status).toBe("resolved");
  });
});
