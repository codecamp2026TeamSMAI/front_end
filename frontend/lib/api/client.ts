import { clearToken, getToken } from "@/lib/auth/token";
import { handleMockRequest } from "@/mocks";
import { ApiError } from "./errors";

export { ApiError } from "./errors";

function isAuthRedirectExempt(path: string): boolean {
  // /api/auth/me/ is the silent session check on app start (AuthProvider). A stale token
  // must not redirect public pages such as /lock/... to /login; AuthProvider clears it instead.
  return (
    path.startsWith("/api/locks/") ||
    path.startsWith("/api/auth/login/") ||
    path.startsWith("/api/auth/me/")
  );
}

function handleUnauthorized(path: string): void {
  if (isAuthRedirectExempt(path)) {
    return;
  }
  clearToken();
  if (typeof window !== "undefined" && window.location.pathname !== "/login") {
    window.location.assign("/login");
  }
}

function buildUrl(path: string): string {
  const baseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/+$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${baseUrl}${normalizedPath}`;
}

function parseRequestBody(body: BodyInit | null | undefined): unknown {
  if (typeof body !== "string") {
    return undefined;
  }
  try {
    return JSON.parse(body) as unknown;
  } catch {
    return body;
  }
}

function extractErrorDetail(payload: unknown, fallback: string): string {
  if (
    typeof payload === "object" &&
    payload !== null &&
    "detail" in payload &&
    typeof (payload as { detail: unknown }).detail === "string"
  ) {
    return (payload as { detail: string }).detail;
  }
  return fallback;
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method ?? "GET").toUpperCase();

  if (process.env.NEXT_PUBLIC_USE_MOCKS === "true") {
    try {
      const parsedBody = parseRequestBody(options.body);
      const mockResult = await handleMockRequest(method, path, parsedBody);
      return mockResult as T;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(path);
      }
      throw error;
    }
  }

  const headers = new Headers(options.headers);
  // FormData (multipart, e.g. check-in photo) needs the browser to set the boundary itself.
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  headers.set("Accept", "application/json");

  const token = getToken();
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path), {
      ...options,
      method,
      headers,
    });
  } catch {
    throw new ApiError(0, "Nie udało się połączyć z serwerem. Sprawdź połączenie i spróbuj ponownie.");
  }

  if (response.status === 204) {
    return undefined as T;
  }

  let payload: unknown = null;
  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    try {
      payload = (await response.json()) as unknown;
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    if (response.status === 401) {
      handleUnauthorized(path);
    }
    const detail = extractErrorDetail(
      payload,
      `Wystąpił błąd serwera (kod ${response.status}). Spróbuj ponownie.`,
    );
    throw new ApiError(response.status, detail);
  }

  return payload as T;
}
