// Christmas Power Mining Sale window (same dates as the backend's
// helpers/christmasSale.ts). The backend decides the price at checkout; this is
// only used to show or hide the home page sale slide.
export const CHRISTMAS_SALE_START = Date.UTC(2026, 11, 14, 0, 0, 0); // 14 Dec 2026 00:00 UTC
export const CHRISTMAS_SALE_END = Date.UTC(2027, 0, 2, 23, 59, 59); // 2 Jan 2027 23:59:59 UTC

export function isChristmasSaleOn(now: number = Date.now()): boolean {
  return now >= CHRISTMAS_SALE_START && now <= CHRISTMAS_SALE_END;
}

export const CHRISTMAS_SALE_PLANS = [
  { key: "electric", name: "Electric", speed: "4.5×", price: 35, salePrice: 17.5 },
  { key: "turbo", name: "Turbo", speed: "9×", price: 75, salePrice: 37.5 },
  { key: "nuclear", name: "Nuclear", speed: "13.5×", price: 100, salePrice: 50 },
] as const;
