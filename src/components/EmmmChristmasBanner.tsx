"use client";

import Image from "next/image";
import BannerPhone from "@/assets/images/campaign/12-days-banner-mobile-1080x540.webp";

// "12 Days of EMMM" (EMMM Christmas offer), a home slider slide. Artwork from
// the EMMM team, 1080x540 (closest to the slide's shape). Shown until the offer ends, 26 Dec
// 11:59 pm US Eastern (the EMMM backend's date).
export const EMMM_CHRISTMAS_ENDS_AT = Date.parse("2026-12-26T23:59:59-05:00");

export const isEmmmChristmasOn = (now = Date.now()) => now <= EMMM_CHRISTMAS_ENDS_AT;

const HREF = "https://emmm.io/christmas?utm_source=bitcoinyay&utm_medium=banner&utm_campaign=christmas";
const ALT =
  "12 Days of EMMM: new here? Get $25 bonus credit to predict. Deposit $10+ by 26 Dec (card or USDT) to keep it. New users only, terms apply, 18+.";

// The home slides are much taller than the 2:1 artwork, so the banner sits
// whole in the middle over a blurred copy of itself (nothing is cropped).
const EmmmChristmasBanner = () => (
  <a
    href={HREF}
    target="_blank"
    rel="noopener noreferrer"
    className="group relative flex h-full min-h-[260px] w-full items-center justify-center overflow-hidden rounded-2xl bg-[#1b1d38]"
  >
    <Image
      src={BannerPhone}
      alt=""
      aria-hidden="true"
      fill
      sizes="40vw"
      className="scale-125 object-cover opacity-60 blur-2xl"
    />
    <Image
      src={BannerPhone}
      alt={ALT}
      sizes="(min-width: 1024px) 1100px, 100vw"
      className="relative z-10 h-auto w-full shadow-2xl transition-transform duration-300 group-hover:scale-[1.02]"
      priority
    />
  </a>
);

export default EmmmChristmasBanner;
