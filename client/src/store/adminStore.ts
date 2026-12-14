import { create } from "zustand";
import {
  getConversationDetail,
  getConversations,
  getOrders,
  getStats,
  getTickets,
  updateTicketStatus,
  type AdminStats,
  type ConversationDetail,
  type ConversationSummary,
  type Order,
  type TicketListItem,
  type TicketStatus,
} from "../api/admin";
import { HttpError } from "../api/http";
import { useAuthStore } from "./authStore";

export type TicketFilter = "all" | TicketStatus;

type AdminState = {
  stats?: AdminStats;
  conversations: ConversationSummary[];
  conversation?: ConversationDetail;
  tickets: TicketListItem[];
  ticketFilter: TicketFilter;
  orders: Order[];
  isLoading: boolean;
  error?: string;
  loadStats: () => Promise<void>;
  loadConversations: () => Promise<void>;
  loadConversation: (id: string) => Promise<void>;
  loadTickets: () => Promise<void>;
  setTicketFilter: (filter: TicketFilter) => Promise<void>;
  setTicketStatus: (id: string, status: TicketStatus) => Promise<void>;
  loadOrders: () => Promise<void>;
};

export const useAdminStore = create<AdminState>((set, get) => {
  /** Runs a request with shared loading and error handling. */
  const run = async (task: () => Promise<void>) => {
    set({ isLoading: true, error: undefined });
    try {
      await task();
    } catch (err) {
      // The session expired or was logged out elsewhere: ask the visitor to log in again,
      // then repeat this request, so the click that hit the 401 still takes effect.
      if (err instanceof HttpError && err.status === 401) {
        useAuthStore.getState().sessionExpired(() => run(task));
        return;
      }
      set({ error: err instanceof Error ? err.message : String(err) });
    } finally {
      set({ isLoading: false });
    }
  };

  return {
    conversations: [],
    tickets: [],
    ticketFilter: "open",
    orders: [],
    isLoading: false,

    loadStats: () => run(async () => set({ stats: await getStats() })),

    loadConversations: () => run(async () => set({ conversations: await getConversations() })),

    loadConversation: (id) =>
      run(async () => {
        set({ conversation: undefined });
        set({ conversation: await getConversationDetail(id) });
      }),

    loadTickets: () =>
      run(async () => {
        const filter = get().ticketFilter;
        set({
          tickets: await getTickets(filter === "all" ? undefined : filter),
        });
      }),

    setTicketFilter: async (filter) => {
      set({ ticketFilter: filter });
      await get().loadTickets();
    },

    setTicketStatus: (id, status) =>
      run(async () => {
        const updated = await updateTicketStatus(id, status);
        const { ticketFilter, conversation } = get();
        set((s) => ({
          // Drop the ticket from a filtered list it no longer matches.
          tickets: s.tickets
            .map((t) => (t.id === id ? { ...t, status: updated.status } : t))
            .filter((t) => ticketFilter === "all" || t.status === ticketFilter),
          conversation: conversation && {
            ...conversation,
            tickets: conversation.tickets.map((t) => (t.id === id ? updated : t)),
          },
        }));
      }),

    loadOrders: () => run(async () => set({ orders: await getOrders() })),
  };
});
