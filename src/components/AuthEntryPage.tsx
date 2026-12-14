"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import LoginPopup from "@/components/LoginPopup";
import RegisterPopup from "@/components/RegisterPopup";

type Mode = "login" | "register";

// Only same-site paths are allowed as ?redirect= targets (no open redirect).
const safeRedirect = (value: string | null): string => {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/";
  if (value.startsWith("/login") || value.startsWith("/register")) return "/";
  return value;
};

// /login and /register: sign-in and sign-up live in popups, so these routes
// open the matching popup. A user who is already logged in never sees them:
// they are sent on to ?redirect= (a same-site path) or the home page.
const AuthEntry = ({ mode }: { mode: Mode }) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, isLoading } = useAuth();
  const [open, setOpen] = useState<Mode | null>(null);
  // The popups call onLoginSuccess/onRegisterSuccess and then onClose; after a
  // success, the close must not send the user home instead of to the target.
  const succeeded = useRef(false);

  const target = safeRedirect(searchParams.get("redirect"));
  // A referral link (?referral=CODE) already opens the sign-up popup from the
  // navbar (ReferralHandler), with the code filled in; don't open a second one.
  const hasReferral =
    Boolean(searchParams.get("referral")) ||
    (typeof window !== "undefined" && /referral=/.test(window.location.href));

  useEffect(() => {
    if (isLoading) return;
    if (isAuthenticated) {
      router.replace(target);
      return;
    }
    if (!(mode === "register" && hasReferral)) setOpen(mode);
  }, [isLoading, isAuthenticated, mode, hasReferral, router, target]);

  const done = () => {
    succeeded.current = true;
    setOpen(null);
    router.replace(target);
  };
  const close = () => {
    setOpen(null);
    if (succeeded.current) return;
    router.replace("/");
  };

  if (isLoading || isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <>
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center">
          <h1 className="text-2xl font-semibold mb-6">
            {mode === "login" ? "Log in to Bitcoin Yay" : "Create your Bitcoin Yay account"}
          </h1>
          <div className="flex gap-4 justify-center">
            <button
              type="button"
              className="px-6 py-2 rounded-full bg-primary text-black font-semibold"
              onClick={() => setOpen("login")}
            >
              Log in
            </button>
            <button
              type="button"
              className="px-6 py-2 rounded-full border border-primary text-primary font-semibold"
              onClick={() => setOpen("register")}
            >
              Sign up
            </button>
          </div>
        </div>
      </div>

      <LoginPopup
        isOpen={open === "login"}
        onClose={close}
        onLoginSuccess={done}
        onRegisterClick={() => setOpen("register")}
      />
      <RegisterPopup
        isOpen={open === "register"}
        onClose={close}
        onRegisterSuccess={done}
        onLoginClick={() => setOpen("login")}
      />
    </>
  );
};

// useSearchParams needs a Suspense boundary in the app router.
const AuthEntryPage = ({ mode }: { mode: Mode }) => (
  <Suspense fallback={<div className="min-h-screen" />}>
    <AuthEntry mode={mode} />
  </Suspense>
);

export default AuthEntryPage;
