import { useState, useEffect, useCallback } from "react";

export interface Student {
  studentId: string;
  name: string;
  email: string;
}

const TOKEN_KEY = "campus_student_token";
const API = "/api";

function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function useAuth() {
  const [student, setStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchMe = useCallback(async (token: string): Promise<Student | null> => {
    try {
      const res = await fetch(`${API}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return null;
      return await res.json() as Student;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    fetchMe(token).then((s) => {
      setStudent(s);
      if (!s) localStorage.removeItem(TOKEN_KEY);
      setLoading(false);
    });
  }, [fetchMe]);

  const register = async (
    studentId: string,
    name: string,
    email: string,
    password: string
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch(`${API}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, name, email, password }),
      });
      const data = await res.json() as { message?: string; error?: string };
      if (!res.ok) return { success: false, error: data.error ?? "Registration failed." };
      return { success: true };
    } catch {
      return { success: false, error: "Network error. Please try again." };
    }
  };

  const login = async (
    studentId: string,
    password: string
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, password }),
      });
      const data = await res.json() as { token?: string; student?: Student; error?: string };
      if (!res.ok) return { success: false, error: data.error ?? "Login failed." };
      if (data.token && data.student) {
        localStorage.setItem(TOKEN_KEY, data.token);
        setStudent(data.student);
      }
      return { success: true };
    } catch {
      return { success: false, error: "Network error. Please try again." };
    }
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setStudent(null);
  };

  return { student, loading, login, register, logout, isAuthenticated: !!student };
}
