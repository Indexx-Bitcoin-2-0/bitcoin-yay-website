"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { X } from "lucide-react";
import Tiger from "@/assets/images/emmm-predict-2027/tiger.webp";
import Wordmark from "@/assets/images/emmm-predict-2027/emmm-wordmark.webp";

// EMMM New Year offer "Predict 2027" (code NY27), 29 Dec to 2 Jan 11:59 pm US
// Eastern. Shown once a day, and only while emmm.io says the code is live for
// this visitor (dates, first 30 depositors, country). Any error keeps it hidden,
// so it never promises a code that does not work.
// Preview: bitcoinyay.com/?emmmPromo=predict-2027 (this browser only).
const STARTS_AT = Date.parse("2026-12-29T00:00:00-05:00");
const ENDS_AT = Date.parse("2027-01-02T23:59:59-05:00");
const STATUS_URL = "https://api.emmm.io/api/campaigns/current";
const HREF =
  "https://emmm.io/?code=NY27&utm_source=btcy_app&utm_medium=popup&utm_campaign=predict2027";
const SEEN_KEY = "emmmPredict2027SeenOn";

const today = () => new Date().toISOString().slice(0, 10);

const seenToday = () => {
  try { return localStorage.getItem(SEEN_KEY) === today(); } catch { return false; }
};

const shouldShow = async () => {
  if (new URLSearchParams(window.location.search).get("emmmPromo") === "predict-2027") return true;
  const now = Date.now();
  if (now < STARTS_AT || now > ENDS_AT || seenToday()) return false;
  try {
    const response = await fetch(STATUS_URL, { credentials: "omit" });
    const status = response.ok ? await response.json() : null;
    return status?.campaign === "predict2027" && status.showOffer === true;
  } catch {
    return false;
  }
};

const EmmmNewYearPopup = () => {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let alive = true;
    shouldShow().then(show => { if (alive && show) setOpen(true); });
    return () => { alive = false; };
  }, []);

  const close = () => {
    try { localStorage.setItem(SEEN_KEY, today()); } catch { /* storage blocked: shows again next visit */ }
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex overflow-y-auto bg-black/70 p-4" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="emmm-new-year-title"
        className="relative m-auto w-full max-w-[380px] rounded-3xl p-6 text-center text-white shadow-2xl"
        style={{ background: "radial-gradient(circle at 50% 32%, rgba(249,125,22,.32), transparent 46%), #0d1421" }}
        onClick={event => event.stopPropagation()}
      >
        <button
          ref={closeRef}
          type="button"
          aria-label="Close"
          onClick={close}
          className="absolute right-4 top-4 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
        <Image src={Wordmark} alt="emmm" className="mx-auto h-7 w-auto" />
        <Image src={Tiger} alt="" className="mx-auto my-4 h-[min(210px,28vh)] w-auto" />
        <p className="text-xs font-bold uppercase tracking-widest text-[#ff9a45]">New Year gift for BTCY users</p>
        <h2 id="emmm-new-year-title" className="mt-2 text-3xl font-extrabold leading-tight">Get $25 to predict 2027</h2>
        <p className="mt-3 text-base text-white/85">
          Sign up on EMMM with code <b className="text-[#ff9a45]">NY27</b>
        </p>
        <a
          href={HREF}
          target="_blank"
          rel="noopener noreferrer"
          onClick={close}
          className="mt-5 block rounded-xl bg-[#f97d16] py-3.5 text-lg font-bold text-[#171717] hover:bg-[#ff9346]"
        >
          Claim my $25
        </a>
        <p className="mt-4 text-xs leading-relaxed text-white/70">
          $25 bonus credit for new users · Deposit $10+ within 7 days to keep it · First 30 depositors ·{" "}
          <a href="https://emmm.io/predict-2027" target="_blank" rel="noopener noreferrer" className="underline">Terms apply</a> · 18+
        </p>
      </div>
    </div>
  );
};

export default EmmmNewYearPopup;
