import { request } from "./http";

export type User = { id: string; email: string; role: "user" | "admin" };
type UserResponse = { user: User };

const post = <T>(url: string, body?: unknown) =>
  request<T>(url, { method: "POST", body: JSON.stringify(body ?? {}) });

export const getMe = () => request<{ user: User | null }>("/api/auth/me");

export const signup = (email: string, password: string) =>
  post<UserResponse>("/api/auth/signup", { email, password });

export const login = (email: string, password: string) =>
  post<UserResponse>("/api/auth/login", { email, password });

export const logout = () => post<{ ok: true }>("/api/auth/logout");

export const forgotPassword = (email: string) =>
  post<{ ok: true }>("/api/auth/forgot-password", { email });

export const resetPassword = (token: string, password: string) =>
  post<UserResponse>("/api/auth/reset-password", { token, password });
