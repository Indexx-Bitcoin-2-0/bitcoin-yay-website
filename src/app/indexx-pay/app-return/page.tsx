"use client";

import { Suspense, useEffect, useMemo } from "react";
import { useSearchParams } from "next/navigation";

/**
 * indexx Pay sends a shopper who paid in the Bitcoin Yay app here (it only
 * returns to https pages), and this page opens the app at once with the order.
 * The coins are credited by indexx Pay's confirmation, not by this page, so a
 * shopper who never gets back to the app still receives them.
 */
function AppReturn() {
  const params = useSearchParams();
  const paid = params.get("status") === "success";
  const orderId = (params.get("orderId") || "").replace(/[^0-9A-Za-z_-]/g, "");

  const appLink = useMemo(() => {
    const q = new URLSearchParams({ method: "indexxpay" });
    if (orderId) q.set("orderId", orderId);
    return `bitcoinyay://payment/${paid ? "success" : "cancel"}?${q.toString()}`;
  }, [paid, orderId]);

  useEffect(() => {
    window.location.href = appLink;
  }, [appLink]);

  return (
    <main className="min-h-[70vh] flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-md text-center">
        <h1 className="text-2xl md:text-3xl font-bold text-white mb-4">
          {paid ? "Payment received" : "Payment not completed"}
        </h1>
        <p className="text-base md:text-lg text-gray-300 mb-2">
          {paid
            ? "Your BTCY will be in your wallet in the Bitcoin Yay app in a moment."
            : "You weren't charged. You can try again in the Bitcoin Yay app."}
        </p>
        {orderId && <p className="text-sm text-gray-400 mb-8">Order {orderId}</p>}
        <a
          href={appLink}
          className="inline-flex items-center justify-center w-full max-w-[320px] min-h-[52px] rounded-full px-8 bg-primary text-black text-lg font-semibold transition hover:opacity-90 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          Open the app
        </a>
      </div>
    </main>
  );
}

export default function IndexxPayAppReturnPage() {
  return (
    <Suspense fallback={null}>
      <AppReturn />
    </Suspense>
  );
}
