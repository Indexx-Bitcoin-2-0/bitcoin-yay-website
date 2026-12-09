"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import EmmmTiger from "@/assets/images/campaign/emmm-cyber-week-tiger.png";

export default function EmmmCyberWeekBanner() {
  const teaserStartsAt = Date.parse("2026-11-27T00:00:00+05:30");
  const teaserEndsAt = Date.parse("2026-11-29T23:59:59+05:30");
  const liveStartsAt = Date.parse("2026-11-30T00:00:00+05:30");
  const endsAt = Date.parse("2026-12-06T23:59:59+05:30");
  // Approved live $25 campaign, 30 Nov through 6 Dec PKT.
  const liveApproved = true;
  const now = Date.now();
  const teaserActive = now >= teaserStartsAt && now <= teaserEndsAt;
  const liveActive = liveApproved && now >= liveStartsAt && now <= endsAt;
  const [visible, setVisible] = useState(() => teaserActive || liveActive);
  useEffect(() => {
    const expiry = teaserActive ? teaserEndsAt : endsAt;
    const timer = window.setTimeout(() => setVisible(false), Math.max(0, expiry - Date.now() + 1000));
    return () => window.clearTimeout(timer);
  }, [endsAt]);
  if (!visible) return null;
  return (
    <aside aria-label="EMMM Cyber Week" className="relative flex min-h-11 flex-wrap items-center justify-center gap-3 bg-[#241b0d] px-10 py-2 text-center text-sm text-white">
      <Image src={EmmmTiger} alt="" aria-hidden="true" className="h-8 w-8 shrink-0 object-contain" />
      <span className="font-semibold">{liveActive ? "Cyber Week on EMMM · Live now · ends 6 Dec · $25 bonus credit for every new sign-up · deposit $10 to keep wins · New users · Terms apply" : "Cyber Week on EMMM · Big drop on Monday 30 Nov · FREE PLAY · Predict free now · 30 NOV something big drops"}</span>
      <Link href={liveActive ? "https://emmm.io/signup?utm_source=indexx&utm_medium=banner&utm_campaign=cyber-monday" : "https://emmm.io/free-play?utm_source=indexx&utm_medium=banner&utm_campaign=cyber-monday"} target="_blank" rel="noreferrer" className="whitespace-nowrap font-extrabold text-[#ffb52d] underline underline-offset-2">{liveActive ? "Claim $25 credit" : "Try Free Play"}</Link>
      <button type="button" aria-label="Close EMMM Cyber Week banner" onClick={() => setVisible(false)} className="absolute right-3 rounded px-2 py-1 text-lg leading-none text-white/80 hover:text-white">×</button>
    </aside>
  );
}
