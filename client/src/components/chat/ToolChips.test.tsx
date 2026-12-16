import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ToolChips } from "./ToolChips";

describe("ToolChips", () => {
  it("shows a friendly label for each tool, with the real name in the tooltip", () => {
    render(<ToolChips tools={["get_order_status", "search_knowledge_base", "search_products"]} />);

    expect(screen.getByText("Looked up order")).toHaveAttribute("title", "Tool: get_order_status");
    expect(screen.getByText("Searched help center")).toHaveAttribute(
      "title",
      "Tool: search_knowledge_base",
    );
    expect(screen.getByText("Searched products")).toHaveAttribute("title", "Tool: search_products");
  });

  it("shows a tool once even when the agent called it twice", () => {
    render(<ToolChips tools={["search_knowledge_base", "search_knowledge_base"]} />);
    expect(screen.getAllByText("Searched help center")).toHaveLength(1);
  });

  it("falls back to the raw name for a tool it doesn't know yet", () => {
    render(<ToolChips tools={["issue_refund"]} />);
    expect(screen.getByText("issue_refund")).toBeInTheDocument();
  });

  it("shows the ticket the agent opened", () => {
    render(<ToolChips tools={["escalate_to_human"]} ticketId="ticket-7" />);
    expect(screen.getByText("Opened a ticket")).toBeInTheDocument();
    expect(screen.getByText("ticket-7")).toBeInTheDocument();
  });
});
