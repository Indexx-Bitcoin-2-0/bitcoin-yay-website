export const EMAIL_NOT_CONFIRMED_EVENT = "email-not-confirmed";

/**
 * The API refuses trades, payments and uploads from a new account until its
 * email is confirmed. Tells ConfirmEmailHandler to ask for the code.
 */
export function notifyIfEmailNotConfirmed(status: number, payload: unknown) {
  const code = (payload as { code?: unknown } | null | undefined)?.code;
  if (status === 403 && code === "EMAIL_NOT_CONFIRMED") {
    window.dispatchEvent(new Event(EMAIL_NOT_CONFIRMED_EVENT));
  }
}
