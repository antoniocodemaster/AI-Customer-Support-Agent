import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { sendMessage, type ChatResponse } from "../../api/chat";
import { useChatStore } from "../../store/chatStore";
import { deferred } from "../../test/deferred";
import { MessageList } from "./MessageList";

vi.mock("../../api/chat", () => ({
  sendMessage: vi.fn(),
  getConversation: vi.fn(),
  getChatSettings: vi.fn(),
}));
const send = vi.mocked(sendMessage);

const suggestions = () => screen.queryByRole("group", { name: "Suggested questions" });

beforeEach(() => {
  vi.resetAllMocks();
  useChatStore.setState(useChatStore.getInitialState(), true);
});

describe("MessageList", () => {
  it("greets the visitor and offers starter questions before the first message", () => {
    render(<MessageList />);

    expect(screen.getByText("Acme Gadgets AI assistant")).toBeInTheDocument();
    expect(suggestions()).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Track order ORD-1001" })).toBeEnabled();
  });

  it("sends a starter question's full text, shows it, and hides the suggestions", async () => {
    const pending = deferred<ChatResponse>();
    send.mockReturnValue(pending.promise);
    const user = userEvent.setup();
    render(<MessageList />);

    await user.click(screen.getByRole("button", { name: "Return policy" }));

    expect(send).toHaveBeenCalledWith("What's your return policy?", undefined);
    expect(screen.getByText("What's your return policy?")).toBeInTheDocument();
    expect(suggestions()).not.toBeInTheDocument();
    expect(screen.getByRole("status", { name: "The assistant is typing" })).toBeInTheDocument();
  });

  it("shows the reply with chips for the tools the agent used", () => {
    useChatStore.setState({
      messages: [
        { id: "u1", role: "user", content: "I want a person", createdAt: "" },
        {
          id: "a1",
          role: "assistant",
          content: "I've opened a ticket for you.",
          createdAt: "",
          toolsUsed: ["escalate_to_human"],
          ticketId: "ticket-7",
        },
      ],
    });

    render(<MessageList />);

    expect(screen.getByText("I've opened a ticket for you.")).toBeInTheDocument();
    expect(screen.getByText("Opened a ticket")).toBeInTheDocument();
    expect(screen.getByText("ticket-7")).toBeInTheDocument();
    expect(suggestions()).not.toBeInTheDocument();
  });
});
