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
    throw new ApiError(res.status, body?.detail ?? "Something went wrong");
  }

  if (res.status === 204) return undefined as T; // e.g. logout: no body
  return res.json() as Promise<T>;
}

export const meQuery = {
  queryKey: ["me"],
  queryFn: () => api<User>("/auth/me"),
};