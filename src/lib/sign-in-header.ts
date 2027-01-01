import { AUTH_STORAGE_KEY } from "@/lib/auth";

/** The signed-in customer's Authorization header, or nothing when nobody is signed in. */
export const signInHeader = (): Record<string, string> => {
  if (typeof window === "undefined") return {};
  try {
    const token = JSON.parse(window.localStorage.getItem(AUTH_STORAGE_KEY) || "{}").access_token;
    return typeof token === "string" && token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
};

/** For our own API routes: pass the caller's Authorization header on. */
export const forwardSignIn = (request: Request): Record<string, string> => {
  const header = request.headers.get("authorization");
  return header ? { Authorization: header } : {};
};
