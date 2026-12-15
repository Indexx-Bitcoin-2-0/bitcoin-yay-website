"use client";

import Image, { type StaticImageData } from "next/image";
import CustomButton2 from "./CustomButton2";
import ChristmasIcon from "@/assets/images/christmas_icon.png";
import ElectricIcon from "@/assets/images/mining/electric-icon.webp";
import TurboIcon from "@/assets/images/mining/turbo-icon.webp";
import NuclearIcon from "@/assets/images/mining/nuclear-icon.webp";
import BuyNowButtonImage from "@/assets/images/buttons/buy-now-button.webp";
import { CHRISTMAS_SALE_PLANS } from "@/lib/christmas-sale";

// Christmas Power Mining Sale slide for the home page banner slider
// (src/components/HomeBannerSlider.tsx), shown only while the sale is on.
const ICONS: Record<string, StaticImageData> = {
  electric: ElectricIcon,
  turbo: TurboIcon,
  nuclear: NuclearIcon,
};

const formatUsd = (value: number) =>
  `$${Number.isInteger(value) ? value : value.toFixed(2)}`;

const ChristmasSaleBanner = () => {
  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden rounded-2xl bg-[#2a2a2a] p-8 md:p-10">
      {/* Soft festive accents */}
      <div className="pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(200,30,45,0.28),transparent_65%)]" />
      <div className="pointer-events-none absolute -right-10 top-0 hidden h-full w-1/2 bg-[radial-gradient(circle_at_70%_50%,rgba(242,129,50,0.28),transparent_60%)] md:block" />

      {/* Top - sale badge (centered) */}
      <div className="relative flex flex-col items-center">
        <div className="flex items-center gap-3 rounded-full bg-[#c81e2d]/20 px-5 py-2">
          <Image src={ChristmasIcon} alt="" className="h-8 w-8 object-contain md:h-10 md:w-10" />
          <span className="text-sm font-semibold text-white md:text-base">
            Christmas Power Mining Sale · 14 Dec – 2 Jan
          </span>
        </div>
      </div>

      {/* Content row */}
      <div className="relative my-auto flex flex-col items-center gap-6 pt-6 md:flex-row">
        {/* Left Section - Offer */}
        <div className="flex flex-1 flex-col p-4 md:p-8">
          <h1 className="mb-4 text-4xl font-bold uppercase leading-[1] tracking-tight text-white md:text-6xl">
            <span className="text-[#f28132]">50% Off</span>
            <br />
            Power Mining
          </h1>

          <p className="mb-5 max-w-sm text-sm text-white/80 md:text-base">
            Your first month of Electric, Turbo or Nuclear Mining at half price on
            bitcoinyay.com. Normal prices return on 3 January.
          </p>

          <div className="self-start">
            <CustomButton2
              image={BuyNowButtonImage}
              text="Shop the Sale"
              link="/sale"
              imageStyling="w-16 h-16 md:w-28 md:h-28 object-contain mb-[-16px]"
            />
          </div>
        </div>

        {/* Right Section - the three plans */}
        <div className="flex flex-1 flex-col gap-3 md:gap-4">
          {CHRISTMAS_SALE_PLANS.map((plan) => (
            <div
              key={plan.key}
              className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#202020] px-4 py-3 transition-colors duration-300 hover:border-[#f28132]/60 md:px-5"
            >
              <Image
                src={ICONS[plan.key]}
                alt=""
                className="h-10 w-10 shrink-0 object-contain md:h-12 md:w-12"
              />
              <div className="flex flex-1 flex-col">
                <span className="text-base font-bold text-white md:text-lg">
                  {plan.name} Mining
                </span>
                <span className="text-xs text-white/60 md:text-sm">
                  {plan.speed} mining speed
                </span>
              </div>
              <div className="flex flex-col items-end">
                <span className="text-xs text-white/50 line-through md:text-sm">
                  {formatUsd(plan.price)}
                </span>
                <span className="text-lg font-extrabold text-[#f28132] md:text-2xl">
                  {formatUsd(plan.salePrice)}
                  <span className="text-xs font-medium text-white/60 md:text-sm"> /month</span>
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ChristmasSaleBanner;
