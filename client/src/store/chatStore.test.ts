import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  getChatSettings,
  getConversation,
  sendMessage,
  type ChatMessage,
  type ChatResponse,
} from "../api/chat";
import { deferred } from "../test/deferred";
import { useChatStore } from "./chatStore";

// The API module is replaced, so these tests cover only what the store does with responses.
vi.mock("../api/chat", () => ({
  sendMessage: vi.fn(),
  getConversation: vi.fn(),
  getChatSettings: vi.fn(),
}));
const send = vi.mocked(sendMessage);
const fetchConversation = vi.mocked(getConversation);
const fetchSettings = vi.mocked(getChatSettings);

const STORAGE_KEY = "support-agent:conversationId";

const message = (role: ChatMessage["role"], content: string, id = `${role}-1`): ChatMessage => ({
  id,
  role,
  content,
  createdAt: "2026-12-13T10:00:00.000Z",
});

const reply = (overrides: Partial<ChatResponse> = {}): ChatResponse => ({
  conversationId: "conv-1",
  message: message("assistant", "Your order has shipped."),
  toolsUsed: [],
  ...overrides,
});

const state = () => useChatStore.getState();

beforeEach(() => {
  // Reset, not just clear: also drops queued mockResolvedValueOnce answers a test left unused.
  vi.resetAllMocks();
  // Zustand stores are module-level singletons: put this one back to how it started.
  useChatStore.setState(useChatStore.getInitialState(), true);
});

describe("send", () => {
  it("shows the customer's message at once, before the reply arrives", async () => {
    const pending = deferred<ChatResponse>();
    send.mockReturnValue(pending.promise);

    const sending = state().send("Where is ORD-1001?");

    expect(state().messages).toMatchObject([{ role: "user", content: "Where is ORD-1001?" }]);
    expect(state().isSending).toBe(true);

    pending.resolve(reply());
    await sending;

    expect(state().isSending).toBe(false);
  });

  it("adds the reply with the tools the agent used and its ticket", async () => {
    send.mockResolvedValue(reply({ toolsUsed: ["escalate_to_human"], ticketId: "ticket-7" }));

    await state().send("I want a person");

    expect(state().messages).toHaveLength(2);
    expect(state().messages[1]).toMatchObject({
      role: "assistant",
      content: "Your order has shipped.",
      toolsUsed: ["escalate_to_human"],
      ticketId: "ticket-7",
    });
  });

  it("remembers the conversation and continues it on the next message", async () => {
    send.mockResolvedValue(reply({ conversationId: "conv-42" }));

    await state().send("first");
    await state().send("second");

    expect(send).toHaveBeenNthCalledWith(1, "first", undefined);
    expect(send).toHaveBeenNthCalledWith(2, "second", "conv-42");
    expect(localStorage.getItem(STORAGE_KEY)).toBe("conv-42");
  });

  it("keeps the customer's message and shows the error when sending fails", async () => {
    send.mockRejectedValue(new Error("The assistant is busy right now."));

    await state().send("Hello?");

    expect(state().messages).toMatchObject([{ role: "user", content: "Hello?" }]);
    expect(state().error).toBe("The assistant is busy right now.");
    expect(state().isSending).toBe(false);
  });

  it("clears the previous error when sending again", async () => {
    send.mockRejectedValueOnce(new Error("busy")).mockResolvedValueOnce(reply());

    await state().send("one");
    await state().send("two");

    expect(state().error).toBeUndefined();
  });
});

describe("restore", () => {
  it("does nothing when there is no saved conversation", async () => {
    await state().restore();
    expect(fetchConversation).not.toHaveBeenCalled();
  });

  it("loads the saved conversation's messages", async () => {
    useChatStore.setState({ conversationId: "conv-1" });
    const messages = [message("user", "hi"), message("assistant", "hello")];
    fetchConversation.mockResolvedValue({ id: "conv-1", messages });

    await state().restore();

    expect(fetchConversation).toHaveBeenCalledWith("conv-1");
    expect(state().messages).toEqual(messages);
  });

  it("forgets a saved conversation the server no longer has", async () => {
    localStorage.setItem(STORAGE_KEY, "gone");
    useChatStore.setState({ conversationId: "gone" });
    fetchConversation.mockRejectedValue(new Error("Conversation not found"));

    await state().restore();

    expect(state().conversationId).toBeUndefined();
    expect(state().messages).toEqual([]);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("picks up the conversation saved by a previous visit when the page loads", async () => {
    localStorage.setItem(STORAGE_KEY, "conv-from-yesterday");
    // The store reads localStorage once, when its module first loads: load a fresh copy.
    vi.resetModules();
    const { useChatStore: freshStore } = await import("./chatStore");
    expect(freshStore.getState().conversationId).toBe("conv-from-yesterday");
  });
});

describe("loadSettings", () => {
  it("loads the message limit and provider once", async () => {
    fetchSettings.mockResolvedValue({ maxMessageChars: 1000, llmProvider: "OpenAI" });

    await state().loadSettings();
    await state().loadSettings();

    expect(fetchSettings).toHaveBeenCalledTimes(1);
    expect(state().maxMessageChars).toBe(1000);
    expect(state().llmProvider).toBe("OpenAI");
  });

  it("fails quietly: the chat still works without the settings", async () => {
    fetchSettings.mockRejectedValue(new Error("offline"));

    await state().loadSettings();

    expect(state().maxMessageChars).toBeUndefined();
    expect(state().error).toBeUndefined();
  });
});

describe("reset", () => {
  it("starts a new chat: forgets the conversation, its messages and any error", () => {
    localStorage.setItem(STORAGE_KEY, "conv-1");
    useChatStore.setState({
      conversationId: "conv-1",
      messages: [message("user", "hi")],
      error: "busy",
    });

    state().reset();

    expect(state()).toMatchObject({ conversationId: undefined, messages: [], error: undefined });
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });
});

describe("widget", () => {
  it("auto-opens once, flagged so the input doesn't steal focus", () => {
    state().autoOpenWidget();
    expect(state()).toMatchObject({ isWidgetOpen: true, isWidgetAutoOpened: true });
  });

  it("doesn't auto-open again after the visitor closed it", () => {
    state().autoOpenWidget();
    state().closeWidget();

    state().autoOpenWidget();

    expect(state().isWidgetOpen).toBe(false);
  });

  it("doesn't auto-open after the visitor opened it themselves", () => {
    state().openWidget();
    state().closeWidget();

    state().autoOpenWidget();

    expect(state().isWidgetOpen).toBe(false);
  });

  it("treats a click as the visitor's own choice, so the input may take focus", () => {
    state().autoOpenWidget();
    state().closeWidget();

    state().openWidget();

    expect(state()).toMatchObject({ isWidgetOpen: true, isWidgetAutoOpened: false });
  });
});
