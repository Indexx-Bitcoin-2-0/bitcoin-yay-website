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
// The other slides are taller, so the offer, plans and prices are sized to
// fill the slide rather than sit small in the middle of it.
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
      <div className="pointer-events-none absolute -left-16 -top-16 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(200,30,45,0.30),transparent_65%)]" />
      <div className="pointer-events-none absolute -right-10 top-0 hidden h-full w-1/2 bg-[radial-gradient(circle_at_70%_50%,rgba(242,129,50,0.28),transparent_60%)] md:block" />

      {/* Top - sale badge (centered) */}
      <div className="relative flex flex-col items-center">
        <div className="flex items-center gap-3 rounded-full bg-[#c81e2d]/20 px-6 py-2.5">
          <Image src={ChristmasIcon} alt="" className="h-11 w-11 object-contain md:h-14 md:w-14" />
          <span className="text-base font-semibold text-white md:text-xl">
            Christmas Power Mining Sale · 14 Dec – 2 Jan
          </span>
        </div>
      </div>

      {/* Content row */}
      <div className="relative my-auto flex flex-col items-center gap-8 pt-8 md:flex-row md:gap-10">
        {/* Left Section - Offer */}
        <div className="flex flex-1 flex-col p-2 md:p-6">
          <div className="mb-5 flex items-start gap-4">
            <h1 className="text-5xl font-bold uppercase leading-[0.95] tracking-tight text-white md:text-7xl lg:text-8xl">
              <span className="text-[#f28132]">50% Off</span>
              <br />
              Power
              <br className="hidden md:block" /> Mining
            </h1>
            <Image
              src={ChristmasIcon}
              alt="Christmas mistletoe and Santa hat"
              className="h-28 w-28 shrink-0 object-contain md:h-40 md:w-40 lg:h-56 lg:w-56"
            />
          </div>

          <p className="mb-7 max-w-md text-base text-white/85 md:text-xl md:leading-relaxed">
            Your first month of Electric, Turbo or Nuclear Mining at{" "}
            <span className="font-semibold text-[#f28132]">half price</span> on
            bitcoinyay.com. Normal prices return on 3 January.
          </p>

          <div className="self-start">
            <CustomButton2
              image={BuyNowButtonImage}
              text="Shop the Sale"
              link="/sale"
              imageStyling="w-20 h-20 md:w-32 md:h-32 object-contain mb-[-16px]"
            />
          </div>
        </div>

        {/* Right Section - the three plans */}
        <div className="flex w-full flex-1 flex-col gap-4 md:gap-5">
          {CHRISTMAS_SALE_PLANS.map((plan) => (
            <div
              key={plan.key}
              className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#202020] px-5 py-4 transition-colors duration-300 hover:border-[#f28132]/60 md:gap-6 md:px-7 md:py-6"
            >
              <Image
                src={ICONS[plan.key]}
                alt=""
                className="h-12 w-12 shrink-0 object-contain md:h-16 md:w-16"
              />
              <div className="flex flex-1 flex-col">
                <span className="text-lg font-bold text-white md:text-2xl">
                  {plan.name} Mining
                </span>
                <span className="text-sm text-white/65 md:text-lg">
                  {plan.speed} mining speed
                </span>
              </div>
              <div className="flex flex-col items-end">
                <span className="text-sm text-white/55 line-through md:text-lg">
                  {formatUsd(plan.price)}
                </span>
                <span className="text-2xl font-extrabold leading-tight text-[#f28132] md:text-4xl">
                  {formatUsd(plan.salePrice)}
                  <span className="text-sm font-medium text-white/65 md:text-lg"> /month</span>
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
