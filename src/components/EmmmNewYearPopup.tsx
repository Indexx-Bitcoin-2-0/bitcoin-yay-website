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
        className="relative m-auto w-full max-w-[420px] overflow-hidden rounded-2xl p-6 text-center text-white shadow-2xl md:max-w-[960px] md:p-12"
        style={{ background: "radial-gradient(circle at 25% 45%, rgba(255,135,40,.30), transparent 48%), #2a2a2a" }}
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
        <div className="flex flex-col items-center md:flex-row md:gap-12">
          <Image src={Tiger} alt="" className="order-2 my-3 h-[min(200px,24vh)] w-auto md:order-1 md:my-0 md:h-[min(440px,62vh)]" />
          <div className="contents md:order-2 md:flex md:flex-1 md:flex-col md:items-start md:text-left">
            <Image src={Wordmark} alt="emmm" className="order-1 h-7 w-auto md:h-10" />
            <p className="order-3 text-xs font-bold uppercase tracking-widest text-primary md:mt-6 md:text-base">
              New Year gift for BTCY users
            </p>
            <h2
              id="emmm-new-year-title"
              className="order-4 mt-2 text-4xl font-bold uppercase leading-[0.95] tracking-tight md:text-6xl"
            >
              <span className="text-primary">Get $25</span> to predict 2027
            </h2>
            <p className="order-5 mt-3 text-base text-white/85 md:mt-5 md:text-xl">
              Sign up on EMMM with code <b className="text-primary">NY27</b>
            </p>
            <a
              href={HREF}
              target="_blank"
              rel="noopener noreferrer"
              onClick={close}
              aria-label="Claim my $25"
              className="order-6 mt-4 block w-32 transition-transform duration-300 hover:scale-110 md:mt-6 md:w-40"
            >
              {/* The site's own oval button (buy-now-button.webp), with this offer's words */}
              <svg viewBox="0 0 360 332" className="h-auto w-full" aria-hidden="true">
                <ellipse cx="180" cy="166" rx="200.6" ry="140.5" transform="rotate(-38.2 180 166)" fill="#ff8728" />
                <text x="180" textAnchor="middle" fill="#fff" fontSize="48" fontWeight="700">
                  <tspan x="180" y="156">Claim</tspan>
                  <tspan x="180" y="212">my $25</tspan>
                </text>
              </svg>
            </a>
            <p className="order-7 mt-4 text-xs leading-relaxed text-white/70 md:text-sm">
              $25 bonus credit for new users · Deposit $10+ within 7 days to keep it · First 30 depositors ·{" "}
              <a href="https://emmm.io/predict-2027" target="_blank" rel="noopener noreferrer" className="underline">Terms apply</a> · 18+
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmmmNewYearPopup;
