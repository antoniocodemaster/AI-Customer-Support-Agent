import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { sendMessage, type ChatResponse } from "../../api/chat";
import { useChatStore } from "../../store/chatStore";
import { deferred } from "../../test/deferred";
import { MessageInput } from "./MessageInput";

// Real store, fake server: the test types like a visitor and checks what gets sent.
vi.mock("../../api/chat", () => ({
  sendMessage: vi.fn(),
  getConversation: vi.fn(),
  getChatSettings: vi.fn(),
}));
const send = vi.mocked(sendMessage);

const reply: ChatResponse = {
  conversationId: "conv-1",
  message: { id: "a1", role: "assistant", content: "Hi!", createdAt: "" },
  toolsUsed: [],
};

const textbox = () => screen.getByRole("textbox", { name: "Message" });
const sendButton = () => screen.getByRole("button", { name: "Send message" });

beforeEach(() => {
  vi.resetAllMocks();
  useChatStore.setState(useChatStore.getInitialState(), true);
  send.mockResolvedValue(reply);
});

describe("MessageInput", () => {
  it("sends the trimmed message on Enter and empties the box", async () => {
    const user = userEvent.setup();
    render(<MessageInput />);

    await user.type(textbox(), "  Where is ORD-1001?  {Enter}");

    expect(send).toHaveBeenCalledWith("Where is ORD-1001?", undefined);
    expect(textbox()).toHaveValue("");
  });

  it("sends with the Send button too", async () => {
    const user = userEvent.setup();
    render(<MessageInput />);

    await user.type(textbox(), "Hello");
    await user.click(sendButton());

    expect(send).toHaveBeenCalledWith("Hello", undefined);
  });

  it("adds a new line on Shift+Enter instead of sending", async () => {
    const user = userEvent.setup();
    render(<MessageInput />);

    await user.type(textbox(), "line one{Shift>}{Enter}{/Shift}line two");

    expect(send).not.toHaveBeenCalled();
    expect(textbox()).toHaveValue("line one\nline two");
  });

  // Japanese input and accent pickers use Enter to confirm a character.
  it("doesn't send on Enter while an input method is composing", () => {
    render(<MessageInput />);
    fireEvent.change(textbox(), { target: { value: "こんにちは" } });

    fireEvent.keyDown(textbox(), { key: "Enter", isComposing: true });

    expect(send).not.toHaveBeenCalled();
  });

  it("never sends a blank message", async () => {
    const user = userEvent.setup();
    render(<MessageInput />);

    expect(sendButton()).toBeDisabled();
    await user.type(textbox(), "   {Enter}");

    expect(send).not.toHaveBeenCalled();
    expect(sendButton()).toBeDisabled();
  });

  it("can't send again while the assistant is still answering", async () => {
    const pending = deferred<ChatResponse>();
    send.mockReturnValue(pending.promise);
    const user = userEvent.setup();
    render(<MessageInput />);

    await user.type(textbox(), "first{Enter}");
    await user.type(textbox(), "second{Enter}");

    expect(send).toHaveBeenCalledTimes(1);
    expect(sendButton()).toBeDisabled();
    expect(textbox()).toHaveValue("second");
  });

  it("stops at the server's message limit once the settings are loaded", () => {
    useChatStore.setState({ maxMessageChars: 1000 });
    render(<MessageInput />);
    expect(textbox()).toHaveAttribute("maxLength", "1000");
  });

  it("takes focus when the visitor opened the chat, but not when it opened by itself", () => {
    const { unmount } = render(<MessageInput />);
    expect(textbox()).toHaveFocus();
    unmount();

    useChatStore.setState({ isWidgetAutoOpened: true });
    render(<MessageInput />);
    expect(textbox()).not.toHaveFocus();
  });
});
