import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, getStoredUser, getToken, setStoredUser, setToken, clearToken, type InstructorUser } from "@/lib/api";

interface AuthCtx {
  user: InstructorUser | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<InstructorUser | null>(getStoredUser());
  const [loading, setLoading] = useState<boolean>(!!getToken() && !user);

  useEffect(() => {
    if (getToken() && !user) {
      api<InstructorUser>("/instructor/auth/me")
        .then((u) => { setUser(u); setStoredUser(u); })
        .catch(() => clearToken())
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  async function login(username: string, password: string) {
    const res = await api<{ token: string; instructor: InstructorUser }>(
      "/instructor/auth/login",
      { method: "POST", body: { username, password } },
    );
    setToken(res.token);
    setStoredUser(res.instructor);
    setUser(res.instructor);
  }

  function logout() {
    clearToken();
    setUser(null);
    location.href = `${import.meta.env.BASE_URL}login`;
  }

  return <Ctx.Provider value={{ user, loading, login, logout }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
