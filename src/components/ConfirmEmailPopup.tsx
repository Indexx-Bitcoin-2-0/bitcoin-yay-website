"use client";

import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import EmailVerificationPopup from "@/components/EmailVerificationPopup";
import { SEND_OTP_API_ROUTE, VERIFY_OTP_API_ROUTE } from "@/routes";
import { extractApiMessage } from "@/lib/utils";

interface ConfirmEmailPopupProps {
  /** The account's email. Empty keeps the popup closed. */
  email: string;
  onDone: () => void;
  onClose: () => void;
}

// The API uses this name to send the email with the Bitcoin Yay logo.
const BITCOIN_YAY_EMAIL = { website: "BTCY-MOBLIE-APP" };

/** Emails a 6-digit code when it opens, and closes once the code is right. */
const ConfirmEmailPopup: React.FC<ConfirmEmailPopupProps> = ({
  email,
  onDone,
  onClose,
}) => {
  const [notice, setNotice] = useState("");
  const sentTo = useRef("");
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    if (!email) {
      sentTo.current = "";
      return;
    }
    if (sentTo.current === email) return;
    sentTo.current = email;
    setNotice("Sending your code...");
    axios
      .post(SEND_OTP_API_ROUTE, { email, ...BITCOIN_YAY_EMAIL })
      .then((response) => {
        // Confirmed moments ago, so the API sends no new code.
        if (response.data?.data === "Email Already Verified") done.current();
        else setNotice("Code sent. Check your spam folder too.");
      })
      .catch((error: unknown) =>
        setNotice(
          (axios.isAxiosError(error) &&
            extractApiMessage(error.response?.data)) ||
            "We couldn't send the code. Please use Resend below."
        )
      );
  }, [email]);

  return (
    <EmailVerificationPopup
      isOpen={Boolean(email)}
      onClose={onClose}
      email={email}
      onVerified={onDone}
      onResendCode={() => setNotice("A new code is on its way.")}
      verificationApiRoute={VERIFY_OTP_API_ROUTE}
      resendApiRoute={SEND_OTP_API_ROUTE}
      resendFields={BITCOIN_YAY_EMAIL}
      notice={notice}
    />
  );
};

export default ConfirmEmailPopup;
