import { NextResponse } from "next/server";
import { forwardSignIn, signInMissing } from "@/lib/sign-in-header";
import axios, { AxiosError } from "axios";
import { buildApiUrl } from "@/lib/api-config";

const SUBSCRIPTIONS_BASE_URL = buildApiUrl("/api/v1/bitcoinyay/subscriptions");

export async function GET(request: Request) {
  if (!SUBSCRIPTIONS_BASE_URL) {
    return NextResponse.json(
      { error: "Missing NEXT_PUBLIC_API_URL configuration" },
      { status: 500 }
    );
  }

  const notSignedIn = signInMissing(request);
  if (notSignedIn) return notSignedIn;

  try {
    const url = new URL(request.url);
    console.log("Forwarding subscription history request to:", `${SUBSCRIPTIONS_BASE_URL}/history${url.search}`);
    const response = await axios.get(
      `${SUBSCRIPTIONS_BASE_URL}/history${url.search}`,
      {
        timeout: 180000,
        headers: forwardSignIn(request),
      }
    );

    return NextResponse.json(response.data, { status: response.status });
  } catch (err) {
    const error = err as AxiosError;
    console.error("Subscription history proxy error:", error.message);

    if (error.response?.data) {
      return NextResponse.json(error.response.data, {
        status: error.response.status || 500,
      });
    }

    return NextResponse.json(
      { error: "Unable to forward subscription history request" },
      { status: 500 }
    );
  }
}
