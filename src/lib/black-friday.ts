// BTCY Airdrop (Black Friday, Christmas Eve, New Year, …): shared types, API calls and formatting for
// the campaign page (/airdrop) and the rules page (/black-friday/terms).
// All rules and numbers come from the campaign API so the pages never promise
// something the backend doesn't apply.
import { API_BASE_URL } from "@/lib/api-config";

// "current" = the airdrop the admin made current, so the next airdrop needs no website change.
export const CAMPAIGN_BASE = `${API_BASE_URL}/api/v1/btcy/campaigns/current`;

export type Milestone = { key: string; referrals: number; title: string; description?: string; turboDays?: number; luckyDrawEntry?: boolean };
// valueCurrency "USD": prizeAmount is a dollar value paid in `currency` tokens ("$10 worth of BTCY").
export type LuckyDraw = { winnerCount: number; prizeAmount: number; currency: string; valueCurrency?: string; entryMilestone: string; entryReferrals: number; totalPool: number };

export type Campaign = {
  title: string;
  status: "scheduled" | "live" | "ended";
  startsAt?: string;
  endsAt?: string;
  body?: string;
  termsUrl?: string;
  supportUrl?: string;
  termsVersion?: string;
  eligibleCountries?: string[];
  referralMiningDayTarget: number;
  referralMiningConsecutive?: boolean;
  rewardSummary?: string;
  milestones?: Milestone[];
  luckyDraw?: LuckyDraw;
  winnerAnnouncementAt?: string | null;
  winnersPublished?: boolean;
  displayTimeZone?: string;
  allowRegistration?: boolean;
  faq?: Array<{ question: string; answer: string }>;
  /** New Year Airdrop and later: Yay Points instead of a referral draw. */
  pointsEnabled?: boolean;
  points?: PointsRules | null;
};

/** pool / maxPerPerson / turboDays: the tier's reward (7 Dec plan). reward: older fixed-reward text. */
export type PointsTier = { key: string; title?: string; points: number; reward?: string; pool?: number; maxPerPerson?: number; turboDays?: number };
export type PointsRules = {
  daily: { mining: number; watch_earn: number; social_boost: number; share_boost: number; allFourBonus: number };
  streak: { days: number; points: number; max: number };
  followAll: number;
  qualifiedReferral: number;
  p2pFirstBuy: number;
  p2pRepeatBuy: number;
  p2pRepeatBuyMax: number;
  referralFirstBuy: number;
  p2pSale: number;
  p2pSaleMax: number;
  /** Buy or renew a Power Mining plan (once). */
  powerMining?: number;
  doublePoints?: { start: string; end: string } | null;
  tiers: PointsTier[];
  /** Final leaderboard prizes in BTCY by rank (index 0 = 1st). */
  leaderboardPrizes?: number[];
  /** Whole pool in BTCY (tier pools + leaderboard prizes). */
  rewardPool?: number;
  buyerBonus?: { enabled: boolean; percent: number; maxPerPerson: number };
};
export type RewardEstimate = {
  pooled: boolean;
  currency: string;
  rewardPool: number;
  tierPoolTotal: number;
  leaderboardTotal: number;
  leaderboardPrizes: Array<{ rank: number; amount: number }>;
  qualifiers: number;
  tiers: Array<{ key: string; title?: string; points: number; pool: number; maxPerPerson: number; turboDays: number; members: number; estimatedPerPerson: number }>;
  buyerBonus: { enabled: boolean; percent: number; maxPerPerson: number };
  updatedAt: string | null;
};
export type Points = {
  total: number;
  breakdown: Record<string, number>;
  tier: PointsTier | null;
  nextTier: (PointsTier & { remaining: number }) | null;
  referredBuyers: number;
  rank: number | null;
  today: { day: string; done: string[] };
  /** Estimated BTCY now (changes as people reach tiers); null when not joined. */
  estimate?: { currency: string; tierShare: number; leaderboardPrize: number; total: number; turboDays: number } | null;
};
export type PointsLeaderboard = { updatedAt: string | null; prizeRanks?: number; rows: Array<{ rank: number; participant: string; points: number; tier: string | null; referredBuyers: number; prize?: number }> };

export type LeaderboardRow = { rank: number; participant: string; verifiedReferrals: number; totalReferrals: number; milestone: string | null; milestoneTitle: string | null; luckyDrawEligible: boolean };

export type Winners = { published: boolean; announcementAt: string | null; winners: Array<{ rank: number; participant: string; prizeAmount: number; currency: string; valueCurrency?: string }> };

