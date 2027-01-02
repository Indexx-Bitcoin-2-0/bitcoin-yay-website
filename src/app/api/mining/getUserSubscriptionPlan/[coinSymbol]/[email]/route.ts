import { NextResponse } from "next/server";
import { forwardSignIn, signInMissing } from "@/lib/sign-in-header";
import axios, { AxiosError } from "axios";
import { buildApiUrl } from "@/lib/api-config";

const MINING_BASE_URL = buildApiUrl("/api/v1/mining");
const COIN_SYMBOL = /^[A-Za-z0-9]{1,15}$/;
const EMAIL = /^[^\s\/\\?#%@]+@[^\s\/\\?#%@]+\.[^\s\/\\?#%@]+$/;

export async function GET(
    request: Request,
    { params }: { params: { coinSymbol: string; email: string } }
) {
    if (!MINING_BASE_URL) {
        return NextResponse.json(
            { error: "Missing NEXT_PUBLIC_API_URL configuration" },
            { status: 500 }
        );
    }

    const notSignedIn = signInMissing(request);
    if (notSignedIn) return notSignedIn;

    const { coinSymbol, email } = params;
    if (!coinSymbol || !email) {
        return NextResponse.json(
            { error: "coinSymbol and email are required" },
            { status: 400 }
        );
    }

    // Both parts go into the address of a call to our API. Only a plain coin name
    // and a plain email are passed on, so this route can't be pointed at another API.
    if (!COIN_SYMBOL.test(coinSymbol) || !EMAIL.test(email)) {
        return NextResponse.json(
            { error: "coinSymbol or email is not valid" },
            { status: 400 }
        );
    }

    try {
        const encodedEmail = encodeURIComponent(email);
        const forwardUrl = `${MINING_BASE_URL}/getUserSubscriptionPlan/${encodeURIComponent(coinSymbol)}/${encodedEmail}`;
        console.log("Forwarding mining subscription plan request to:", forwardUrl);
        // Pass the visitor's sign-in on, as the other routes here do.
        const response = await axios.get(forwardUrl, { timeout: 180000, headers: forwardSignIn(request) });

        return NextResponse.json(response.data, { status: response.status });
    } catch (err) {
        const error = err as AxiosError;
        console.error("Mining subscription plan proxy error:", error.message);

        if (error.response?.data) {
            return NextResponse.json(error.response.data, {
                status: error.response.status || 500,
            });
        }

        return NextResponse.json(
            { error: "Unable to forward mining subscription plan request" },
            { status: 500 }
        );
    }
}
