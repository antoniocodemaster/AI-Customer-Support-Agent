import { useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useChatStore } from "../../store/chatStore";
import { SendIcon } from "../../icons/SendIcon";

export const MessageInput = () => {
  const [text, setText] = useState("");
  const send = useChatStore((s) => s.send);
  const isSending = useChatStore((s) => s.isSending);
  // When the widget pops up by itself, don't pull focus (or the phone keyboard) away from the page.
  const isWidgetAutoOpened = useChatStore((s) => s.isWidgetAutoOpened);
  const maxMessageChars = useChatStore((s) => s.maxMessageChars);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Grow with the content: reset to `auto` so it can also shrink, then fit the content.
  // The CSS max-height stops it at 4 lines; past that the textarea scrolls.
  // Layout effect, so the new height is applied before the browser paints.
  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const borders = el.offsetHeight - el.clientHeight;
    el.style.height = `${el.scrollHeight + borders}px`;
  }, [text]);

  const submit = () => {
    const value = text.trim();
    if (!value || isSending) return;
    setText("");
    void send(value);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    submit();
  };

  // Enter sends, Shift+Enter adds a line. While an IME is composing (e.g. Japanese input,
  // accent pickers), Enter confirms the character instead of sending.
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
    e.preventDefault();
    submit();
  };

  return (
    <form
      onSubmit={onSubmit}
      className="flex items-end gap-2 border-t border-slate-200 bg-white p-3"
    >
      <textarea
        ref={textareaRef}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKeyDown}
        rows={1}
        maxLength={maxMessageChars}
        placeholder="Type your question…"
        aria-label="Message"
        // max-h = 4 lines (leading-5 = 1.25rem each) + py-2 padding (1rem) + 1px top and bottom border
        className="max-h-[calc(4*1.25rem+1rem+2px)] flex-1 resize-none overflow-y-auto rounded-[19px] border border-transparent bg-slate-100 px-4 py-2 text-sm leading-5 outline-none placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white"
        autoFocus={!isWidgetAutoOpened}
      />
      <button
        type="submit"
        disabled={isSending || !text.trim()}
        aria-label="Send message"
        title="Send"
        // A circle as tall as a one-line textarea (1px borders + py-2 + leading-5 = 38px), so they line up
        className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white shadow-sm hover:bg-indigo-700 disabled:bg-slate-300 disabled:shadow-none"
      >
        <SendIcon className="h-[18px] w-[18px]" />
      </button>
    </form>
  );
};
