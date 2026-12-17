 "use client";

import React from "react";
import Image from "next/image";
import PopupComponent from "@/components/PopupComponent";
import PayPalIcon from "@/assets/images/popup/paypal.svg";
import StripeIcon from "@/assets/images/popup/stripe.svg";
import WireIcon from "@/assets/images/popup/wire.svg";
import ZelleIcon from "@/assets/images/popup/zelle.svg";
import TygaPayIcon from "@/assets/images/popup/tygapay.svg";
import VenmoIcon from "@/assets/images/popup/venmo.svg";
import AchIcon from "@/assets/images/popup/ach.svg";
import CreditCardIcon from "@/assets/images/popup/creditCard.svg";
import { POWER_MINING_STRIPE_ENABLED } from "@/lib/api-config";

export type PaymentMethod = "paypal" | "stripe" | "creditcard" | "ach" | "wire" | "zelle" | "tygapay" | "venmo" | "indexxpay";

// Test site: Power Mining is paid through indexx Pay only (set NEXT_PUBLIC_INDEXX_PAY_ONLY=off for the old list).
const INDEXX_PAY_ONLY = process.env.NEXT_PUBLIC_INDEXX_PAY_ONLY !== "off";

interface PaymentMethodPopupProps {
    isOpen: boolean;
    onClose: () => void;
    onSelectPaymentMethod: (method: PaymentMethod) => void;
    planName?: string;
    subscriptionAmount?: number;
    finalAmount?: number;
}

const formatCurrency = (value: number) =>
    value.toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
    });

