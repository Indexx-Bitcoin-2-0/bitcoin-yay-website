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

/**
 * For our own API routes: the answer to send back when the caller is not signed in, or nothing
 * when they are. These routes pass a request on to the API, so they are not left open to
 * callers with no sign-in. The API itself still checks whose sign-in it is.
 */
export const signInMissing = (request: Request): Response | null =>
  /^Bearer\s+\S+/i.test(request.headers.get("authorization") || "")
    ? null
    : Response.json({ success: false, error: "Please sign in first." }, { status: 401 });
