import { NextResponse } from "next/server";
import { forwardSignIn } from "@/lib/sign-in-header";
import axios, { AxiosError } from "axios";
import { API_BASE_URL } from "@/lib/api-config";

interface DeleteAccountResponse {
  message?: string;
  error?: string;
}

export async function POST(request: Request) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json(
        { error: "Email is required" },
        { status: 400 }
      );
    }

    const response = await axios.post<DeleteAccountResponse>(
      `${API_BASE_URL}/api/v1/inex/user/deleteaccount`,
      { email },
      { headers: forwardSignIn(request) }
    );

    return NextResponse.json(
      { message: response.data.message },
      { status: 200 }
    );

  } catch (err) {
    const error = err as AxiosError<DeleteAccountResponse>;
    console.error("Error in data deletion:", error.response?.data);

    // Handle axios errors
    if (error.response?.data) {
      return NextResponse.json(
        error.response.data,
        { status: error.response.status || 500 }
      );
    }

    // Handle other errors
    return NextResponse.json(
      { error: "An unexpected error occurred" },
      { status: 500 }
    );
  }
}
