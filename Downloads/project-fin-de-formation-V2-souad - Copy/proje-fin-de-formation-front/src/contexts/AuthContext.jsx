import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import apiClient from "@/lib/apiClient";
import { clearLocalAuth, getMe } from "@/services/authApiAxios";

const AuthContext = createContext(null);

function normalizeRoleValue(value) {
  const raw = String(value ?? "").trim().toLowerCase();
  if (!raw) return null;

  if (raw.includes("admin")) return "admin";
  if (raw.includes("journaliste") || raw.includes("journalist")) return "journaliste";
  if (raw.includes("viewer") || raw.includes("editor")) return "journaliste";

  const short = raw.split(".").pop();
  if (short === "admin") return "admin";
  if (short === "journaliste" || short === "journalist") return "journaliste";

  return short || null;
}

function normalizeAuthUser(rawUser) {
  if (!rawUser) return null;

  const roleValue = rawUser.role?.name ?? rawUser.role ?? rawUser.user_role ?? rawUser.profile?.role ?? null;
  const normalizedRole = normalizeRoleValue(roleValue) || "journaliste";

  return {
    id: rawUser.id ?? rawUser.user_id ?? rawUser.uuid ?? null,
    name: rawUser.name ?? rawUser.full_name ?? rawUser.username ?? rawUser.email ?? "Utilisateur",
    email: rawUser.email ?? rawUser.mail ?? "",
    role: normalizedRole,
    raw: rawUser,
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    const rawUser = await getMe();
    const nextUser = normalizeAuthUser(rawUser);
    setUser(nextUser);
    return nextUser;
  };

  const loginUser = (rawUser) => {
    const nextUser = normalizeAuthUser(rawUser);
    setUser(nextUser);
    return nextUser;
  };

  const logout = async () => {
    try {
      await apiClient.post("/auth/logout");
    } catch {
      // Ignore backend logout failures: local session cleanup still proceeds.
    } finally {
      clearLocalAuth();
      setUser(null);
      if (typeof window !== "undefined") {
        // window.location.replace("/login");
      }
    }
  };

  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      if (typeof window === "undefined") {
        setLoading(false);
        return;
      }

      const token = window.localStorage.getItem("access_token") || window.sessionStorage.getItem("access_token");
      if (!token) {
        if (!cancelled) setLoading(false);
        return;
      }

      try {
        const nextUser = await refreshUser();
        if (!cancelled) setUser(nextUser);
      } catch {
        clearLocalAuth();
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    bootstrap();

    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo(() => ({
    user,
    role: user?.role ?? null,
    loading,
    setUser: loginUser,
    refreshUser,
    logout,
  }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return context;
}

export function RequireRole({ allowedRoles, children, fallback = "/dashboard" }) {
  const { user, loading } = useAuth();

  if (loading) {
    return null;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <Navigate to={fallback} replace />;
  }

  return children;
}
