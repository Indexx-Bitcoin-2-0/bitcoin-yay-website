"use client";

import React, { useEffect, useState } from "react";
import ConfirmEmailPopup from "@/components/ConfirmEmailPopup";
import { useAuth } from "@/contexts/AuthContext";
import { EMAIL_NOT_CONFIRMED_EVENT } from "@/lib/confirm-email";

/** Asks for the email code whenever the API refuses an unconfirmed account. */
const ConfirmEmailHandler: React.FC = () => {
  const { user } = useAuth();
  const [asked, setAsked] = useState(false);

  useEffect(() => {
    const ask = () => setAsked(true);
    window.addEventListener(EMAIL_NOT_CONFIRMED_EVENT, ask);
    return () => window.removeEventListener(EMAIL_NOT_CONFIRMED_EVENT, ask);
  }, []);

  const close = () => setAsked(false);
  return (
    <ConfirmEmailPopup
      email={asked ? user?.email ?? "" : ""}
      onDone={close}
      onClose={close}
    />
  );
};

export default ConfirmEmailHandler;
