"use client";

import axios from "axios";
import { API_BASE_URL, EXTERNAL_URLS, INDEXX_PAY_ONLY } from "@/lib/api-config";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { IndexxPayClient } from "indexx-pay-js-sdk";
import { ChevronDown, Check } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import CustomButton2 from "@/components/CustomButton2";
import PaymentPopup from "./PaymentPopup";
import WireTransferPopup from "./WireTransferPopup";
import IndexxPayPopup from "./IndexxPayPopup";
import LoginPopup from "@/components/LoginPopup";
import { useAuth } from "@/contexts/AuthContext";

import ArtImage1 from "@/assets/images/quantum-mining/quantum-mining-icon.webp";
import ArtImage2 from "@/assets/images/quantum-mining/bitcoin-art-3.svg";
import ArtImage3 from "@/assets/images/quantum-mining/art-1.webp";
import ArtImage4 from "@/assets/images/quantum-mining/art-4.webp";
import ArtImage5 from "@/assets/images/quantum-mining/art-5.webp";

import USDTIcon from "@/assets/images/quantum-mining/tether.webp";
import USDCIcon from "@/assets/images/quantum-mining/usdc.webp";
import PaypalIcon from "@/assets/images/quantum-mining/paypal.webp";
import USDIcon from "@/assets/images/quantum-mining/usd.webp";
import BTCYIcon from "@/assets/images/quantum-mining/btcy-icon.webp";
import WireTransferIcon from "@/assets/images/quantum-mining/wireTransfer.svg";
import StripeIcon from "@/assets/images/quantum-mining/stripe.png";

import FlagIcon from "@/assets/images/quantum-mining/american-flag.webp";
import GlobeIcon from "@/assets/images/quantum-mining/globe-icon.webp";

import CartButtonImage from "@/assets/images/buttons/cart-button.webp";
import OrderHistoryButtonImage from "@/assets/images/buttons/note-button.webp";
import SuccessPopup from "./SuccessPopup";
import UnsuccessPopup from "./UnsuccessPopup";
import VerifyingPaymentPopup from "./VerifyingPaymentPopup";
import CancelConfirmationPopup from "./CancelConfirmationPopup";
import { getAuthenticatedWalletUrl } from "@/lib/authenticated-wallet";

import CardImage1 from "@/assets/images/home/card-1.webp";
import CardImage2 from "@/assets/images/home/card-2.webp";
import CardImage3 from "@/assets/images/home/card-3.webp";

const WALLET_OVERVIEW_BASE_URL: string = EXTERNAL_URLS.app.walletOverview;

import {
  PaymentOption,
  CryptoOrderData,
  createQuantumOrder,
  checkQuantumCryptoPayment,
  checkQuantumCryptoPaymentByTx,
  cancelQuantumOrder,
  getUserOrder,
  fetchPrices,
  createQuantumSocket,
  processPayPalReturn,
  storeQuantumPaymentOrderData,
  clearQuantumPaymentOrderData,
  isCryptoPayment,
  optionToCurrencyIn,
  calculateBTCYAmount,
  MIN_PURCHASE_AMOUNT_USD,
  validateOrderData,
  SocketEventHandlers,
  QuantumOrderSocketPayload,
  QuantumCryptoPaymentCheckResult,
} from "@/lib/quantum-mining";
import { analytics } from "@/lib/analytics";

interface Errors {
  payAmount?: string;
  selectedNetwork?: string;
}

const ComingSoonBadge = ({ label = "Coming soon" }: { label?: string }) => (
  <span
    className="ml-2 inline-block rounded-full border px-2 py-0.5 text-xs md:text-sm animate-pulse"
    style={{
      borderColor: "#FD923A",
      color: "#FD923A",
      backgroundColor: "rgba(253,146,58,0.12)",
      lineHeight: "1",
      verticalAlign: "middle",
      transform: "translateY(-1px)",
    }}
  >
    {label}
  </span>
);

const ORDER_ID_KEYS = ["orderId", "order_id", "orderID", "id"] as const;

type OrderSignal = QuantumOrderSocketPayload & { raw?: unknown };

const toNumeric = (value: unknown): number | undefined => {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : undefined;
  }
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
};

const buildOrderSignal = (
  source: Record<string, unknown>,
  orderId: string,
  raw: unknown
): OrderSignal => {
  const statusCandidates = [
    source.status,
    source.state,
    source.currentStatus,
    source.paymentStatus,
  ];
  const amountCandidates = [
    source.amount,
    source.orderAmount,
    source.total,
    source.value,
  ];
  const currencyCandidates = [
    source.currency,
    source.currencyCode,
    source.currency_code,
    source.currencyIso,
  ];
  const paymentTypeCandidates = [
    source.paymentType,
    source.payment_type,
    source.paymentMethod,
    source.payment_method,
    source.method,
  ];
  const orderTypeCandidates = [
    source.orderType,
    source.order_type,
    source.type,
    source.category,
  ];

  let amount = undefined;
  for (const candidate of amountCandidates) {
    const parsed = toNumeric(candidate);
    if (parsed !== undefined) {
      amount = parsed;
      break;
    }
  }

  let currency: string | undefined;
  for (const candidate of currencyCandidates) {
    if (typeof candidate === "string" && candidate.trim()) {
      currency = candidate;
      break;
    }
  }

  const nestedAmount = source.amount;
  if (typeof nestedAmount === "object" && nestedAmount !== null) {
    const nested = nestedAmount as Record<string, unknown>;
    if (amount === undefined) {
      const nestedValue = toNumeric(
        nested.value ?? nested.total ?? nested.amount
      );
      if (nestedValue !== undefined) {
        amount = nestedValue;
      }
    }
    if (!currency) {
      const nestedCurrency =
        nested.currency ??
        nested.currencyCode ??
        nested.currency_code ??
        nested.currencyIso;
      if (typeof nestedCurrency === "string" && nestedCurrency.trim()) {
        currency = nestedCurrency;
      }
    }
  }

  let paymentType: string | undefined;
  for (const candidate of paymentTypeCandidates) {
    if (typeof candidate === "string" && candidate.trim()) {
      paymentType = candidate;
      break;
    }
  }

  let orderType: string | undefined;
  for (const candidate of orderTypeCandidates) {
    if (typeof candidate === "string" && candidate.trim()) {
      orderType = candidate;
      break;
    }
  }

  let status: string | undefined;
  for (const candidate of statusCandidates) {
    if (typeof candidate === "string" && candidate.trim()) {
      status = candidate;
      break;
    }
  }

  return {
    orderId,
    status,
    amount,
    currency,
    paymentType,
    orderType,
    raw,
  };
};

const findOrderSignal = (
  payload: unknown,
  orderIds: string[],
  visited = new WeakSet<object>()
): OrderSignal | null => {
  if (!payload || !orderIds.length) return null;
  if (Array.isArray(payload)) {
    if (visited.has(payload as unknown as object)) return null;
    visited.add(payload as unknown as object);
    for (const item of payload) {
      const match = findOrderSignal(item, orderIds, visited);
      if (match) return match;
    }
    return null;
  }

  if (typeof payload !== "object" || payload === null) {
    return null;
  }

  if (visited.has(payload as object)) return null;
  visited.add(payload as object);

  const record = payload as Record<string, unknown>;

  for (const key of ORDER_ID_KEYS) {
    const value = record[key];
    if (typeof value === "string" || typeof value === "number") {
      const id = String(value);
      if (orderIds.includes(id)) {
        return buildOrderSignal(record, id, payload);
      }
    }
  }

  for (const value of Object.values(record)) {
    const match = findOrderSignal(value, orderIds, visited);
    if (match) return match;
  }

  return null;
};

const COMPLETED_STATUS_KEYWORDS = [
  "completed",
  "complete",
  "approved",
  "captured",
  "success",
  "succeeded",
  "done",
  "paid",
  "confirmed",
] as const;

const isCompletedStatus = (status?: string) => {
  if (!status) return false;
  const normalized = status.toLowerCase();
  return COMPLETED_STATUS_KEYWORDS.some((keyword) =>
    normalized.includes(keyword)
  );
};

// Two different kinds of thing were being flattened into one list: a
// currency you already hold (USDT, USDC, USD -- you're paying with a
// balance) versus a payment method/portal that moves new money in
// (Indexx Pay, PayPal, a wire, a card processor).
const CURRENCY_PAYMENT_OPTIONS = [
  {
    name: "USDT",
    icon: USDTIcon,
    optionIconClassName: "w-10 h-10",
    inputIconClassName: "w-10 h-10",
  },
  {
    name: "USDC",
    icon: USDCIcon,
    optionIconClassName: "w-10 h-10",
    inputIconClassName: "w-10 h-10",
  },
  {
    name: "USD",
    icon: USDIcon,
    optionIconClassName: "w-10 h-10",
    inputIconClassName: "w-14 h-10",
  },
] as const;

// With INDEXX_PAY_ONLY on, indexx Pay is the one way to pay: its checkout
// offers card, Apple Pay, Google Pay, PayPal, bank, Zelle, wire and USDT.
// With it off, the page shows the older choices as before, without indexx Pay.

const METHOD_PAYMENT_OPTIONS = [
  {
    name: "Indexx Pay",
    icon: "/logos/pay.png",
    optionIconClassName: "w-10 h-10 rounded-lg",
    inputIconClassName: "w-10 h-10 rounded-lg",
  },
  {
    name: "PayPal",
    icon: PaypalIcon,
    optionIconClassName: "w-10 h-10",
    inputIconClassName: "w-10 h-10",
  },
  {
    name: "Wire Transfer",
    icon: WireTransferIcon,
    optionIconClassName: "w-20 h-10",
    inputIconClassName: "w-20 h-10",
  },
  {
    name: "Stripe",
    icon: StripeIcon,
    optionIconClassName: "w-10 h-10",
    inputIconClassName: "w-10 h-10",
    disabled: true,
  },
] as const;

