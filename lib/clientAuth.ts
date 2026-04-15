import { useSyncExternalStore } from "react";

const TOKEN_KEY = "mv_token";
const COOKIE_KEY = "token";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7;
const TOKEN_CHANGE_EVENT = "mv:token-change";

// In-memory cache survives client-side navigation within the same session.
let memToken: string | null = null;

function notifyTokenChange() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(TOKEN_CHANGE_EVENT));
}

function getCookieToken(): string | null {
  if (typeof document === "undefined") return null;

  const tokenCookie = document.cookie
    .split("; ")
    .find((cookie) => cookie.startsWith(`${COOKIE_KEY}=`));

  if (!tokenCookie) return null;

  const [, rawValue = ""] = tokenCookie.split("=");
  return rawValue ? decodeURIComponent(rawValue) : null;
}

function setCookieToken(token: string) {
  if (typeof document === "undefined") return;

  document.cookie = `${COOKIE_KEY}=${encodeURIComponent(token)}; path=/; max-age=${COOKIE_MAX_AGE}; samesite=lax`;
}

function clearCookieToken() {
  if (typeof document === "undefined") return;

  document.cookie = `${COOKIE_KEY}=; path=/; max-age=0; samesite=lax`;
}

function syncStoredToken(token: string | null) {
  if (typeof window === "undefined") return;

  const currentStoredToken = localStorage.getItem(TOKEN_KEY);

  if (token) {
    if (currentStoredToken !== token) {
      localStorage.setItem(TOKEN_KEY, token);
    }
    return;
  }

  if (currentStoredToken !== null) {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;

  const cookieToken = getCookieToken();
  // Proxy clears invalid sessions by deleting the cookie on the server.
  // Treat the cookie as the source of truth so stale localStorage values
  // cannot trigger redirect loops between /auth/* and protected pages.
  if (!cookieToken) {
    memToken = null;
    syncStoredToken(null);
    return null;
  }

  memToken = cookieToken;
  syncStoredToken(cookieToken);

  return memToken;
}

export function setToken(token: string) {
  memToken = token;

  setCookieToken(token);
  syncStoredToken(token);
  notifyTokenChange();
}

export function clearToken() {
  memToken = null;

  clearCookieToken();
  syncStoredToken(null);
  notifyTokenChange();
}

export function authHeaders(): Record<string, string> {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function subscribeToTokenChanges(callback: () => void) {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== TOKEN_KEY) {
      return;
    }

    memToken = null;
    callback();
  };

  const handleTokenChange = () => {
    callback();
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(TOKEN_CHANGE_EVENT, handleTokenChange);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(TOKEN_CHANGE_EVENT, handleTokenChange);
  };
}

export function useToken() {
  return useSyncExternalStore(
    subscribeToTokenChanges,
    () => getToken(),
    () => null
  );
}
