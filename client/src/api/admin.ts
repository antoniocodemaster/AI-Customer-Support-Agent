import type { ChatMessage } from "./chat";
import { request } from "./http";

export type TicketStatus = "open" | "resolved";

export type AdminStats = {
  conversations: number;
  messages: number;
  openTickets: number;
  tickets: number;
  orders: number;
};

export type ConversationSummary = {
  id: string;
  createdAt: string;
  messageCount: number;
  lastMessage: {
    role: ChatMessage["role"];
    content: string;
    createdAt: string;
  } | null;
  openTickets: number;
};

export type Ticket = {
  id: string;
  conversationId: string;
  reason: string;
  status: TicketStatus;
  createdAt: string;
};

export type TicketListItem = Ticket & { firstCustomerMessage: string | null };

export type ConversationDetail = {
  id: string;
  createdAt: string;
  messages: ChatMessage[];
  tickets: Ticket[];
};

export type OrderItem = { name: string; qty: number };

export type Order = {
  id: string;
  customerEmail: string;
  status: string;
  items: OrderItem[];
  total: string;
  carrier: string | null;
  trackingCode: string | null;
  updatedAt: string;
};

export type KnowledgeDocument = {
  id: string;
  title: string;
  /** Markdown as the admin writes it, with placeholders like {{returnWindowDays}}. */
  content: string;
  /** The same text with the policy values filled in: what the agent reads. */
  renderedContent: string;
  updatedAt: string;
  /** How many pieces the text was split into for the agent's search. 0 means it can't find it. */
  chunkCount: number;
};

export const getStats = () => request<AdminStats>("/api/admin/stats");

export const getConversations = () => request<ConversationSummary[]>("/api/admin/conversations");

export const getConversationDetail = (id: string) =>
  request<ConversationDetail>(`/api/admin/conversations/${encodeURIComponent(id)}`);

export const getTickets = (status?: TicketStatus) =>
  request<TicketListItem[]>(status ? `/api/admin/tickets?status=${status}` : "/api/admin/tickets");

export const updateTicketStatus = (id: string, status: TicketStatus) =>
  request<Ticket>(`/api/admin/tickets/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });

export const getOrders = () => request<Order[]>("/api/admin/orders");

export const getDocuments = () => request<KnowledgeDocument[]>("/api/admin/documents");

export const updateDocument = (id: string, content: string) =>
  request<KnowledgeDocument>(`/api/admin/documents/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ content }),
  });
