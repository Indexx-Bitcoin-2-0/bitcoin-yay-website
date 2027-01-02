import { NextResponse } from "next/server";
import { forwardSignIn, signInMissing } from "@/lib/sign-in-header";
import axios, { AxiosError } from "axios";
import { buildApiUrl } from "@/lib/api-config";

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
    const response = await axios.post(
      `${SUBSCRIPTIONS_BASE_URL}/coupons/validate`,
      payload,
      {
        timeout: 180000,
        headers: forwardSignIn(request),
      }
    );

    return NextResponse.json(response.data, { status: response.status });
  } catch (err) {
    const error = err as AxiosError;
    console.error("Coupon validation proxy error:", error.message);

    if (error.response?.data) {
      return NextResponse.json(error.response.data, {
        status: error.response.status || 500,
      });
    }

    return NextResponse.json(
      { error: "Unable to forward coupon validation request" },
      { status: 500 }
    );
  }
}
