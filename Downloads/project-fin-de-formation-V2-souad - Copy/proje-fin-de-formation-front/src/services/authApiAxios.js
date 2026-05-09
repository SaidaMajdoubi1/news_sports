import apiClient from "@/lib/apiClient";

const TOKEN_KEY = "access_token";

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

export async function login(payload) {
  const { data } = await apiClient.post("/auth/login", payload);
  const token = data?.access_token;
  const rememberMe = Boolean(payload?.remember_me);

  if (!token) {
    throw new Error("access_token manquant dans la reponse login");
  }

  persistToken(token, rememberMe);

  return data;
}

export async function getMe() {
  const { data } = await apiClient.get("/auth/me");

  return data;
}

export async function registerUser(payload) {
  const { data } = await apiClient.post("/auth/register", payload);
  return {
    data,
    emailSent: parseEmailSentFlag(data),
  };
}

export async function logout() {
  try {
    await apiClient.post("/auth/logout");
  } finally {
    clearLocalAuth();
    if (typeof window !== "undefined") {
      // window.location.replace("/login");
    }
  }
}

export { clearLocalAuth };
