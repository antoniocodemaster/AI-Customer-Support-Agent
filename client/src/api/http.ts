/** An API error that keeps the HTTP status, so callers can tell "please log in" (401) apart. */
export class HttpError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

/**
 * JSON fetch wrapper shared by the API clients. Throws an HttpError with the server's message.
 * Same-origin requests send the session cookie by default, so nothing else is needed for auth.
 */
export const request = async <T>(url: string, init?: RequestInit): Promise<T> => {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new HttpError(body.error ?? `Request failed (${res.status})`, res.status);
  return body as T;
};
