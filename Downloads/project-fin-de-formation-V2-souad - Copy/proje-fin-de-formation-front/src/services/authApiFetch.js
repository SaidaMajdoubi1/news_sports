const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api/v1";
const TOKEN_KEY = "access_token";

function getToken() {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY) || window.sessionStorage.getItem(TOKEN_KEY);
}

function resolveAuthStorage(preferLocal = false) {
  if (typeof window === "undefined") return null;

  if (preferLocal) return window.localStorage;
  if (window.localStorage.getItem(TOKEN_KEY)) return window.localStorage;
  return window.sessionStorage;
}

function persistToken(token, rememberMe) {
  if (typeof window === "undefined") return;

  const targetStorage = resolveAuthStorage(Boolean(rememberMe));
  const otherStorage = targetStorage === window.localStorage ? window.sessionStorage : window.localStorage;

  targetStorage.setItem(TOKEN_KEY, token);
  otherStorage.removeItem(TOKEN_KEY);
}

function clearLocalAuth() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(TOKEN_KEY);
  window.sessionStorage.removeItem(TOKEN_KEY);
}

function parseEmailSentFlag(data) {
  if (typeof data?.email_sent === "boolean") return data.email_sent;
  if (typeof data?.emailSent === "boolean") return data.emailSent;
  if (typeof data?.mail_sent === "boolean") return data.mail_sent;
  if (typeof data?.mailSent === "boolean") return data.mailSent;
  return null;
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
    headers["X-Access-Token"] = token;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    clearLocalAuth();
    if (typeof window !== "undefined" && window.location.pathname !== "/login") {
      window.location.replace("/login");
    }
    throw new Error("Non autorise (401)");
  }

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new Error(data?.detail || "Erreur API");
  }

  return data;
}

export async function login(payload) {
  const data = await request("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  const token = data?.access_token;
  const rememberMe = Boolean(payload?.remember_me);
  if (!token) {
    throw new Error("access_token manquant dans la reponse login");
  }

  persistToken(token, rememberMe);

  return data;
}

export async function getMe() {
  const data = await request("/auth/me", { method: "GET" });
  return data;
}

export async function registerUser(payload) {
  const data = await request("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  return {
    data,
    emailSent: parseEmailSentFlag(data),
  };
}

export async function logout() {
  try {
    await request("/auth/logout", { method: "POST" });
  } finally {
    clearLocalAuth();
    if (typeof window !== "undefined") {
      window.location.replace("/login");
    }
  }
}

export { clearLocalAuth };
