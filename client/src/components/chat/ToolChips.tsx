import type { ComponentType } from "react";
import { BoxIcon } from "../../icons/BoxIcon";
import { SearchIcon } from "../../icons/SearchIcon";
import { TagIcon } from "../../icons/TagIcon";
import { TicketIcon } from "../../icons/TicketIcon";

// Friendly labels for the agent's tools (server/src/agent/tools.ts). The real tool name
// stays in the tooltip, for technical readers. An unknown tool shows its raw name.
const TOOLS: Record<string, { label: string; Icon: ComponentType<{ className?: string }> }> = {
  get_order_status: { label: "Looked up order", Icon: BoxIcon },
  search_knowledge_base: { label: "Searched help center", Icon: SearchIcon },
  search_products: { label: "Searched products", Icon: TagIcon },
  escalate_to_human: { label: "Opened a ticket", Icon: TicketIcon },
};

type ToolChipsProps = { tools: string[]; ticketId?: string };

export const ToolChips = ({ tools, ticketId }: ToolChipsProps) => {
  // The server lists a tool once per call, so the same tool can appear twice: show it once.
  const unique = [...new Set(tools)];

  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5">
      {unique.map((name) => {
        const tool = TOOLS[name];
        const Icon = tool?.Icon ?? SearchIcon;
        return (
          <span
            key={name}
            title={`Tool: ${name}`}
            className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 ring-1 ring-indigo-100"
          >
            <Icon className="h-3.5 w-3.5" />
            {tool?.label ?? name}
          </span>
        );
      })}
      {ticketId && (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-amber-200">
          Ticket <span className="font-mono">{ticketId}</span>
        </span>
      )}
    </div>
  );
};
