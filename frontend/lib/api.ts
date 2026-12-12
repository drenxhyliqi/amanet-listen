export type User = { id: number; email: string; name: string };

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers },
  });

  if (!res.ok) {
    // FastAPI puts the error message in detail.
    const body = await res.json().catch(() => null);
    const message =
      typeof body?.detail === "string"
        ? body.detail
        : "Please check the form and try again.";
    throw new ApiError(res.status, message);
  }

  if (res.status === 204) return undefined as T; // logout sends no body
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
export type Draft = { id: number; version: number; text: string };

export type Result = {
  id: number;
  search_id: number;
  status: string;
  match: "high" | "medium" | null;
  reason: string | null;
  filter_reason: string | null;
  category: string | null;
  sensitive: boolean;
  post: { platform: string; text: string; url: string; posted_at: string };
  author: {
    id: number;
    handle: string;
    display_name: string | null;
    profile_url: string | null;
    account_created_at: string | null;
    followers_count: number | null;
  };
  draft: Draft | null;
  already_contacted: boolean;
};

export function timeAgo(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return "today";
  return days === 1 ? "1 day ago" : `${days} days ago`;
}

export type ReviewEntry = {
  id: number;
  action: "approved" | "skipped" | "cleared";
  final_text: string | null;
  was_edited: boolean;
  created_at: string;
  reviewer: string;
  platform: string;
  author_handle: string;
  post_text: string;
  post_url: string;
};

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

// Same key as the review page, so both share one cached list.
export function resultsQuery(status: string, searchId: string | null = null) {
  return {
    queryKey: ["results", status, searchId],
    queryFn: () =>
      api<Result[]>(
        `/results?status=${status}${searchId ? `&search_id=${searchId}` : ""}`,
      ),
  };
}

export const LIFE_EVENT_LABELS: Record<string, string> = {
  new_baby: "New baby",
  new_home: "New home",
  new_business: "New business",
  loss_of_parent: "Loss of a parent",
};

export function initials(name: string): string {
  // letters only, so names with symbols still give clean initials
  const words = name.match(/\p{L}+/gu) ?? [];
  return ((words[0]?.[0] ?? "") + (words[1]?.[0] ?? "")).toUpperCase() || "?";
}
