import { NextResponse } from "next/server";
import { forwardSignIn, signInMissing } from "@/lib/sign-in-header";
import axios, { AxiosError } from "axios";
import { buildApiUrl, IS_TEST_API, POWER_MINING_STRIPE_ENABLED } from "@/lib/api-config";

const SUBSCRIPTIONS_BASE_URL = buildApiUrl("/api/v1/bitcoinyay/subscriptions");

export async function POST(request: Request) {
  if (!SUBSCRIPTIONS_BASE_URL) {
    return NextResponse.json(
      { error: "Missing NEXT_PUBLIC_API_URL configuration" },
      { status: 500 }
    );
  }

  const notSignedIn = signInMissing(request);
  if (notSignedIn) return notSignedIn;

  try {
    const payload = await request.json();

    const isStripe = payload?.provider?.toLowerCase() === "stripe";
    if (isStripe && !POWER_MINING_STRIPE_ENABLED) {
      return NextResponse.json(
        { error: "Stripe is currently unavailable for Power Mining subscriptions." },
        { status: 400 }
      );
    }

    // The test site always uses Stripe test mode (/purchase-test). On the live
    // site Stripe must charge for real (/purchase); PayPal keeps /purchase-test
    // as before (the server's own PayPal mode decides sandbox or live).
    const endpoint = isStripe && !IS_TEST_API ? "purchase" : "purchase-test";
    const response = await axios.post(
      `${SUBSCRIPTIONS_BASE_URL}/${endpoint}`,
      payload,
      {
        timeout: 180000,
        headers: forwardSignIn(request),
      }
    );

    console.log("Subscription purchase proxy response:", response.data);

    return NextResponse.json(response.data, { status: response.status });
  } catch (err) {
    console.log("Subscription purchase proxy error:", err);
    const error = err as AxiosError;
    console.error("Subscription purchase proxy error:", error.message);

    if (error.response?.data) {
      return NextResponse.json(error.response.data, {
        status: error.response.status || 500,
      });
    }

    return NextResponse.json(
      { error: "Unable to forward subscription purchase request" },
      { status: 500 }
    );
  }
}