const PAYMENT_OPTIONS = [
  ...CURRENCY_PAYMENT_OPTIONS,
  ...METHOD_PAYMENT_OPTIONS,
] as const;

const AUTO_CHECK_DURATION_MS = 2 * 60 * 1000;
const AUTO_CHECK_INTERVAL_MS = 10 * 1000;

const sleep = (ms: number) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

const getMessageFromResult = (value: unknown, fallback: string) => {
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (typeof record.message === "string" && record.message.trim()) {
      return record.message;
    }
  }
  return fallback;
};

const getCryptoPaymentLabel = (order: CryptoOrderData): "USDT" | "USDC" =>
  order.paymentMethod.toUpperCase() as "USDT" | "USDC";

const buildCryptoOrderSignal = (
  order: CryptoOrderData,
  raw: unknown,
  overrides: Partial<OrderSignal> = {}
): OrderSignal => {
  const paymentType = getCryptoPaymentLabel(order);

  return {
    orderId: order.orderId,
    amount: order.amount,
    currency: paymentType,
    paymentType,
    orderType: "Quantum",
    raw,
    ...overrides,
  };
};

const isConfirmedQuantumPayment = (
  result?: QuantumCryptoPaymentCheckResult
) => {
  if (!result) return false;
  return result.paymentReceived || isCompletedStatus(result.status);
};