const PaymentMethodPopup: React.FC<PaymentMethodPopupProps> = ({
    isOpen,
    onClose,
    onSelectPaymentMethod,
    planName,
    subscriptionAmount,
    finalAmount,
}) => {
    const hasDiscount =
        finalAmount !== undefined &&
        subscriptionAmount !== undefined &&
        finalAmount < subscriptionAmount;
    const amountLabel = hasDiscount
        ? ""
        : subscriptionAmount !== undefined
            ? ` • ${formatCurrency(subscriptionAmount)}`
            : "";
    const planLabel =
        planName || subscriptionAmount !== undefined
            ? `${planName ?? "Subscription"}${amountLabel}`
            : null;

    const handlePaymentMethodClick = (method: PaymentMethod, disabled: boolean) => {
        if (disabled) return;

        onSelectPaymentMethod(method);
        // Don't close - the parent will handle showing the confirmation popup
    };

    const allMethods = [
        {
            id: "creditcard" as PaymentMethod,
            name: "Credit Card (via PayPal)",
            description: "Pay securely with your credit or debit card through PayPal.",
            disabled: false,
            icon: (
                <Image
                    src={CreditCardIcon}
                    alt="Credit Card"
                    className="w-10 h-10 md:w-12 md:h-12 object-contain"
                />
            ),
        },

        {
            id: "paypal" as PaymentMethod,
            name: "PayPal",
            description: "Use your PayPal wallet, PayPal Credit, or linked cards.",
            disabled: false,
            icon: (
                <Image
                    src={PayPalIcon}
                    alt="PayPal"
                    className="w-10 h-10 md:w-12 md:h-12 object-contain"
                />
            ),
        },
        {
            id: "stripe" as PaymentMethod,
            name: "Stripe",
            description: POWER_MINING_STRIPE_ENABLED
                ? "Pay with your credit or debit card (powered by Stripe)."
                : "Stripe is currently unavailable for Power Mining subscriptions.",
            disabled: !POWER_MINING_STRIPE_ENABLED,
            icon: (
                <Image
                    src={StripeIcon}
                    alt="Stripe"
                    className="w-10 h-10 md:w-12 md:h-12 object-contain"
                />
            ),
        },

        {
            id: "ach" as PaymentMethod,
            name: "ACH",
            description: "This option is not available for subscription payments",
            disabled: true,
            icon: (
                <Image
                    src={AchIcon}
                    alt="PayPal"
                    className="w-10 h-10 md:w-12 md:h-12 object-contain"
                />
            ),
        },
        {
            id: "wire" as PaymentMethod,
            name: "Wire transfer",
            description: "This option is not available for subscription payments",
            disabled: true,
            icon: (
                <Image
                    src={WireIcon}
                    alt="PayPal"
                    className="w-10 h-10 md:w-12 md:h-12 object-contain"
                />
            ),
        },
        {
            id: "zelle" as PaymentMethod,
            name: "Zelle",
            description: "This option is not available for subscription payments",
            disabled: true,
            icon: (
                <Image
                    src={ZelleIcon}
                    alt="PayPal"
                    className="w-10 h-10 md:w-12 md:h-12 object-contain"
                />
            ),
        },
        {
            id: "tygapay" as PaymentMethod,
            name: "TygaPay",
            description: "This option is not available for subscription payments",
            disabled: true,
            icon: (
                <Image
                    src={TygaPayIcon}
                    alt="PayPal"
                    className="w-10 h-10 md:w-12 md:h-12 object-contain"
                />
            ),
        },
        {
            id: "venmo" as PaymentMethod,
            name: "Venmo",
            description: "This option is not available for subscription payments",
            disabled: true,
            icon: (
                <Image
                    src={VenmoIcon}
                    alt="PayPal"
                    className="w-10 h-10 md:w-12 md:h-12 object-contain"
                />
            ),
        },
    ];

    const paymentMethods = allMethods;

    return (
        <PopupComponent isOpen={isOpen} onClose={onClose}>
            <div className="w-90 md:w-120 lg:w-140 p-6 md:p-8 xl:p-10 max-h-[70vh] overflow-y-auto">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl md:text-3xl font-bold text-white">
                        Select Payment Method
                    </h2>
                </div>
                <p className="text-base md:text-lg text-gray-400 mb-8">
                    Choose how you'd like to pay for your subscription
                </p>
                {planLabel && (
                    <p className="text-sm md:text-base text-tertiary text-center mb-6">
                        <span>{planLabel}</span>
                        {hasDiscount && (
                            <span className="ml-2 inline-flex items-center gap-2">
                                <span className="text-white/60 line-through">
                                    {formatCurrency(subscriptionAmount)}
                                </span>
                                <span className="font-semibold text-white">
                                    {formatCurrency(finalAmount)}
                                </span>
                            </span>
                        )}
                    </p>
                )}

                {INDEXX_PAY_ONLY ? (
                    <div className="mx-auto w-full max-w-[460px] flex flex-col gap-3">
                        <button
                            type="button"
                            onClick={() => handlePaymentMethodClick("indexxpay", false)}
                            className="flex w-full min-h-[64px] items-center justify-center gap-3 rounded-[14px] px-6 text-white text-lg md:text-xl font-semibold tracking-[0.01em] bg-[linear-gradient(180deg,#3460c9_0%,#2c51b1_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_8px_20px_-8px_rgba(44,81,177,0.75)] transition hover:brightness-110 active:translate-y-px focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#8db6ff]"
                        >
                            <Image src="/logos/pay.png" alt="" width={34} height={30} className="rounded-md bg-white p-[2px]" />
                            <span>
                                Pay with <b className="font-extrabold">indexx Pay</b>
                            </span>
                        </button>
                        <p className="text-center text-sm text-tertiary">
                            indexx Pay supports Card, Apple Pay, Google Pay, PayPal, bank (ACH), Zelle, wire or USDT. Card and PayPal renew each month.
                        </p>
                    </div>
                ) : (
                <div className="flex flex-col gap-4">
                    {paymentMethods.map((method) => (
                        <button
                            key={method.id}
                            onClick={() => handlePaymentMethodClick(method.id, method.disabled)}
                            disabled={method.disabled}
                            className={`flex items-center gap-4 p-4 rounded-lg border transition-all text-left group ${method.disabled
                                ? "border-bg2/50 opacity-50 cursor-not-allowed"
                                : "border-bg2 hover:border-primary/50 cursor-pointer"
                                }`}
                        >
                            <div className={`w-12 h-12 md:w-16 md:h-16 flex items-center justify-center flex-shrink-0"
                                }`}>
                                <div className={method.disabled ? "opacity-50" : ""}>
                                    {method.icon}
                                </div>
                            </div>
                            <div className="flex-1">
                                <p className={`text-lg md:text-xl font-semibold transition-colors ${method.disabled ? "text-gray-500" : "text-white"
                                    }`}>
                                    {method.name}
                                </p>
                                <p className={`text-sm md:text-base mt-1 ${method.disabled ? "text-gray-600" : "text-gray-400"
                                    }`}>
                                    {method.description}
                                </p>
                            </div>
                        </button>
                    ))}
                </div>
                )}
            </div>
        </PopupComponent>
    );
};

export default PaymentMethodPopup;
