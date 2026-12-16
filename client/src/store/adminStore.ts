import { create } from "zustand";
import {
  getConversationDetail,
  getConversations,
  getDocuments,
  getOrders,
  getStats,
  getTickets,
  updateDocument,
  updateTicketStatus,
  type AdminStats,
  type ConversationDetail,
  type ConversationSummary,
  type KnowledgeDocument,
  type Order,
  type TicketListItem,
  type TicketStatus,
} from "../api/admin";
import { HttpError } from "../api/http";
import { getProducts, type Product } from "../api/products";
import { getStorePolicy, updateStorePolicy, type StorePolicy } from "../api/storePolicy";
import { useAuthStore } from "./authStore";

export type TicketFilter = "all" | TicketStatus;

/** The editingId of the policy values form. Documents use their own id. */
export const POLICY_EDITOR_ID = "store-policy";

type AdminState = {
  stats?: AdminStats;
  conversations: ConversationSummary[];
  conversation?: ConversationDetail;
  tickets: TicketListItem[];
  ticketFilter: TicketFilter;
  orders: Order[];
  products: Product[];
  documents: KnowledgeDocument[];
  storePolicy?: StorePolicy;
  /** What is open in an editor, if anything. One at a time, so a draft is never lost by accident. */
  editingId?: string;
  isLoading: boolean;
  error?: string;
  loadStats: () => Promise<void>;
  loadConversations: () => Promise<void>;
  loadConversation: (id: string) => Promise<void>;
  loadTickets: () => Promise<void>;
  setTicketFilter: (filter: TicketFilter) => Promise<void>;
  setTicketStatus: (id: string, status: TicketStatus) => Promise<void>;
  loadOrders: () => Promise<void>;
  loadProducts: () => Promise<void>;
  /** Loads the Knowledge page: the documents and the policy values they use. */
  loadKnowledge: () => Promise<void>;
  startEditing: (id: string) => void;
  stopEditing: () => void;
  /** Closes the editor only once the server has saved, so a failed save keeps the draft. */
  saveDocument: (id: string, content: string) => Promise<void>;
  saveStorePolicy: (policy: StorePolicy) => Promise<void>;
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
    products: [],
    documents: [],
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

    loadProducts: () => run(async () => set({ products: await getProducts() })),

    loadKnowledge: () =>
      run(async () => {
        // Runs when the page opens: an editor left open on an earlier visit has lost its draft.
        set({ editingId: undefined });
        const [documents, storePolicy] = await Promise.all([getDocuments(), getStorePolicy()]);
        set({ documents, storePolicy });
      }),

    startEditing: (id) => set({ editingId: id, error: undefined }),

    stopEditing: () => set({ editingId: undefined, error: undefined }),

    saveDocument: (id, content) =>
      run(async () => {
        const updated = await updateDocument(id, content);
        set((s) => ({
          documents: s.documents.map((d) => (d.id === id ? updated : d)),
          editingId: undefined,
        }));
      }),

    saveStorePolicy: (policy) =>
      run(async () => {
        const storePolicy = await updateStorePolicy(policy);
        set({ storePolicy, editingId: undefined });
        // The documents' text changed too, wherever it uses one of these values.
        set({ documents: await getDocuments() });
      }),
  };
});
