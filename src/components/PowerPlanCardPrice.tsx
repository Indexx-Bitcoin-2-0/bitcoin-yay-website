"use client";

import { useEffect, useState } from "react";
import { fetchPlanCatalog, PlanCatalog } from "@/lib/subscriptions";

// Normal monthly prices, shown until the catalog loads (or if it fails).
const FALLBACK_PRICES: Record<string, number> = { electric: 35, turbo: 75, nuclear: 100 };

let catalogRequest: Promise<PlanCatalog | null> | null = null;
function loadCatalog() {
  catalogRequest ??= fetchPlanCatalog().catch(() => null);
  return catalogRequest;
}

const money = (n: number) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;

/**
 * Price block for a Power plan card: the normal price, or during a sale (from
 * the backend's plan catalog, e.g. the Christmas sale) the normal price crossed
 * out next to the sale price. Shows only the speed and the price, never what a
 * plan earns in dollars.
 */
export default function PowerPlanCardPrice({ planKey, speed }: { planKey: string; speed: string }) {
  const [catalog, setCatalog] = useState<PlanCatalog | null>(null);
  useEffect(() => {
    let alive = true;
    loadCatalog().then((c) => alive && setCatalog(c));
    return () => {
      alive = false;
    };
  }, []);

  const entry = catalog?.[planKey];
  const normal = entry?.amount ?? FALLBACK_PRICES[planKey];
  const promo = entry?.activePromo;
  const price = promo && promo.finalAmount < normal ? promo.finalAmount : normal;

  return (
    <>
      <p className="text-sm md:text-base text-gray-400 mb-4">
        {money(price)} / month - {speed}
      </p>
      <div className="flex flex-col gap-2 mb-4">
        {price < normal && (
          <span className="text-base md:text-lg lg:text-xl font-bold text-gray-400 line-through">
            {money(normal)}
          </span>
        )}
        <span className="text-3xl md:text-4xl lg:text-5xl font-bold text-primary">{money(price)}</span>
      </div>
    </>
  );
}
