import type { Metadata } from "next";
import AuthEntryPage from "@/components/AuthEntryPage";

export const metadata: Metadata = {
  title: "Sign up | Bitcoin Yay",
  robots: { index: false },
};

export default function Page() {
  return <AuthEntryPage mode="register" />;
}