export type Progress = {
  joined: boolean;
  totalReferrals?: number;
  verifiedReferrals?: number;
  qualifiedReferrals?: number;
  pendingReferrals?: number;
  milestonesReached?: string[];
  nextMilestone?: { key: string; title: string; referrals: number; remaining: number } | null;
  luckyDrawEligible?: boolean;
  isWinner?: boolean;
  referralUrl?: string;
  statusMessage?: string;
  points?: Points | null;
};

const DEFAULT_TIME_ZONE = "America/Los_Angeles";
const ZONE_LABELS: Record<string, string> = { "America/Los_Angeles": "PST", UTC: "UTC" };

export const zoneLabel = (campaign?: Campaign | null) => {
  const zone = campaign?.displayTimeZone || DEFAULT_TIME_ZONE;
  return ZONE_LABELS[zone] || zone;
};

/** A campaign date in the campaign's own timezone, so everyone sees the same day. */
export const formatDate = (value?: string | null, campaign?: Campaign | null, withTime = false) => {
  if (!value) return "To be announced";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "To be announced";
  const options: Intl.DateTimeFormatOptions = { month: "long", day: "numeric", year: "numeric", timeZone: campaign?.displayTimeZone || DEFAULT_TIME_ZONE };
  if (withTime) Object.assign(options, { hour: "numeric", minute: "2-digit" });
  return date.toLocaleString("en-US", options);
};

export const formatMoney = (amount: number, currency: string, valueCurrency?: string) => {
  if (valueCurrency === "USD") return `$${amount} worth of ${currency}`;
  return currency === "USDT" ? `$${amount} USDT` : `${amount} ${currency}`;
};

/**
 * Marketing headline for the reward: "$200 in Bitcoin Yay Rewards" when the prize is a
 * dollar value paid in BTCY, with the token named on the line under it (rewardPaidIn).
 */
export const rewardHeadline = (amount: number, draw?: LuckyDraw | null) =>
  draw?.valueCurrency === "USD" && draw.currency?.toUpperCase() === "BTCY"
    ? `$${amount} in Bitcoin Yay Rewards`
    : formatMoney(amount, draw?.currency || "", draw?.valueCurrency);

/** "Paid in BTCY Tokens · 20 winners × $10 each" */
export const rewardPaidIn = (draw?: LuckyDraw | null) => {
  if (!draw) return "";
  const each = draw.valueCurrency === "USD" ? `$${draw.prizeAmount}` : formatMoney(draw.prizeAmount, draw.currency);
  return `${draw.valueCurrency === "USD" ? `Paid in ${draw.currency} Tokens · ` : ""}${draw.winnerCount} winners × ${each} each`;
};

/** "7 consecutive mining days", "1 mining day", ... */
export const referralDayRule = (campaign?: Campaign | null) => {
  const days = Math.max(1, Number(campaign?.referralMiningDayTarget || 1));
  return `${days}${campaign?.referralMiningConsecutive && days > 1 ? " consecutive" : ""} mining day${days === 1 ? "" : "s"}`;
};

const readJson = async <T>(response: Response): Promise<T> => {
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  const payload = await response.json();
  return (payload?.data ?? payload) as T;
};

export const getCampaign = () => fetch(CAMPAIGN_BASE).then(response => readJson<Campaign>(response));
export const getLeaderboard = () => fetch(`${CAMPAIGN_BASE}/leaderboard`).then(response => readJson<LeaderboardRow[]>(response));
export const getPointsLeaderboard = () => fetch(`${CAMPAIGN_BASE}/points/leaderboard`).then(response => readJson<PointsLeaderboard>(response));
export const getRewardEstimate = () => fetch(`${CAMPAIGN_BASE}/points/rewards`).then(response => readJson<RewardEstimate>(response));
export const getWinners = () => fetch(`${CAMPAIGN_BASE}/winners`).then(response => readJson<Winners>(response));

export const getProgress = (token: string) =>
  fetch(`${CAMPAIGN_BASE}/progress`, { headers: { Authorization: `Bearer ${token}` } }).then(response => readJson<Progress>(response));

export const joinCampaign = (token: string) =>
  fetch(`${CAMPAIGN_BASE}/join`, {
    method: "POST",
    headers: { "content-type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ termsAccepted: true, channel: "website" }),
  }).then(async response => {
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      throw new Error(payload?.message || payload?.data?.message || "Unable to join right now.");
    }
    return response.json();
  });

export const trackEvent = (eventType: "page_view" | "link_click", data: Record<string, unknown> = {}) =>
  fetch(`${CAMPAIGN_BASE}/track`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ eventType, channel: "website", ...data }) }).catch(() => undefined);
