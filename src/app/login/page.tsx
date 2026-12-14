import type { Metadata } from "next";
import AuthEntryPage from "@/components/AuthEntryPage";

export const metadata: Metadata = {
  title: "Log in | Bitcoin Yay",
  robots: { index: false },
};

export default function Page() {
  return <AuthEntryPage mode="login" />;
}
