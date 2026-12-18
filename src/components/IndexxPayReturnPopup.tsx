"use client";

import React, { useEffect, useState } from "react";
import Image, { StaticImageData } from "next/image";
import PopupComponent from "@/components/PopupComponent";

/**
 * After the indexx Pay sign-up page sends the shopper back (?indexxpay=success
 * or ?indexxpay=cancelled), say what happened, then clean the address bar.
 */
const IndexxPayReturnPopup: React.FC<{ planName?: string; icon?: StaticImageData }> = ({ planName, icon }) => {
  const [result, setResult] = useState<"success" | "cancelled" | null>(null);

  useEffect(() => {
    const url = new URL(window.location.href);
    const value = url.searchParams.get("indexxpay");
    if (value !== "success" && value !== "cancelled") return;
    setResult(value);
    url.searchParams.delete("indexxpay");
    window.history.replaceState(null, "", url.pathname + (url.search ? url.search : "") + url.hash);
  }, []);

  const plan = planName || "Power Mining";
  const close = () => setResult(null);

  return (
    <PopupComponent isOpen={result !== null} onClose={close}>
      <div className="w-90 md:w-120 lg:w-140 p-6 md:p-8 xl:p-10 text-center">
        {icon && (
          <Image
            src={icon}
            alt=""
            className={`mx-auto mb-5 w-20 h-20 md:w-24 md:h-24 object-contain ${result === "success" ? "" : "opacity-60 grayscale"}`}
          />
        )}
        {result === "success" ? (
          <>
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">Payment received</h2>
            <p className="text-base md:text-lg text-gray-300 mb-2">
              Thank you. {plan} is now active on your account.
            </p>
            <p className="text-base md:text-lg text-white font-semibold mb-3">
              Open the Bitcoin Yay app on your phone and tap Start Mining to mine at the faster speed.
            </p>
            <p className="text-sm md:text-base text-gray-400 mb-8">
              Card and PayPal renew each month. indexx Pay emails you a receipt and a link to manage or cancel your plan.
              A bank, Zelle, wire or Venmo payment switches it on once the money arrives.
            </p>
          </>
        ) : (
          <>
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">Payment not completed</h2>
            <p className="text-base md:text-lg text-gray-300 mb-8">
              Nothing was charged. You can choose {plan} again whenever you&apos;re ready.
            </p>
          </>
        )}
        <button
          type="button"
          onClick={close}
          className="mx-auto w-full max-w-[320px] min-h-[52px] rounded-full px-8 bg-primary text-black text-lg font-semibold transition hover:opacity-90 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          {result === "success" ? "Start mining in the mobile app" : "Close"}
        </button>
      </div>
    </PopupComponent>
  );
};

export default IndexxPayReturnPopup;
