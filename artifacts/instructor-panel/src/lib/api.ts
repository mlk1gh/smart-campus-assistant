const API_BASE = "/api";
const TOKEN_KEY = "kfu.instructor.token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}
export function setToken(t: string) {
  localStorage.setItem(TOKEN_KEY, t);
}
export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem("kfu.instructor.user");
}

export async function api<T = unknown>(
  path: string,
  opts: { method?: string; body?: unknown } = {},
): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    method: opts.method || "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  if (res.status === 401) {
    clearToken();
    if (!location.pathname.endsWith("/login")) {
      location.href = `${import.meta.env.BASE_URL}login`;
    }
    throw new Error("Unauthorized");
  }
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `HTTP ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export interface InstructorUser {
  id: number;
  username: string;
  name: string;
  email?: string | null;
  department?: string | null;
}

export function getStoredUser(): InstructorUser | null {
  const raw = localStorage.getItem("kfu.instructor.user");
  if (!raw) return null;
  try {
    return JSON.parse(raw) as InstructorUser;
  } catch {
    return null;
  }
}
export function setStoredUser(u: InstructorUser) {
  localStorage.setItem("kfu.instructor.user", JSON.stringify(u));
}
