import { create } from "zustand";
import { getChatSettings, getConversation, sendMessage, type ChatMessage } from "../api/chat";

const STORAGE_KEY = "support-agent:conversationId";

export type DisplayMessage = ChatMessage & { toolsUsed?: string[]; ticketId?: string };

type ChatState = {
  conversationId?: string;
  messages: DisplayMessage[];
  isSending: boolean;
  error?: string;
  /** Longest message the server accepts, so the input can stop there. Unknown until loaded. */
  maxMessageChars?: number;
  /** Who runs the model: null for local Ollama, undefined until settings load. */
  llmProvider?: string | null;
  isWidgetOpen: boolean;
  /** The widget opened by itself (not by a click), so it must not move the visitor's focus. */
  isWidgetAutoOpened: boolean;
  /** The widget has been open during this page load. Kept in memory only, so every new page load starts fresh. */
  hasOpenedWidget: boolean;
  send: (text: string) => Promise<void>;
  restore: () => Promise<void>;
  loadSettings: () => Promise<void>;
  reset: () => void;
  openWidget: () => void;
  /** Opens the widget unless it has already been open during this page load. */
  autoOpenWidget: () => void;
  closeWidget: () => void;
};

export const useChatStore = create<ChatState>((set, get) => ({
  conversationId: localStorage.getItem(STORAGE_KEY) ?? undefined,
  messages: [],
  isSending: false,
  isWidgetOpen: false,
  isWidgetAutoOpened: false,
  hasOpenedWidget: false,

  send: async (text) => {
    const optimistic: DisplayMessage = {
      id: `local-${Date.now()}`,
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
    };
    set((s) => ({
      messages: [...s.messages, optimistic],
      isSending: true,
      error: undefined,
    }));

    try {
      const res = await sendMessage(text, get().conversationId);
      localStorage.setItem(STORAGE_KEY, res.conversationId);
      set((s) => ({
        conversationId: res.conversationId,
        messages: [
          ...s.messages,
          { ...res.message, toolsUsed: res.toolsUsed, ticketId: res.ticketId },
        ],
      }));
    } catch (err) {
      set({ error: err instanceof Error ? err.message : String(err) });
    } finally {
      set({ isSending: false });
    }
  },

  restore: async () => {
    const id = get().conversationId;
    if (!id) return;
    try {
      const conversation = await getConversation(id);
      set({ messages: conversation.messages });
    } catch {
      localStorage.removeItem(STORAGE_KEY);
      set({ conversationId: undefined, messages: [] });
    }
  },

  loadSettings: async () => {
    if (get().maxMessageChars !== undefined) return;
    try {
      const settings = await getChatSettings();
      set({ maxMessageChars: settings.maxMessageChars, llmProvider: settings.llmProvider });
    } catch {
      // Not critical: the server still rejects messages that are too long, with a readable error.
    }
  },

  reset: () => {
    localStorage.removeItem(STORAGE_KEY);
    set({ conversationId: undefined, messages: [], error: undefined });
  },

  openWidget: () => set({ isWidgetOpen: true, isWidgetAutoOpened: false, hasOpenedWidget: true }),

  autoOpenWidget: () => {
    // If the visitor already opened (and maybe closed) it, they've made their choice: don't reopen it.
    if (get().hasOpenedWidget) return;
    set({ isWidgetOpen: true, isWidgetAutoOpened: true, hasOpenedWidget: true });
  },

  closeWidget: () => set({ isWidgetOpen: false }),
}));
