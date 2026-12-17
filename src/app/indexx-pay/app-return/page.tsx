"use client";

import { Suspense, useEffect, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import CustomButton2 from "@/components/CustomButton2";
import CheckMarkButtonImage from "@/assets/images/buttons/check-mark-button.webp";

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
        <div className="flex justify-center">
          <CustomButton2
            image={CheckMarkButtonImage}
            text="Open the app"
            onClick={() => {
              window.location.href = appLink;
            }}
            imageStyling="w-24"
          />
        </div>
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
