import { NextResponse } from "next/server";
import { forwardSignIn, signInMissing } from "@/lib/sign-in-header";
import axios, { AxiosError } from "axios";
import { buildIndexxPayApiUrl } from "@/lib/api-config";

// Power Mining through indexx Pay: the backend starts the subscription and returns its checkout.
// Started on the indexx Pay server (live: api.pay.indexx.ai), see lib/api-config.
const START_URL = buildIndexxPayApiUrl("/api/v1/bitcoinyay/subscriptions/indexx-pay");

export async function POST(request: Request) {
  if (!START_URL) {
    return NextResponse.json({ success: false, error: "Missing NEXT_PUBLIC_API_URL configuration" }, { status: 500 });
  }
  const notSignedIn = signInMissing(request);
  if (notSignedIn) return notSignedIn;
  try {
    const body = await request.json();
    const response = await axios.post(
      START_URL,
      { email: body?.email, planKey: body?.planKey, successUrl: body?.successUrl, cancelUrl: body?.cancelUrl },
      { timeout: 60000, headers: forwardSignIn(request) }
    );
    return NextResponse.json(response.data, { status: response.status });
  } catch (err) {
    const error = err as AxiosError;
    if (error.response?.data) {
      return NextResponse.json(error.response.data, { status: error.response.status || 500 });
    }
    return NextResponse.json({ success: false, error: "Unable to start the indexx Pay checkout" }, { status: 500 });
  }
}