const QuantumMiningPage = () => {
  const { user } = useAuth();
  const indexxPayClient = useMemo(
    () =>
      new IndexxPayClient({
        baseUrl: API_BASE_URL,
        getToken: () => user?.access_token ?? "",
      }),
    [user?.access_token]
  );

  const [payAmount, setPayAmount] = useState("");
  const [getAmount, setGetAmount] = useState("");
  const [chosenPaymentOption, setSelectedPaymentOption] =
    useState<PaymentOption>(INDEXX_PAY_ONLY ? "Indexx Pay" : "USDT");
  const selectedPaymentOption: PaymentOption = INDEXX_PAY_ONLY ? "Indexx Pay" : chosenPaymentOption;
  const [selectedNetwork, setSelectedNetwork] = useState<"Ethereum" | "Solana">(
    "Ethereum"
  );
  const [isNetworkDropdownOpen, setIsNetworkDropdownOpen] = useState(false);
  const [isPaymentPopupOpen, setIsPaymentPopupOpen] = useState(false);
  const [isWireTransferPopupOpen, setIsWireTransferPopupOpen] = useState(false);
  const [isIndexxPayPopupOpen, setIsIndexxPayPopupOpen] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [isLoginPopupOpen, setIsLoginPopupOpen] = useState(false);
  const [btcyPrice, setBtcyPrice] = useState(0);
  // Active order (crypto only)
  const [activeOrder, setActiveOrder] = useState<CryptoOrderData | null>(null);
  const [pendingOrderId, setPendingOrderId] = useState<string | null>(null);
  const [latestOrderSignal, setLatestOrderSignal] =
    useState<OrderSignal | null>(null);

  // Popups
  const [successOpen, setSuccessOpen] = useState(false);
  const [failOpen, setFailOpen] = useState(false);
  const [isVerifyingPopupOpen, setIsVerifyingPopupOpen] = useState(false);
  const [isCancelConfirmOpen, setIsCancelConfirmOpen] = useState(false);
  const [failRequiresTxHash, setFailRequiresTxHash] = useState(false);
  const [failureMessage, setFailureMessage] = useState<string>();
  const [isTxVerificationSubmitting, setIsTxVerificationSubmitting] =
    useState(false);
  const [cancelError, setCancelError] = useState<string>();
  const [isCancellingOrder, setIsCancellingOrder] = useState(false);
  const [walletUrl, setWalletUrl] = useState(WALLET_OVERVIEW_BASE_URL);
  const [usdxxBalance, setUsdxxBalance] = useState<number | null>(null);
  const [isLoadingUsdxxBalance, setIsLoadingUsdxxBalance] = useState(false);
  const [usdxxBalanceError, setUsdxxBalanceError] = useState<string | null>(
    null
  );
  const [isIndexxPayBusy, setIsIndexxPayBusy] = useState(false);
  // Coming back from the indexx Pay checkout with the browser's Back button
  // can restore this page as it was left, still "Opening indexx Pay…".
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setIsIndexxPayBusy(false);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  // Socket
  const socketRef = useRef<unknown>(null);
  const activeOrderRef = useRef<CryptoOrderData | null>(null);
  const pendingOrderIdRef = useRef<string | null>(null);
  const verificationRunIdRef = useRef(0);

  const handledReturnRef = useRef(false);
  const handledIndexxPayReturnRef = useRef(false);

  // Track Page View
  useEffect(() => {
    analytics.trackPageView("Quantum Mining");
  }, []);

  useEffect(() => {
    activeOrderRef.current = activeOrder;
  }, [activeOrder]);

  useEffect(() => {
    pendingOrderIdRef.current = pendingOrderId;
  }, [pendingOrderId]);

  useEffect(() => {
    if (selectedPaymentOption !== "Indexx Pay" || !user?.email) {
      setUsdxxBalance(null);
      setUsdxxBalanceError(null);
      setIsLoadingUsdxxBalance(false);
      return;
    }

    let active = true;
    setIsLoadingUsdxxBalance(true);
    setUsdxxBalanceError(null);
    indexxPayClient
      .getBalance(user.email)
      .then((result) => {
        if (!active) return;
        setUsdxxBalance(Number(result.balance));
        setUsdxxBalanceError(null);
      })
      .catch((error) => {
        if (!active) return;
        // Surfaced in the UI below instead of failing silently -- a bare
        // `null` balance used to be indistinguishable from "still loading".
        console.error("Indexx Pay getBalance failed:", error);
        setUsdxxBalance(null);
        setUsdxxBalanceError(
          error instanceof Error
            ? error.message
            : "Couldn't load your USDXX balance."
        );
      })
      .finally(() => {
        if (active) setIsLoadingUsdxxBalance(false);
      });

    return () => {
      active = false;
    };
  }, [indexxPayClient, selectedPaymentOption, user?.email]);

  useEffect(() => {
    let isActive = true;

    const buildWalletLink = async () => {
      const url = await getAuthenticatedWalletUrl(WALLET_OVERVIEW_BASE_URL);
      if (isActive) {
        setWalletUrl(url);
      }
    };

    buildWalletLink();

    return () => {
      isActive = false;
    };
  }, [user]);

  const upsertLatestSignal = useCallback((signal: OrderSignal) => {
    setLatestOrderSignal((prev) => {
      if (!prev || prev.orderId !== signal.orderId) {
        return signal;
      }
      return {
        ...prev,
        ...signal,
      };
    });
  }, []);

  const getTrackedOrderIds = useCallback(() => {
    const ids = new Set<string>();
    if (pendingOrderIdRef.current) {
      ids.add(pendingOrderIdRef.current);
    }
    if (activeOrderRef.current?.orderId) {
      ids.add(activeOrderRef.current.orderId);
    }
    return Array.from(ids);
  }, []);

  const openGenericFailure = useCallback((message?: string) => {
    verificationRunIdRef.current += 1;
    setIsPaymentPopupOpen(false);
    setIsWireTransferPopupOpen(false);
    setIsIndexxPayPopupOpen(false);
    setIsVerifyingPopupOpen(false);
    setFailRequiresTxHash(false);
    setFailureMessage(message);
    setIsTxVerificationSubmitting(false);
    setFailOpen(true);
  }, []);

  const openTxHashFallback = useCallback((message?: string) => {
    verificationRunIdRef.current += 1;
    setIsPaymentPopupOpen(false);
    setIsWireTransferPopupOpen(false);
    setIsIndexxPayPopupOpen(false);
    setIsVerifyingPopupOpen(false);
    setFailRequiresTxHash(true);
    setFailureMessage(message);
    setIsTxVerificationSubmitting(false);
    setFailOpen(true);
  }, []);

  const finalizeOrder = useCallback(
    (signal?: OrderSignal) => {
      if (signal) {
        upsertLatestSignal(signal);
      }
      verificationRunIdRef.current += 1;
      setIsPaymentPopupOpen(false);
      setIsWireTransferPopupOpen(false);
      setIsIndexxPayPopupOpen(false);
      setIsVerifyingPopupOpen(false);
      setFailOpen(false);
      setFailRequiresTxHash(false);
      setFailureMessage(undefined);
      setIsTxVerificationSubmitting(false);
      setIsCancelConfirmOpen(false);
      setCancelError(undefined);
      setIsCancellingOrder(false);
      setSuccessOpen(true);
      analytics.trackPurchaseComplete({
        order_id: signal?.orderId || pendingOrderIdRef.current || "unknown",
        amount: signal?.amount || Number(payAmount) || 0,
        currency: signal?.currency || selectedPaymentOption || "USD",
      });
      setActiveOrder(null);
      setPendingOrderId(null);
      activeOrderRef.current = null;
      pendingOrderIdRef.current = null;
      clearQuantumPaymentOrderData();
    },
    [upsertLatestSignal]
  );

  useEffect(() => {
    if (handledReturnRef.current) return;
    handledReturnRef.current = true;

    if (typeof window === "undefined") return;

    const url = new URL(window.location.href);
    const result = processPayPalReturn(url, user?.email);

    if (result.status === "none") return;

    // Clean URL immediately (no query params lingering)
    window.history.replaceState({}, "", url.origin + url.pathname);

    // Close any crypto modal just in case
    setIsPaymentPopupOpen(false);

    // Fast-fail on cancel
    if (result.status === "cancel") {
      (async () => {
        try {
          if (result.orderId) {
            const response = await cancelQuantumOrder({
              orderId: result.orderId,
            });
            const cancelResult = response.data;
            upsertLatestSignal({
              orderId: result.orderId,
              status: cancelResult.status || "OrderCancelled",
              orderType: "Quantum",
              raw: cancelResult,
            });
            openGenericFailure(
              getMessageFromResult(
                cancelResult,
                "The payment was cancelled before completion."
              )
            );
          } else {
            openGenericFailure("The payment was cancelled before completion.");
          }
        } catch (error) {
          console.error("cancelQuantumOrder failed:", error);
          openGenericFailure(
            error instanceof Error
              ? error.message
              : "The payment was cancelled before completion."
          );
        } finally {
          setActiveOrder(null);
          setPendingOrderId(null);
          activeOrderRef.current = null;
          pendingOrderIdRef.current = null;
          clearQuantumPaymentOrderData();
        }
      })();
      return;
    }

    // Success path -> fetch order details from backend (capture is already done server-side)
    if (result.status === "success") {
      if (!result.email || !result.orderId) {
        openGenericFailure(
          "We couldn't verify the payment details for this order."
        );
        clearQuantumPaymentOrderData();
        return;
      }

      setPendingOrderId(result.orderId);

      (async () => {
        // indexx Pay sends the shopper back as soon as the payment goes
        // through, and its signed "paid" message can reach our backend a few
        // seconds later. Keep checking for up to a minute before saying no.
        const waitUntil = Date.now() + 60_000;
        let showedVerifying = false;
        try {
          let res = await getUserOrder({
            email: result.email!,
            orderId: result.orderId!,
          });
          // Same reading of the order's status as below (the response's own
          // top-level "status" is the HTTP code, not the order's).
          const statusOf = (r: typeof res) => {
            const b =
              typeof r.data === "object" && r.data !== null
                ? (r.data as Record<string, unknown>)
                : {};
            const fromSignal = buildOrderSignal(b, result.orderId!, b).status;
            if (fromSignal) return fromSignal;
            const d = b.data as Record<string, unknown> | undefined;
            const o = b.order as Record<string, unknown> | undefined;
            const nested = d?.status ?? o?.status;
            return typeof nested === "string" ? nested : "";
          };
          while (!isCompletedStatus(statusOf(res)) && Date.now() < waitUntil) {
            if (/cancel|fail|expired|reject/i.test(statusOf(res))) break;
            if (!showedVerifying) {
              showedVerifying = true;
              setIsVerifyingPopupOpen(true);
            }
            await new Promise((resolve) => setTimeout(resolve, 3000));
            res = await getUserOrder({
              email: result.email!,
              orderId: result.orderId!,
            });
          }
          if (showedVerifying) setIsVerifyingPopupOpen(false);

          const body = res.data as unknown;
          const bodyRecord =
            typeof body === "object" && body !== null
              ? (body as Record<string, unknown>)
              : {};

          const signal = buildOrderSignal(
            bodyRecord,
            result.orderId!,
            bodyRecord
          );

          const fallbackStatus = (() => {
            if (signal.status) return signal.status;

            const directStatus = bodyRecord?.status;
            if (typeof directStatus === "string" && directStatus) {
              return directStatus;
            }

            const data = bodyRecord?.data as Record<string, unknown>;
            if (data?.status && typeof data.status === "string") {
              return data.status;
            }

            const order = bodyRecord?.order as Record<string, unknown>;
            if (order?.status && typeof order.status === "string") {
              return order.status;
            }

            const purchaseUnits = bodyRecord?.purchase_units as unknown[];
            if (purchaseUnits?.[0]) {
              const firstUnit = purchaseUnits[0] as Record<string, unknown>;
              const payments = firstUnit?.payments as Record<string, unknown>;
              const captures = payments?.captures as unknown[];
              if (captures?.[0]) {
                const firstCapture = captures[0] as Record<string, unknown>;
                const captureStatus = firstCapture?.status;
                if (typeof captureStatus === "string") {
                  return captureStatus;
                }
              }
            }

            return "";
          })();

          const normalizedStatus = signal.status || fallbackStatus;
          const withStatus: OrderSignal = {
            ...signal,
            status: normalizedStatus,
          };

          upsertLatestSignal(withStatus);

          if (isCompletedStatus(normalizedStatus)) {
            finalizeOrder(withStatus);
          } else if (!/cancel|fail|expired|reject/i.test(normalizedStatus)) {
            openGenericFailure(
              "Your payment is still being confirmed. Your BTCY will be added to your balance as soon as it is; there's no need to pay again."
            );
            setPendingOrderId(null);
            pendingOrderIdRef.current = null;
            clearQuantumPaymentOrderData();
          } else {
            openGenericFailure(
              "We couldn't confirm this payment. Please try again."
            );
            setPendingOrderId(null);
            pendingOrderIdRef.current = null;
            clearQuantumPaymentOrderData();
          }
        } catch (e) {
          console.error("getUserOrder failed:", e);
          if (showedVerifying) setIsVerifyingPopupOpen(false);
          openGenericFailure("We couldn't fetch the latest order status.");
          setPendingOrderId(null);
          pendingOrderIdRef.current = null;
          clearQuantumPaymentOrderData();
        }
      })();
    }
  }, [finalizeOrder, openGenericFailure, upsertLatestSignal, user?.email]);

  // Return from indexx_pay's hosted buy-btcy page (the "Open Indexx Pay
  // website instead" escape hatch in IndexxPayPopup). Unlike the PayPal
  // return above, there's no order to re-check the status of -- the
  // conversion was already confirmed there before it redirected back, so
  // these query params are the confirmed result itself.
  useEffect(() => {
    if (handledIndexxPayReturnRef.current) return;
    handledIndexxPayReturnRef.current = true;

    if (typeof window === "undefined") return;

    const url = new URL(window.location.href);
    const status = url.searchParams.get("indexxPayStatus");
    if (!status) return;

    window.history.replaceState({}, "", url.origin + url.pathname);

    if (status === "success") {
      // Anyone can craft this return URL, so the amounts in it are not shown
      // as fact -- the success screen stays generic and the user's real BTCY
      // balance is what they check. The conversion itself happened (and was
      // verified) server-side on indexx_pay before it redirected here.
      finalizeOrder({
        orderId: `indexxpay-${Date.now()}`,
        status: "COMPLETED",
        currency: "BTCY",
        paymentType: "Indexx Pay",
        orderType: "Quantum",
      });
      return;
    }

    // cancelled -- no order was ever created, nothing to undo.
    setIsIndexxPayPopupOpen(false);
  }, [finalizeOrder]);

  const handlePayAmountChange = (value: string) => {
    setPayAmount(value);

    const trimmed = value.trim();
    const numericValue = Number(value);

    setErrors((prev) => {
      const next: Errors = { ...prev };

      if (!trimmed) {
        delete next.payAmount;
      } else if (Number.isNaN(numericValue)) {
        next.payAmount = "Please enter a valid amount";
      } else if (numericValue < MIN_PURCHASE_AMOUNT_USD) {
        next.payAmount = `Minimum purchase is $${MIN_PURCHASE_AMOUNT_USD}`;
      } else {
        delete next.payAmount;
      }

      return next;
    });

    if (trimmed && !Number.isNaN(numericValue)) {
      const btcyAmount = calculateBTCYAmount(numericValue, btcyPrice);
      setGetAmount(btcyAmount.toFixed(2));
    } else {
      setGetAmount("");
    }
  };

  useEffect(() => {
    const fetchPricesData = async () => {
      try {
        const { btcyPrice } = await fetchPrices();
        setBtcyPrice(btcyPrice);
      } catch (error) {
        console.error("Failed to fetch BTC price:", error);
      }
    };
    fetchPricesData();
  }, []);

  useEffect(() => {
    const trimmed = payAmount.trim();
    const numericValue = Number(payAmount);

    if (trimmed && !Number.isNaN(numericValue)) {
      const btcyAmount = calculateBTCYAmount(numericValue, btcyPrice);
      setGetAmount(btcyAmount.toFixed(2));
    } else {
      setGetAmount("");
    }
  }, [btcyPrice, payAmount]);

  useEffect(() => {
    if (!user?.email) return;

    const socketHandlers: SocketEventHandlers = {
      onConnect: (socketId) => console.log("ws connected", socketId),
      onDisconnect: () => console.log("ws disconnected"),
      onOrderCreated: (data) => console.log("order:created", data),
      onPaymentWatching: (data) => console.log("payment:watching", data),
      onPaymentPending: (data) => {
        console.log("payment:pending", data);
        const tracked = getTrackedOrderIds();
        if (!tracked.length) return;
        const signal = findOrderSignal(data, tracked);
        if (signal) {
          upsertLatestSignal({
            ...signal,
            status: signal.status || "PENDING",
          });
        }
      },
      onOrderConfirmed: (data) => {
        console.log("order:confirmed", data);
        const tracked = getTrackedOrderIds();
        if (!tracked.length) return;
        let signal = findOrderSignal(data, tracked);
        if (
          !signal &&
          data &&
          typeof data === "object" &&
          "orderId" in data &&
          data.orderId
        ) {
          const orderId = String(data.orderId);
          if (tracked.includes(orderId)) {
            signal = buildOrderSignal(
              data as Record<string, unknown>,
              orderId,
              data
            );
          }
        }
        if (signal) {
          finalizeOrder({
            ...signal,
            status: signal.status || "COMPLETED",
          });
        }
      },
      onOrderExpired: (data) => {
        console.log("order:expired", data);
        const tracked = getTrackedOrderIds();
        if (!tracked.length) return;
        const signal = findOrderSignal(data, tracked);
        if (signal) {
          upsertLatestSignal({
            ...signal,
            status: signal.status || "EXPIRED",
          });
          verificationRunIdRef.current += 1;
          setIsPaymentPopupOpen(false);
          setIsWireTransferPopupOpen(false);
          setIsVerifyingPopupOpen(false);
          setIsCancelConfirmOpen(false);
          setCancelError(undefined);
          setIsCancellingOrder(false);
          setActiveOrder(null);
          activeOrderRef.current = null;
          setPendingOrderId(null);
          pendingOrderIdRef.current = null;
          setFailRequiresTxHash(false);
          setFailureMessage(
            "This order expired before the payment was confirmed."
          );
          setIsTxVerificationSubmitting(false);
          setFailOpen(true);
          clearQuantumPaymentOrderData();
        }
      },
      onOrdersUpdate: (data) => {
        console.log("orders:update", data);
        const tracked = getTrackedOrderIds();
        if (!tracked.length) return;
        const signal = findOrderSignal(data, tracked);
        if (signal) {
          upsertLatestSignal(signal);
          if (isCompletedStatus(signal.status)) {
            finalizeOrder(signal);
          }
        }
      },
    };

    const socket = createQuantumSocket(user.email, socketHandlers);
    socketRef.current = socket;

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [finalizeOrder, getTrackedOrderIds, upsertLatestSignal, user?.email]);

  const trimmedPayAmount = payAmount.trim();
  const numericPayAmount = Number(trimmedPayAmount);
  const hasNumericPayAmount =
    trimmedPayAmount.length > 0 && !Number.isNaN(numericPayAmount);
  const isBelowMinimumAmount =
    hasNumericPayAmount && numericPayAmount < MIN_PURCHASE_AMOUNT_USD;
  const isBuyDisabled =
    selectedPaymentOption === "Stripe" ||
    !hasNumericPayAmount ||
    isBelowMinimumAmount ||
    !!errors.payAmount;
  const selectedPaymentVisual =
    PAYMENT_OPTIONS.find((option) => option.name === selectedPaymentOption) ??
    PAYMENT_OPTIONS[0];

  const handleOpenCancelConfirmation = useCallback(() => {
    if (!activeOrderRef.current) {
      setIsPaymentPopupOpen(false);
      return;
    }
    setCancelError(undefined);
    setIsCancelConfirmOpen(true);
  }, []);

  const handleStartCryptoVerification = useCallback(async () => {
    const order = activeOrderRef.current;
    if (!order) return;

    const runId = verificationRunIdRef.current + 1;
    verificationRunIdRef.current = runId;

    setCancelError(undefined);
    setFailureMessage(undefined);
    setFailRequiresTxHash(false);
    setFailOpen(false);
    setIsTxVerificationSubmitting(false);
    setIsCancelConfirmOpen(false);
    setIsPaymentPopupOpen(false);
    setIsVerifyingPopupOpen(true);

    const startedAt = Date.now();

    while (verificationRunIdRef.current === runId) {
      try {
        const response = await checkQuantumCryptoPayment({
          orderId: order.orderId,
          paymentType: getCryptoPaymentLabel(order),
          amount: order.amount,
          addressPaidTo: order.receiverAddress,
        });
        if (verificationRunIdRef.current !== runId) return;
        const result = response.data;
        const nextStatus =
          result.status || (result.paymentReceived ? "COMPLETED" : "PENDING");

        upsertLatestSignal(
          buildCryptoOrderSignal(order, result, {
            status: nextStatus,
          })
        );

        if (isConfirmedQuantumPayment(result)) {
          finalizeOrder(
            buildCryptoOrderSignal(order, result, {
              status: result.status || "COMPLETED",
            })
          );
          return;
        }

        if (response.status >= 400) {
          openTxHashFallback(
            getMessageFromResult(
              result,
              "Automatic verification failed. Enter your transaction hash to continue."
            )
          );
          return;
        }
      } catch (error) {
        if (verificationRunIdRef.current !== runId) return;
        const message =
          error instanceof Error
            ? error.message
            : "Automatic verification failed. Enter your transaction hash to continue.";
        openTxHashFallback(message);
        return;
      }

      const elapsedMs = Date.now() - startedAt;
      if (elapsedMs >= AUTO_CHECK_DURATION_MS) {
        break;
      }

      await sleep(
        Math.min(AUTO_CHECK_INTERVAL_MS, AUTO_CHECK_DURATION_MS - elapsedMs)
      );
    }

    if (verificationRunIdRef.current !== runId) return;

    openTxHashFallback(
      "We couldn't automatically detect your payment within 2 minutes. Enter your transaction hash to continue."
    );
  }, [finalizeOrder, openTxHashFallback, upsertLatestSignal]);

  const handleSubmitTxHash = useCallback(
    async (txHash: string) => {
      const order = activeOrderRef.current;
      if (!order) {
        openGenericFailure(
          "No active order found for transaction verification."
        );
        return;
      }

      const runId = verificationRunIdRef.current + 1;
      verificationRunIdRef.current = runId;

      setFailureMessage(undefined);
      setIsTxVerificationSubmitting(true);

      try {
        const response = await checkQuantumCryptoPaymentByTx({
          orderId: order.orderId,
          txHash,
        });
        if (verificationRunIdRef.current !== runId) return;
        const result = response.data;
        const nextStatus =
          result.status || (result.paymentReceived ? "COMPLETED" : "PENDING");

        upsertLatestSignal(
          buildCryptoOrderSignal(order, result, {
            status: nextStatus,
          })
        );

        if (isConfirmedQuantumPayment(result)) {
          setFailOpen(false);
          finalizeOrder(
            buildCryptoOrderSignal(order, result, {
              status: result.status || "COMPLETED",
            })
          );
          return;
        }

        setFailureMessage(
          getMessageFromResult(
            result,
            "We couldn't verify this transaction hash yet. Please check it and try again."
          )
        );
      } catch (error) {
        if (verificationRunIdRef.current !== runId) return;
        setFailureMessage(
          error instanceof Error
            ? error.message
            : "Failed to verify the transaction hash. Please try again."
        );
      } finally {
        if (verificationRunIdRef.current === runId) {
          setIsTxVerificationSubmitting(false);
        }
      }
    },
    [finalizeOrder, openGenericFailure, upsertLatestSignal]
  );

  const handleCancelActiveOrder = useCallback(async () => {
    const order = activeOrderRef.current;
    if (!order?.orderId) {
      setIsCancelConfirmOpen(false);
      setIsPaymentPopupOpen(false);
      setIsVerifyingPopupOpen(false);
      return;
    }

    setCancelError(undefined);
    setIsCancellingOrder(true);

    try {
      const response = await cancelQuantumOrder({
        orderId: order.orderId,
      });
      const result = response.data;
      const message = getMessageFromResult(
        result,
        "Unable to cancel this order."
      );

      if (response.status === 200) {
        verificationRunIdRef.current += 1;
        upsertLatestSignal(
          buildCryptoOrderSignal(order, result, {
            status: result.status || "OrderCancelled",
          })
        );
        setIsCancelConfirmOpen(false);
        setIsPaymentPopupOpen(false);
        setIsVerifyingPopupOpen(false);
        setFailOpen(false);
        setFailRequiresTxHash(false);
        setFailureMessage(undefined);
        setIsTxVerificationSubmitting(false);
        setActiveOrder(null);
        setPendingOrderId(null);
        activeOrderRef.current = null;
        pendingOrderIdRef.current = null;
        return;
      }

      if (
        response.status === 400 &&
        message.toLowerCase().includes("completed orders cannot be cancelled")
      ) {
        finalizeOrder(
          buildCryptoOrderSignal(order, result, {
            status: "COMPLETED",
          })
        );
        return;
      }

      setCancelError(message);
    } catch (error) {
      setCancelError(
        error instanceof Error
          ? error.message
          : "Failed to cancel the order. Please try again."
      );
    } finally {
      setIsCancellingOrder(false);
    }
  }, [finalizeOrder, upsertLatestSignal]);

  // Indexx Pay: spends the signed-in user's USDXX balance and credits BTCY
  // directly via the backend's atomic convert endpoint. This never marks
  // BTCY as purchased client-side -- finalizeOrder only fires once the
  // conversion call has actually resolved.
  const handleIndexxPayBuy = useCallback(async () => {
    if (isIndexxPayBusy) return;

    const amount = Number(payAmount);

    if (usdxxBalance === null) {
      openGenericFailure(
        "We couldn't load your USDXX balance. Please try again."
      );
      return;
    }

    if (amount > usdxxBalance) {
      setErrors((prev) => ({
        ...prev,
        payAmount: `Insufficient USDXX balance (available: ${usdxxBalance.toFixed(2)})`,
      }));
      return;
    }

    setIsIndexxPayBusy(true);
    try {
      const result = await indexxPayClient.convertUsdxxToBtcy(amount);
      setUsdxxBalance(result.usdxxBalance);

      const orderId = `indexxpay-${Date.now()}`;
      analytics.trackOrderCreated({
        order_id: orderId,
        amount: result.usdxxDebited,
        currency: "USDXX",
      });

      setErrors({});
      finalizeOrder({
        orderId,
        status: "COMPLETED",
        amount: result.btcyCredited,
        currency: "BTCY",
        paymentType: "Indexx Pay",
        orderType: "Quantum",
        raw: result,
      });
    } catch (error) {
      console.error("convertUsdxxToBtcy failed", error);
      openGenericFailure(
        error instanceof Error
          ? error.message
          : "Failed to convert USDXX to BTCY. Please try again."
      );
    } finally {
      setIsIndexxPayBusy(false);
    }
  }, [
    finalizeOrder,
    indexxPayClient,
    isIndexxPayBusy,
    openGenericFailure,
    payAmount,
    usdxxBalance,
  ]);

  // Escape hatch out of the popup above: if the inline balance/convert calls
  // ever don't work for this site's session (see zodiacAuth.js's estate-token
  // bridge), the user can still finish on indexx_pay's own hosted page, the
  // same page bitcoin-yay-mobile now always uses for this exact reason.
  const handleOpenIndexxPayWebsite = useCallback(() => {
    const returnBase = `${window.location.origin}${window.location.pathname}`;
    const successUrl = `${returnBase}?indexxPayStatus=success`;
    const cancelUrl = `${returnBase}?indexxPayStatus=cancelled`;
    const target =
      `${EXTERNAL_URLS.indexx.pay}/dashboard/buy-btcy` +
      `?amount=${encodeURIComponent(payAmount)}` +
      `&successUrl=${encodeURIComponent(successUrl)}` +
      `&cancelUrl=${encodeURIComponent(cancelUrl)}`;
    window.location.href = target;
  }, [payAmount]);

  // MAIN BUY HANDLER: calls API first, then either redirect (paypal/usd) or open popup (crypto)
  const handleBuyNow = async () => {
    const validation = validateOrderData(
      payAmount,
      selectedPaymentOption,
      selectedNetwork
    );
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }
    if (!user?.email) {
      setIsLoginPopupOpen(true);
      setIsPaymentPopupOpen(false);
      analytics.trackPopupOpen("Login Popup (Required for Buy)");
      return;
    }

    verificationRunIdRef.current += 1;
    setFailOpen(false);
    setFailRequiresTxHash(false);
    setFailureMessage(undefined);
    setIsTxVerificationSubmitting(false);
    setIsVerifyingPopupOpen(false);
    setIsCancelConfirmOpen(false);
    setIsWireTransferPopupOpen(false);
    setCancelError(undefined);
    setIsCancellingOrder(false);
    setSuccessOpen(false);
    setLatestOrderSignal(null);

    analytics.trackBuyIntent({
      amount: Number(payAmount),
      currency: selectedPaymentOption,
      network: isCryptoPayment(selectedPaymentOption) ? selectedNetwork : undefined,
    });

    // Indexx Pay: the backend creates the Quantum order and its indexx Pay
    // checkout; the shopper pays there (card, PayPal, bank, Zelle, USDT...)
    // and comes back to ?status=success&orderId=…. BTCY is credited when
    // indexx Pay's signed "paid" message reaches the backend.
    if (selectedPaymentOption === "Indexx Pay") {
      if (isIndexxPayBusy) return;
      setIsIndexxPayBusy(true);
      try {
        const res = await createQuantumOrder({
          email: user.email,
          currencyIn: "IndexxPay",
          currencyOut: "BTCY",
          amount: Number(payAmount),
          outAmount: calculateBTCYAmount(Number(payAmount), btcyPrice),
        });
        const data = res.data as Record<string, unknown>;
        const checkoutUrl = typeof data?.url === "string" ? data.url : "";
        const orderId =
          typeof data?.orderId === "string" || typeof data?.orderId === "number"
            ? String(data.orderId)
            : "";
        if (!checkoutUrl) throw new Error("Missing indexx Pay checkout link.");
        if (orderId) {
          storeQuantumPaymentOrderData({ email: user.email, orderId });
          setPendingOrderId(orderId);
          pendingOrderIdRef.current = orderId;
        }
        analytics.trackOrderCreated({
          order_id: orderId,
          amount: Number(payAmount),
          currency: selectedPaymentOption,
        });
        window.location.href = checkoutUrl;
      } catch (error) {
        console.error("indexx Pay checkout failed:", error);
        const message = axios.isAxiosError(error)
          ? (error.response?.data as { data?: { message?: string } })?.data?.message
          : undefined;
        openGenericFailure(
          message || "We couldn't open the indexx Pay checkout. Please try again."
        );
        setIsIndexxPayBusy(false);
      }
      return;
    }

    try {
      const outAmount = calculateBTCYAmount(Number(payAmount), btcyPrice);

      // Build payload "based on the above data"
      const payload = {
        email: user.email,
        currencyIn: optionToCurrencyIn(selectedPaymentOption),
        currencyOut: "BTCY" as const,
        amount: Number(payAmount), // user-entered USD
        outAmount,
        ...(selectedPaymentOption === "PayPal" && {
          paymentMethod: "paypal" as const,
        }),
        ...(selectedPaymentOption === "Stripe" && {
          paymentMethod: "card" as const,
        }),
        ...(selectedPaymentOption === "Wire Transfer" && {
          paymentType: "wiretransfer" as const,
        }),
        ...(isCryptoPayment(selectedPaymentOption) && {
          paymentMethod: "crypto" as const,
        }),
        ...(isCryptoPayment(selectedPaymentOption) && {
          blockchain: selectedNetwork,
        }),
      };

      const res = await createQuantumOrder(payload);
      const data = res.data as Record<string, unknown>;

      // If USD or PayPal => redirect to external link
      if (
        selectedPaymentOption === "USD" ||
        selectedPaymentOption === "PayPal"
      ) {
        const approve =
          (data?.links as Array<{ rel: string; href: string }>)?.find(
            (l) => l?.rel === "approve"
          )?.href || "";
        if (!approve) throw new Error("Missing PayPal approval link.");

        // Persist for return page
        const stash = {
          email: user.email,
          // Persist only the platform order id. PayPal token/id values are not
          // interchangeable with the quantum order id used by our APIs.
          orderId:
            typeof data?.orderId === "string" ||
              typeof data?.orderId === "number"
              ? String(data.orderId)
              : "",
        };
        storeQuantumPaymentOrderData(stash);

        analytics.trackOrderCreated({
          order_id: stash.orderId,
          amount: Number(payAmount),
          currency: selectedPaymentOption,
        });

        if (stash.orderId) {
          setPendingOrderId(stash.orderId);
          pendingOrderIdRef.current = stash.orderId;
          const amountNumeric = toNumeric(
            data?.orderAmount ?? data?.amount ?? payload.amount
          );
          const currency =
            typeof data?.orderCurrency === "string" && data.orderCurrency
              ? (data.orderCurrency as string)
              : selectedPaymentOption === "USD"
                ? "USD"
                : undefined;
          const orderTypeValue =
            (typeof data?.orderType === "string" && data.orderType) ||
            "Quantum";
          const paymentTypeValue =
            (typeof data?.paymentType === "string" && data.paymentType) ||
            selectedPaymentOption;

          upsertLatestSignal({
            orderId: stash.orderId,
            status: "PENDING",
            amount: amountNumeric,
            currency,
            paymentType: paymentTypeValue,
            orderType: orderTypeValue,
            raw: data,
          });
        }

        window.location.href = approve;
        return;
      }

      if (selectedPaymentOption === "Stripe") {
        const checkoutUrl =
          typeof data?.url === "string" ? (data.url as string) : "";
        if (!checkoutUrl) {
          throw new Error("Missing Stripe checkout URL.");
        }

        const stripeOrderId =
          typeof data?.orderId === "string" || typeof data?.orderId === "number"
            ? String(data.orderId)
            : "";
        if (stripeOrderId) {
          storeQuantumPaymentOrderData({
            email: user.email,
            orderId: stripeOrderId,
          });
          setPendingOrderId(stripeOrderId);
          pendingOrderIdRef.current = stripeOrderId;
        }

        window.location.href = checkoutUrl;
        return;
      }

      if (selectedPaymentOption === "Wire Transfer") {
        const wireOrderIdValue = data?.orderId;
        const wireOrderId =
          typeof wireOrderIdValue === "string" ||
            typeof wireOrderIdValue === "number"
            ? String(wireOrderIdValue)
            : "";
        if (!wireOrderId) {
          throw new Error("Missing wire transfer order ID.");
        }

        const breakdown =
          typeof data?.breakdown === "object" && data.breakdown !== null
            ? (data.breakdown as Record<string, unknown>)
            : null;
        const breakdownCurrency =
          typeof breakdown?.inCurrenyName === "string" &&
            breakdown.inCurrenyName.trim()
            ? breakdown.inCurrenyName
            : "USD";
        const breakdownAmount = toNumeric(
          breakdown?.finalAmountAfterDiscount ??
          breakdown?.inAmount ??
          payload.amount
        );
        const paymentTypeValue =
          typeof data?.paymentType === "string" && data.paymentType.trim()
            ? data.paymentType
            : selectedPaymentOption;

        setActiveOrder(null);
        activeOrderRef.current = null;
        setPendingOrderId(wireOrderId);
        pendingOrderIdRef.current = wireOrderId;
        upsertLatestSignal({
          ...buildOrderSignal(data, wireOrderId, data),
          orderId: wireOrderId,
          status: (typeof data?.status === "string" && data.status) || "Quoted",
          amount: breakdownAmount,
          currency: breakdownCurrency,
          paymentType: paymentTypeValue,
          orderType:
            (typeof data?.orderType === "string" && data.orderType) ||
            "Quantum",
          raw: data,
        });
        setIsWireTransferPopupOpen(true);
        setErrors({});
        return;
      }

      // Else crypto: open popup with address + qr
      const order: CryptoOrderData = {
        orderId: data.orderId as string,
        paymentMethod: data.paymentMethod as "usdt" | "usdc",
        amount: data.amount as number,
        receiverAddress: data.receiverAddress as string,
        expiresAt: data.expiresAt as string,
        message: data.message as string,
        blockchain: data.blockchain as "Ethereum" | "Solana",
      };

      setPendingOrderId(order.orderId);
      pendingOrderIdRef.current = order.orderId;
      upsertLatestSignal({
        orderId: order.orderId,
        status: "PENDING",
        amount: order.amount,
        currency: selectedPaymentOption,
        paymentType: selectedPaymentOption,
        orderType: "Quantum",
        raw: order,
      });

      setActiveOrder(order);
      setIsPaymentPopupOpen(true);
      setErrors({});
    } catch (err: unknown) {
      console.error("Order create failed", err);
      openGenericFailure(
        err instanceof Error
          ? err.message
          : "Failed to create the order. Please try again."
      );
      setPendingOrderId(null);
      pendingOrderIdRef.current = null;
    }
  };

  const handleCloseSuccess = () => {
    setSuccessOpen(false);
    setLatestOrderSignal(null);
  };

  const renderPaymentOptionTile = (option: (typeof PAYMENT_OPTIONS)[number]) => {
    const name = option.name as PaymentOption;
    const isSelected = name === selectedPaymentOption;
    const isDisabled = "disabled" in option && option.disabled;
    return (
      <button
        type="button"
        key={name}
        disabled={isDisabled}
        aria-label={isDisabled ? `${name} - Coming Soon` : name}
        className={`relative transition-all duration-200 ${
          isDisabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"
        }`}
        onClick={() => !isDisabled && setSelectedPaymentOption(name)}
      >
        <div className="group flex flex-col items-center">
          <span className="mb-2">
            <Image
              src={option.icon}
              alt={name}
              className={option.optionIconClassName}
              {...(typeof option.icon === "string"
                ? { width: 40, height: 40 }
                : {})}
            />
          </span>
          <span
            className={`text-lg ${
              name === "Indexx Pay"
                ? "text-white"
                : `${!isDisabled ? "group-hover:text-primary" : ""} ${
                    isSelected ? "text-primary" : ""
                  }`
            }`}
          >
            {name}
          </span>
          {isDisabled && (
            <span className="mt-1 text-xs font-semibold uppercase tracking-wide text-primary">
              Coming Soon
            </span>
          )}
        </div>
      </button>
    );
  };

  return (
    <div className="mx-auto mt-40 max-w-[1800px] px-4 md:px-10 xl:px-20">
      <div className="flex flex-col-reverse lg:flex-row">
        <div className="mt-10 md:mt-20 w-full lg:w-[90%] flex flex-col justify-items-center">
          <h1 className="text-[40px] md:text-7xl  font-bold  lg:leading-28">
            Own BTCY — Before It <br />
            Gets Listed
          </h1>

          <p className="mt-10 text-2xl md:text-3xl max-w-3xl">
            {/* Time-sensitive line ("last week") — update or remove once the
                Bitcoin dip is no longer recent. */}
            <span className="block font-semibold text-primary">
              Bitcoin dipped last week. BTCY&apos;s early-stage price makes now a
              good moment to start.
            </span>
            <span className="mt-3 block">
              No mining required. Buy BTCY directly — a pre-listed digital asset
              connected with Indexx.ai.
            </span>
          </p>

          <div className="mt-10 flex flex-row items-start gap-16">
            <CustomButton2
              image={CartButtonImage}
              text="Buy BTCY"
              onClick={() => {
                document
                  .getElementById("buy-btcy")
                  ?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              imageStyling="w-24"
            />
            <CustomButton2
              image={OrderHistoryButtonImage}
              text="Order History"
              link="/order-history"
              imageStyling="w-24"
            />
          </div>
        </div>

        <div className="xl:mt-26 flex justify-center items-center relative">
          <Image
            src={ArtImage1}
            alt="Buy BTCY Icon"
            className="w-90 md:w-140 xl:w-140 2xl:w-200"
          />
          <Image
            src={ArtImage2}
            alt="Bitcoin Art 3"
            className="w-90 md:w-140 xl:w-140 2xl:w-200 absolute top-0 left-1/2 xl:left-auto xl:right-0 transform xl:transform-none -translate-x-1/2 xl:translate-x-0 "
          />
        </div>
      </div>

      <div
        id="buy-btcy"
        className="mt-40 border-0 md:border-1 border-bg2 rounded-2xl p-8 md:p-12 max-w-5xl mx-auto scroll-mt-32"
      >
        <h2 className="text-3xl md:text-4xl xl:text-8xl font-bold text-center mb-8">
          Buy BTCY
        </h2>

        {/* Exchange Rate */}
        <div className="mb-8">
          <p className="text-xl md:text-[40px] font-semibold text-center my-10">
            1 BTCY = ${btcyPrice.toFixed(4)}
          </p>
        </div>

        {/* Payment Options -- split into what you already hold (a currency
            balance) vs. what brings new money in (a payment method), instead
            of flattening both into one undifferentiated row. */}
        {INDEXX_PAY_ONLY ? null : (
        <div className="mb-8 space-y-6">
          <div>
            <p className="text-sm uppercase tracking-wide text-tertiary mb-3">
              Pay with a currency
            </p>
            <div className="grid grid-cols-3 gap-2 md:gap-2 justify-items-center">
              {CURRENCY_PAYMENT_OPTIONS.map((option) =>
                renderPaymentOptionTile(option)
              )}
            </div>
          </div>
          <div>
            <p className="text-sm uppercase tracking-wide text-tertiary mb-3">
              Pay with a payment method
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-2 justify-items-center">
              {METHOD_PAYMENT_OPTIONS.filter(
                (option) => INDEXX_PAY_ONLY || option.name !== "Indexx Pay"
              ).map((option) =>
                renderPaymentOptionTile(option)
              )}
            </div>
          </div>
        </div>
        )}

        {/* Network for crypto */}
        {isCryptoPayment(selectedPaymentOption) && (
          <div className="mb-8">
            <label className="block text-xl mb-2">Network</label>
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsNetworkDropdownOpen(!isNetworkDropdownOpen)}
                className="flex items-center gap-3 p-3 hover:bg-bg2 rounded-md cursor-pointer text-tertiary border border-bg3 w-full text-lg focus:border-primary hover:border-primary"
              >
                <span className="flex-1 text-left">{selectedNetwork}</span>
                <ChevronDown className="w-5 h-5" strokeWidth={2.5} />
              </button>

              {isNetworkDropdownOpen && (
                <div className="absolute left-0 top-full mt-1 w-full bg-bg2 rounded-md shadow-lg z-10 border border-bg">
                  <div className="py-1">
                    {["Ethereum", "Solana"].map((network) => (
                      <button
                        key={network}
                        type="button"
                        onClick={() => {
                          setSelectedNetwork(network as "Ethereum" | "Solana");
                          setIsNetworkDropdownOpen(false);
                        }}
                        className="w-full px-4 py-3 text-left text-tertiary hover:bg-primary hover:text-bg transition-colors text-lg cursor-pointer flex items-center gap-3"
                      >
                        <span className="flex-1">{network}</span>
                        {selectedNetwork === network && (
                          <Check
                            className="w-5 h-5 ml-auto"
                            strokeWidth={2.5}
                          />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Input Fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div>
            <label className="block text-xl mb-2">
              {INDEXX_PAY_ONLY ? "You pay (USD)" : `Pay with ${selectedPaymentOption}`}
            </label>
            <div className="relative">
              <input
                type="number"
                className="w-full px-4 py-3 border border-bg3 rounded-lg text-lg focus:outline-none focus:border-primary hover:border-primary [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                placeholder="0"
                id="quantum-pay-amount"
                value={payAmount}
                onChange={(e) => handlePayAmountChange(e.target.value)}
              />
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                <span>
                  <Image
                    src={selectedPaymentVisual.icon}
                    alt={selectedPaymentVisual.name}
                    className={selectedPaymentVisual.inputIconClassName}
                    {...(typeof selectedPaymentVisual.icon === "string"
                      ? { width: 40, height: 40 }
                      : {})}
                  />
                </span>
              </div>
            </div>
            {errors.payAmount && (
              <p className="text-red-500 text-sm mt-2">{errors.payAmount}</p>
            )}
          </div>

          <div>
            <label className="block text-xl mb-2">
              You Get <span className="text-tertiary">(after 3% deduction)</span>
            </label>
            <div className="relative">
              <input
                type="number"
                className="w-full px-4 py-3 border border-bg3 rounded-lg text-lg focus:outline-none focus:border-primary hover:border-primary [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                placeholder="0"
                value={getAmount}
                readOnly
              />
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                <span className="text-primary text-xl">
                  <Image src={BTCYIcon} alt="BTCY" className="w-10 h-10" />
                </span>
              </div>
            </div>
            <p className="text-xs md:text-sm text-gray-500 mt-2">
              BTCY shown is the final amount you&apos;ll receive after a{" "}
              3% transaction fee has been applied.
            </p>
          </div>
        </div>

        {/* Buy Now Button: with indexx Pay only, its button is the one action */}
        {INDEXX_PAY_ONLY ? (
          <div className="mt-14 mx-auto w-full max-w-[460px] flex flex-col gap-3">
            <button
              type="button"
              disabled={isIndexxPayBusy}
              aria-busy={isIndexxPayBusy}
              onClick={() => {
                if (isIndexxPayBusy) return;
                // No amount yet: send the shopper to the amount box instead
                // of showing a dimmed button that does nothing.
                if (isBuyDisabled) {
                  document.getElementById("quantum-pay-amount")?.focus();
                  if (!hasNumericPayAmount) return;
                }
                handleBuyNow();
              }}
              className="flex w-full min-h-[64px] items-center justify-center gap-3 rounded-[14px] px-6 text-white text-lg md:text-xl font-semibold tracking-[0.01em] bg-[linear-gradient(180deg,#3460c9_0%,#2c51b1_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_8px_20px_-8px_rgba(44,81,177,0.75)] transition hover:brightness-110 active:translate-y-px focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#8db6ff] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isIndexxPayBusy ? (
                <span
                  aria-hidden="true"
                  className="h-5 w-5 rounded-full border-[2.5px] border-white/35 border-t-white animate-spin"
                />
              ) : (
                <Image
                  src="/logos/pay.png"
                  alt=""
                  width={34}
                  height={30}
                  className="rounded-md bg-white p-[2px]"
                />
              )}
              <span>
                {isIndexxPayBusy ? (
                  "Opening indexx Pay…"
                ) : (
                  <>
                    Pay with <b className="font-extrabold">indexx Pay</b>
                  </>
                )}
              </span>
            </button>
            <p className="text-center text-sm text-tertiary">
              indexx Pay supports Card, Apple Pay, Google Pay, PayPal, bank (ACH), Zelle, wire or USDT
            </p>
          </div>
        ) : (
        <div
          className={`flex justify-center mt-20 ${isBuyDisabled ? "pointer-events-none opacity-60" : ""
            }`}
          aria-disabled={isBuyDisabled}
        >
          <CustomButton2
            image={CartButtonImage}
            text={
              selectedPaymentOption === "Indexx Pay" && isIndexxPayBusy
                ? "Opening indexx Pay…"
                : "With Quantum Power"
            }
            onClick={() => {
              if (isBuyDisabled) return;
              handleBuyNow();
            }}
            imageStyling="w-40"
          />
        </div>
        )}
      </div>

      {/* Benefits Section - Three Cards */}
      <div className="mx-auto mt-40 md:mt-60 px-4 md:px-8 lg:px-20 xl:px-40 relative max-w-[2000px]">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12 lg:gap-16">
          {/* No Mining Required */}
          <div className="flex flex-col items-center text-center">
            <Image
              src={CardImage1}
              alt="No Mining Required"
              className="w-full max-w-xs h-auto object-contain mb-6"
            />
            <h3 className="text-xl md:text-2xl lg:text-3xl font-semibold text-primary mb-4">
              No Mining Required
            </h3>
            <p className="text-base md:text-lg text-gray-300">
              Quantum system auto-generates BTCY — no manual mining needed.
            </p>
          </div>

          {/* Indexx.ai Asset Wallet */}
          <div className="flex flex-col items-center text-center">
            <Image
              src={CardImage2}
              alt="Indexx.ai Asset Wallet"
              className="w-full max-w-xs h-auto object-contain mb-6"
            />
            <h3 className="text-xl md:text-2xl lg:text-3xl font-semibold text-primary mb-4">
              Indexx.ai Asset Wallet
            </h3>
            <p className="text-base md:text-lg text-gray-300">
              BTCY Tokens go direct to indexx.ai Asset Wallet
            </p>
          </div>

          {/* Buy at Low Price */}
          <div className="flex flex-col items-center text-center">
            <Image
              src={CardImage3}
              alt="Buy at Low Price"
              className="w-full max-w-xs h-auto object-contain mb-6"
            />
            <h3 className="text-xl md:text-2xl lg:text-3xl font-semibold text-primary mb-4">
              Buy at Low Price
            </h3>
            <p className="text-base md:text-lg text-gray-300">
              BTCY is in early low-price phase — perfect time to enter.
            </p>
          </div>
        </div>
      </div>

      {/* Why Choose Quantum Mining Section */}
      <div className="mx-auto mt-40 md:mt-60 px-4 md:px-8 lg:px-20 xl:px-40 relative max-w-[2000px]">
        <div className="flex flex-col items-center justify-center">
          {/* Title */}
          <h2 className="text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-bold text-primary text-center mb-12 md:mb-16">
            Why Choose Buy BTCY?
          </h2>

          {/* Benefits List */}
          <div className="flex flex-col gap-8 md:gap-12 lg:gap-16 max-w-4xl">
            {/* Benefit 1 */}
            <div className="flex flex-col gap-4">
              <h3 className="text-xl md:text-2xl lg:text-3xl font-bold text-white">
                1. Skip Daily Mining – Get BTCY Instantly
              </h3>
              <p className="text-base md:text-lg lg:text-xl text-gray-300 leading-relaxed">
                Buy BTCY is for people who don&apos;t want to tap and mine
                every day. Instead of slowly collecting nuggets, you can buy
                BTCY tokens directly in the pre-sale and lock in your position
                immediately.
              </p>
            </div>

            {/* Benefit 2 */}
            <div className="flex flex-col gap-4">
              <h3 className="text-xl md:text-2xl lg:text-3xl font-bold text-white">
                2.Buy While the Price Is Low (Christmas Discount)
              </h3>
              <p className="text-base md:text-lg lg:text-xl text-gray-300 leading-relaxed">
                With the Christmas Discount, you get 10% off your BTCY token
                purchase for a limited time. You’re entering at an early stage,
                before launch and before potential future price movements once
                BTCY is live and tradable (if and when it gets listed).{" "}
              </p>
            </div>

            {/* Benefit 3 */}
            <div className="flex flex-col gap-4">
              <h3 className="text-xl md:text-2xl lg:text-3xl font-bold text-white">
                3. Aligned with Bitcoin – Pegged Ratio
              </h3>
              <p className="text-base md:text-lg lg:text-xl text-gray-300 leading-relaxed">
                BTCY is designed with a target peg of 1,000,000 BTCY = 1 BTC,
                connecting the ecosystem to Bitcoin&apos;s price. Buy BTCY
                lets you participate in that vision early—while understanding
                that the peg, listing, and future market price are not
                guaranteed and can change.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row items-center justify-center gap-20 mt-80">
        <Image
          src={ArtImage4}
          alt="Art Image 3"
          className="w-80 md:w-120 lg:w-120 xl:w-140 -ml-20"
        />
        <div className="w-full flex flex-col justify-center max-w-[800px] px-4">
          <h3 className="text-3xl md:text-5xl xl:text-7xl 2xl:text-8xl font-bold">
            Onboarding Flow Steps
          </h3>
          <ul className="list-disc mt-16 text-2xl md:text-3xl font-medium pl-4 md:pl-10 flex flex-col gap-16">
            <li>Register as Buyer (Individual or Institutional)</li>

            <li>Minimum Purchase: 10 USD</li>

            <li>KYC Requirements:</li>

            <li>Not Required for purchases up to $1,000 USD</li>

            <li>
              Required for purchases above $1,000 USD or for large/institutional
              investors
            </li>

            <li>Submit Buy Request (e.g., $10 – $50,000 USDT or more)</li>

            <li>Receive Invoice & Pay</li>

            <li>BTCY Tokens Delivered</li>
          </ul>
        </div>
      </div>
      <div className="mt-40 flex flex-col justify-center items-center">
        <Image src={ArtImage3} alt="Art 1" className="w-80 md:w-100" />
        <h2 className="mt-10 text-4xl md:text-6xl xl:text-8xl font-bold">
          Compliance
        </h2>

        <div className="mt-10 w-full max-w-6xl mx-auto overflow-x-auto">
          <table className="w-full border-collapse border-b border-tertiary rounded-lg text-tertiary">
            <thead>
              <tr className="border-b ">
                <th className="text-left p-4 md:p-6 text-sm md:text-lg xl:text-xl font-semibold"></th>
                <th className="text-left p-4 md:p-6 text-sm md:text-lg xl:text-xl font-semibold">
                  US Version
                </th>
                <th className="text-left p-4 md:p-6 text-sm md:text-lg xl:text-xl font-semibold">
                  Global Version
                </th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-tertiary">
                <td className="p-4 md:p-6 text-sm md:text-lg xl:text-xl">
                  KYC / AML
                </td>
                <td className="p-4 md:p-6 text-sm md:text-lg xl:text-xl ">
                  Strict (OFAC-compliant)
                </td>
                <td className="p-4 md:p-6 text-sm md:text-lg xl:text-xl">
                  Aligned to local laws
                </td>
              </tr>
              <tr className="border-b">
                <td className="p-4 md:p-6 text-sm md:text-lg xl:text-xl ">
                  Institutional Onboarding
                </td>
                <td className="p-4 md:p-6 text-sm md:text-lg xl:text-xl ">
                  Required
                </td>
                <td className="p-4 md:p-6 text-sm md:text-lg xl:text-xl">
                  Aligned to local laws
                </td>
              </tr>
              <tr>
                <td className="p-4 md:p-6 text-sm md:text-lg xl:text-xl">
                  Licensing
                </td>
                <td className="p-4 md:p-6 text-sm md:text-lg xl:text-xl">
                  Registered MSB required
                </td>
                <td className="p-4 md:p-6 text-sm md:text-lg xl:text-xl">
                  May need local licenses
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-40">
        <h2 className="text-4xl md:text-6xl xl:text-8xl font-bold text-center">
          Register and Purchase BTCY
        </h2>
        <div className="flex flex-col lg:flex-row justify-center mt-20 gap-30 p-4 md:p-10 xl:p-20">
          <div className="w-full lg:w-1/2">
            <div className="flex items-center gap-4">
              <Image src={FlagIcon} alt="Flag" className="w-10" />
              <h4 className="text-3xl md:text-4xl font-bold">For US Users</h4>
            </div>
            <ul className="list-disc text-2xl md:text-3xl mt-10 text-tertiary pl-6">
              <li>USDT / USDC</li>
              <li>Paypal</li>
              <li>USD credit/debit card</li>
              <li>USD bank wire</li>
            </ul>
          </div>
          <div className="w-full lg:w-1/2">
            <div className="flex items-center gap-4">
              <Image src={GlobeIcon} alt="Globe" className="w-10" />
              <h4 className="text-3xl md:text-4xl font-bold">
                For Global Users
              </h4>
            </div>
            <ul className="list-disc text-2xl md:text-3xl mt-10 text-tertiary pl-6">
              <li>USDT / USDC</li>
              <li>Paypal</li>
              <li>
                Local currencies: EUR, GBP, JPY, AED, INR <ComingSoonBadge />
              </li>
              <li>Bank wires (SWIFT/SEPA)</li>
              <li>
                Local methods: Alipay, UPI, M-Pesa <ComingSoonBadge />
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* FAQs section */}
      <div className="my-80 flex flex-col items-center justify-center px-4 max-w-[1000px] mx-auto">
        <div className="w-full flex justify-between md:justify-center">
          <h2 className="text-5xl md:text-5xl lg:text-8xl font-bold mt-10">
            FAQs
          </h2>
          <Image src={ArtImage5} alt="Art Image 5" className="w-54" />
        </div>
        <h3 className="text-xl md:text-2xl lg:text-3xl font-semibold text-primary text-center mb-12 md:mb-16">
          Buy BTCY & Christmas Discount
        </h3>

        {/* FAQ Accordions */}
        <div className="w-full mt-16">
          <Accordion type="single" collapsible className="w-full space-y-4">
            <AccordionItem
              value="item-1"
              className="border border-bg3 rounded-lg px-6 bg-transparent"
            >
              <AccordionTrigger className="text-left text-xl md:text-2xl font-bold text-tertiary hover:no-underline flex items-center justify-between">
                What is Buy BTCY?
              </AccordionTrigger>
              <AccordionContent className="text-base md:text-lg text-tertiary my-4">
                Buy BTCY is our pre-sale route for BTCY. Instead of mining
                nuggets inside the app and converting later, you buy BTCY tokens
                directly before launch. It’s designed for users who want to
                secure tokens upfront rather than tap and mine daily.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem
              value="item-2"
              className="border border-bg3 rounded-lg px-6 bg-transparent"
            >
              <AccordionTrigger className="text-left text-xl md:text-2xl font-bold text-tertiary hover:no-underline flex items-center justify-between">
                How is Buy BTCY different from Power Mining?
              </AccordionTrigger>
              <AccordionContent className="text-base md:text-lg text-tertiary my-4">
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong>Power Mining:</strong> You mine nuggets in the app
                    faster and with longer sessions, then later convert those
                    nuggets into BTCY via Alchemy when the feature is live.
                  </li>
                  <li>
                    <strong>Buy BTCY:</strong> You skip nuggets entirely
                    and purchase BTCY tokens directly as a pre-sale. It’s about
                    getting tokens now rather than grinding daily mining
                    sessions.
                  </li>
                </ul>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem
              value="item-3"
              className="border border-bg3 rounded-lg px-6 bg-transparent"
            >
              <AccordionTrigger className="text-left text-xl md:text-2xl font-bold text-tertiary hover:no-underline flex items-center justify-between">
                What exactly am I buying with Buy BTCY?
              </AccordionTrigger>
              <AccordionContent className="text-base md:text-lg text-tertiary my-4">
                You are purchasing an allocation of BTCY tokens in advance,
                under our pre-sale terms. These tokens are not yet listed or
                tradable on public exchanges. They will be delivered/activated
                according to the project’s launch and token release schedule,
                subject to the platform’s terms and any applicable regulations.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem
              value="item-4"
              className="border border-bg3 rounded-lg px-6 bg-transparent"
            >
              <AccordionTrigger className="text-left text-xl md:text-2xl font-bold text-tertiary hover:no-underline flex items-center justify-between">
                What does the 1,000,000 BTCY = 1 BTC ratio mean?
              </AccordionTrigger>
              <AccordionContent className="text-base md:text-lg text-tertiary my-4">
                This ratio is a target peg used inside the Bitcoin Yay ecosystem
                to conceptually link BTCY to Bitcoin (1,000,000 BTCY
                representing the value of 1 BTC in the design). It is not a
                guaranteed exchange rate and does not mean you can always swap
                1,000,000 BTCY for 1 BTC. Actual market prices, if and when BTCY
                lists, will depend on supply, demand, and market conditions.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem
              value="item-5"
              className="border border-bg3 rounded-lg px-6 bg-transparent"
            >
              <AccordionTrigger className="text-left text-xl md:text-2xl font-bold text-tertiary hover:no-underline flex items-center justify-between">
                Is BTCY listed on any exchange right now?
              </AccordionTrigger>
              <AccordionContent className="text-base md:text-lg text-tertiary my-4">
                No. BTCY is not currently listed on any exchange. Buy BTCY
                is a pre-launch token purchase. Future listings, if they happen,
                will be announced separately and are not guaranteed.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem
              value="item-6"
              className="border border-bg3 rounded-lg px-6 bg-transparent"
            >
              <AccordionTrigger className="text-left text-xl md:text-2xl font-bold text-tertiary hover:no-underline flex items-center justify-between">
                Does Buy BTCY guarantee that BTCY will go up in value?
              </AccordionTrigger>
              <AccordionContent className="text-base md:text-lg text-tertiary my-4">
                No. There is no guarantee that BTCY will increase in value, be
                listed on exchanges, or be tradeable in your region. Crypto
                tokens are highly volatile, and you should assume you can lose
                some or all of the funds you commit.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem
              value="item-7"
              className="border border-bg3 rounded-lg px-6 bg-transparent"
            >
              <AccordionTrigger className="text-left text-xl md:text-2xl font-bold text-tertiary hover:no-underline flex items-center justify-between">
                Who is Buy BTCY best suited for?
              </AccordionTrigger>
              <AccordionContent className="text-base md:text-lg text-tertiary my-4">
                Buy BTCY is aimed at users who:
                <ul className="list-disc pl-5 space-y-1 mt-2">
                  <li>Don&apos;t want to tap and mine every day</li>
                  <li>
                    Prefer buying tokens directly instead of grinding nuggets
                  </li>
                  <li>
                    Want to take advantage of early pricing and limited-time
                    discounts (like the 12:12 10% off sale) while understanding
                    the high risk and speculative nature of pre-launch tokens.
                  </li>
                </ul>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem
              value="item-8"
              className="border border-bg3 rounded-lg px-6 bg-transparent"
            >
              <AccordionTrigger className="text-left text-xl md:text-2xl font-bold text-tertiary hover:no-underline flex items-center justify-between">
                Can I still mine for free or use Power Mining if I choose
                Buy BTCY?
              </AccordionTrigger>
              <AccordionContent className="text-base md:text-lg text-tertiary my-4">
                Yes. Buy BTCY is optional. You can still:
                <ul className="list-disc pl-5 space-y-1 mt-2">
                  <li>Mine for free inside the app</li>
                  <li>Upgrade to Power Mining for faster nugget earning</li>
                  <li>
                    Or combine all three: free mining, Power Mining, and Buy
                    BTCY depending on your strategy and risk appetite.
                  </li>
                </ul>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem
              value="item-9"
              className="border border-bg3 last:border-b-1 rounded-lg px-6 bg-transparent"
            >
              <AccordionTrigger className="text-left text-xl md:text-2xl font-bold text-tertiary hover:no-underline flex items-center justify-between">
                Where do my purchased BTCY tokens and withdrawn nuggets go?
              </AccordionTrigger>
              <AccordionContent className="text-base md:text-lg text-tertiary my-4">
                Your BTCY app account is directly linked to your Indexx.ai asset
                wallet. When you use Buy BTCY or withdraw
                mined nuggets via Alchemy, the resulting BTCY tokens are sent to
                your Indexx.ai asset wallet automatically. You can log into
                Indexx.ai using your Bitcoin Yay (BTCY) account, view your BTCY
                balance there, and use any supported features on the exchange
                once BTCY is live and available.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </div>

      <PaymentPopup
        isOpen={isPaymentPopupOpen}
        onClose={handleOpenCancelConfirmation}
        onPaymentConfirmed={handleStartCryptoVerification}
        onCancel={handleOpenCancelConfirmation}
        cryptoType={selectedPaymentOption}
        order={activeOrder}
      />

      <WireTransferPopup
        isOpen={isWireTransferPopupOpen}
        onClose={() => setIsWireTransferPopupOpen(false)}
        payAmount={payAmount}
        wireOrderId={pendingOrderId}
      />

      <IndexxPayPopup
        isOpen={isIndexxPayPopupOpen}
        onClose={() => setIsIndexxPayPopupOpen(false)}
        payAmount={payAmount}
        btcyAmount={getAmount}
        usdxxBalance={usdxxBalance}
        isLoadingBalance={isLoadingUsdxxBalance}
        balanceError={usdxxBalanceError}
        isConfirming={isIndexxPayBusy}
        onConfirm={handleIndexxPayBuy}
        onOpenIndexxPayWebsite={handleOpenIndexxPayWebsite}
      />

      <CancelConfirmationPopup
        isOpen={isCancelConfirmOpen}
        onClose={() => {
          if (isCancellingOrder) return;
          setCancelError(undefined);
          setIsCancelConfirmOpen(false);
        }}
        onStay={() => {
          if (isCancellingOrder) return;
          setCancelError(undefined);
          setIsCancelConfirmOpen(false);
        }}
        onCancel={handleCancelActiveOrder}
        isCancelling={isCancellingOrder}
        errorMessage={cancelError}
      />

      <VerifyingPaymentPopup
        isOpen={isVerifyingPopupOpen}
        onClose={() => {
          if (isCancellingOrder) return;
          setIsCancelConfirmOpen(false);
          setIsVerifyingPopupOpen(false);
        }}
      />

      <LoginPopup
        isOpen={isLoginPopupOpen}
        onRegisterClick={() => setIsLoginPopupOpen(false)}
        onClose={() => setIsLoginPopupOpen(false)}
        onLoginSuccess={() => setIsLoginPopupOpen(false)}
      />

      <SuccessPopup
        isOpen={successOpen}
        onClose={handleCloseSuccess}
        walletUrl={walletUrl}
        orderSummary={latestOrderSignal || undefined}
      />
      <UnsuccessPopup
        isOpen={failOpen}
        onClose={() => {
          setFailOpen(false);
          setFailureMessage(undefined);
          setFailRequiresTxHash(false);
          setIsTxVerificationSubmitting(false);
        }}
        onSubmitTxHash={failRequiresTxHash ? handleSubmitTxHash : undefined}
        isSubmitting={isTxVerificationSubmitting}
        errorMessage={failureMessage}
        orderId={activeOrder?.orderId || pendingOrderId || undefined}
      />
    </div>
  );
};

export default QuantumMiningPage;
