import { request } from "./http";

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
};

export type ChatResponse = {
  conversationId: string;
  message: ChatMessage;
  toolsUsed: string[];
  ticketId?: string;
};

export const sendMessage = (message: string, conversationId?: string) =>
  request<ChatResponse>("/api/chat", {
    method: "POST",
    body: JSON.stringify({ message, conversationId }),
  });

export const getConversation = (id: string) =>
  request<{ id: string; messages: ChatMessage[] }>(`/api/conversations/${encodeURIComponent(id)}`);

export const getChatSettings = () => request<{ maxMessageChars: number }>("/api/chat/settings");
