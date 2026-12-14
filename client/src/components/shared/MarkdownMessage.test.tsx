import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MarkdownMessage } from "./MarkdownMessage";

// The assistant's replies are model output, and model output is untrusted: a prompt injection
// in a help-center document or a customer's message could make the model write HTML or links.
// These tests check that such text renders as harmless content.
describe("MarkdownMessage with untrusted model output", () => {
  it("doesn't turn raw HTML into elements", () => {
    const { container } = render(
      <MarkdownMessage
        content={'Hello <img src="x" onerror="alert(1)"> <script>alert(2)</script> there'}
      />,
    );

    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("[onerror]")).toBeNull();
  });

  it("removes javascript: links instead of making them clickable code", () => {
    render(<MarkdownMessage content="[Track your order](javascript:alert(document.cookie))" />);

    const link = screen.getByText("Track your order").closest("a");
    expect(link?.getAttribute("href") ?? "").not.toMatch(/javascript:/i);
  });

  it("opens links in a new tab without giving that page access to this one", () => {
    render(<MarkdownMessage content="[UPS tracking](https://www.ups.com/track?tracknum=1Z999)" />);

    const link = screen.getByRole("link", { name: "UPS tracking" });
    expect(link).toHaveAttribute("href", "https://www.ups.com/track?tracknum=1Z999");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });
});

describe("MarkdownMessage formatting", () => {
  it("renders bold text, lists and inline code", () => {
    render(
      <MarkdownMessage content={"**Returns**\n\n- 30 days\n- Free label\n\nOrder `ORD-1001`"} />,
    );

    expect(screen.getByText("Returns").tagName).toBe("STRONG");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByText("ORD-1001").tagName).toBe("CODE");
  });

  it("turns a bare URL into a link, since some models write them without [text](url)", () => {
    render(<MarkdownMessage content="Track it at https://www.fedex.com/fedextrack/?trknbr=123" />);
    expect(screen.getByRole("link")).toHaveAttribute(
      "href",
      "https://www.fedex.com/fedextrack/?trknbr=123",
    );
  });
});
