import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getChatSettings } from "../../api/chat";
import { useChatStore } from "../../store/chatStore";
import { ChatWidget } from "./ChatWidget";

vi.mock("../../api/chat", () => ({
  sendMessage: vi.fn(),
  getConversation: vi.fn(),
  getChatSettings: vi.fn(),
}));

// jsdom has no screen size, so it has no matchMedia: the test decides whether the screen is
// "wide" (640px and up, where the widget may open by itself) or a phone.
const setWideScreen = (wide: boolean) =>
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: wide, media: query }));

// document.hidden is read-only in jsdom; redefine it to simulate switching browser tabs.
let tabHidden = false;
const switchTab = (hidden: boolean) => {
  tabHidden = hidden;
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
};

// The widget uses timers, so the test controls the clock instead of really waiting 5 seconds.
const wait = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

const chat = () => screen.queryByRole("dialog", { name: "Acme Gadgets support chat" });
const bubble = () => screen.getByRole("button", { name: /support chat$/ });

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers();
  useChatStore.setState(useChatStore.getInitialState(), true);
  vi.mocked(getChatSettings).mockResolvedValue({ maxMessageChars: 1000, llmProvider: null });
  setWideScreen(true);
  tabHidden = false;
  Object.defineProperty(document, "hidden", { configurable: true, get: () => tabHidden });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("ChatWidget auto-open", () => {
  it("opens by itself after 5 seconds on a wide screen, without taking focus", () => {
    render(<ChatWidget />);

    wait(4999);
    expect(chat()).not.toBeInTheDocument();

    wait(1);
    expect(chat()).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Message" })).not.toHaveFocus();
  });

  it("never opens by itself on a phone, where it would cover the whole page", () => {
    setWideScreen(false);
    render(<ChatWidget />);

    wait(60_000);

    expect(chat()).not.toBeInTheDocument();
  });

  it("pauses the countdown while the tab is in the background", () => {
    render(<ChatWidget />);
    wait(3000);

    switchTab(true);
    wait(60_000);
    expect(chat()).not.toBeInTheDocument();

    // Back in front, the 5 seconds start over.
    switchTab(false);
    wait(4999);
    expect(chat()).not.toBeInTheDocument();
    wait(1);
    expect(chat()).toBeInTheDocument();
  });

  it("doesn't pop up again after the visitor opened and closed it", () => {
    render(<ChatWidget />);

    fireEvent.click(bubble());
    fireEvent.click(bubble());
    wait(10_000);

    expect(chat()).not.toBeInTheDocument();
  });
});

describe("ChatWidget open and close", () => {
  it("opens from the bubble with focus in the message box", () => {
    render(<ChatWidget />);

    fireEvent.click(screen.getByRole("button", { name: "Open support chat" }));

    expect(chat()).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Message" })).toHaveFocus();
  });

  it("closes with Escape and with the close button", () => {
    render(<ChatWidget />);

    fireEvent.click(bubble());
    fireEvent.keyDown(window, { key: "Escape" });
    expect(chat()).not.toBeInTheDocument();

    fireEvent.click(bubble());
    fireEvent.click(screen.getByRole("button", { name: "Close chat" }));
    expect(chat()).not.toBeInTheDocument();
  });
});
