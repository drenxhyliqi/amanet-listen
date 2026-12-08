export type User = { id: number; email: string; name: string };

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers },
  });

  if (!res.ok) {
    // FastAPI puts error messages in "detail", e.g. "Wrong email or password".
    const body = await res.json().catch(() => null);
    const message = typeof body?.detail === "string" ? body.detail : "Please check the form and try again.";
    throw new ApiError(res.status, message);
  }

  if (res.status === 204) return undefined as T; // e.g. logout: no body
  return res.json() as Promise<T>;
}

export const meQuery = {
  queryKey: ["me"],
  queryFn: () => api<User>("/auth/me"),
};

export type Search = {
  id: number;
  name: string;
  keywords: string[];
  life_event: string;
  platforms: string[];
  status: "running" | "done" | "failed";
  found_count: number;
  checked_count: number;
  matched_count: number;
  error: string | null;
  created_at: string;
  finished_at: string | null;
};