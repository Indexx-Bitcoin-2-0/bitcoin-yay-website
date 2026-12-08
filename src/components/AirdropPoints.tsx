"use client";

// Yay Points sections of the airdrop page, shown only for points-based
// airdrops (New Year Airdrop): your points and today's checklist, how to earn,
// tiers, the community pool tracker and the Top 100 leaderboard.
import { useEffect, useState } from "react";
import { Campaign, CommunityPool, PointsLeaderboard, Progress, getCommunityPool, getPointsLeaderboard } from "@/lib/black-friday";

const CHECKLIST: Array<{ key: string; label: string; how: string }> = [
  { key: "mining", label: "Start mining", how: "Start a mining session in the app" },
  { key: "watch_earn", label: "Watch & Earn", how: "Finish a Watch & Earn round" },
  { key: "social_boost", label: "Daily Social Boost", how: "Like, share and comment on today's post" },
  { key: "share_boost", label: "Share & Boost", how: "Share your mining result from the mining screen" },
];

const tierTitle = (t?: { key: string; title?: string } | null) => t?.title || t?.key || "";

const Bar = ({ value, target }: { value: number; target: number }) => (
  <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/10">
    <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, Math.round((value / Math.max(target, 1)) * 100))}%` }} />
  </div>
);

export function PointsDashboard({ campaign, progress }: { campaign: Campaign; progress: Progress | null }) {
  const rules = campaign.points;
  const points = progress?.points;
  const done = new Set(points?.today?.done || []);
  const next = points?.nextTier;
  return (
    <>
      <div className="grid gap-6 sm:grid-cols-3">
        <div className="rounded-2xl bg-white/5 p-8 text-center"><p className="text-6xl font-bold text-primary">{points?.total ?? 0}</p><p className="mt-2 text-xl text-tertiary">Yay Points</p></div>
        <div className="rounded-2xl bg-white/5 p-8 text-center"><p className="text-6xl font-bold">{points?.rank ? `#${points.rank}` : "—"}</p><p className="mt-2 text-xl text-tertiary">Your rank</p></div>
        <div className="rounded-2xl bg-white/5 p-8 text-center"><p className="text-4xl font-bold">{points?.tier ? tierTitle(points.tier) : "—"}</p><p className="mt-2 text-xl text-tertiary">Tier</p></div>
      </div>
      {next ? (
        <div className="mt-6">
          <Bar value={points?.total || 0} target={next.points} />
          <p className="mt-2 text-lg text-tertiary">{next.remaining} more points to {tierTitle(next)} ({next.points})</p>
        </div>
      ) : null}
      <h3 className="mt-10 text-3xl font-semibold">Today&apos;s checklist</h3>
      <ul className="mt-4 divide-y divide-white/10">
        {CHECKLIST.map(item => (
          <li key={item.key} className="flex items-center gap-4 py-4">
            <span className={`w-8 text-3xl font-bold ${done.has(item.key) ? "text-primary" : "text-white/30"}`}>{done.has(item.key) ? "✓" : "○"}</span>
            <span className="flex-1"><span className="block text-xl font-semibold">{item.label}</span><span className="text-lg text-tertiary">{item.how}</span></span>
            {rules ? <span className="text-xl font-semibold text-primary">+{(rules.daily as Record<string, number>)[item.key] || 0}</span> : null}
          </li>
        ))}
      </ul>
      <p className="mt-4 text-lg text-tertiary">{rules ? `All four in one day: +${rules.daily.allFourBonus} bonus. ` : ""}Days are UTC. Points count only after you join, from activity the app records.</p>
    </>
  );
}

export function PointsSections({ campaign }: { campaign: Campaign }) {
  const rules = campaign.points;
  const [board, setBoard] = useState<PointsLeaderboard | null>(null);
  const [pool, setPool] = useState<CommunityPool | null>(null);

  useEffect(() => {
    getPointsLeaderboard().then(setBoard).catch(() => setBoard(null));
    getCommunityPool().then(setPool).catch(() => setPool(null));
  }, []);

  const big: Array<[string, string]> = rules ? [
    ["A friend you refer completes their first P2P buy", `+${rules.referralFirstBuy}`],
    ["Your own first P2P buy", `+${rules.p2pFirstBuy}`],
    [`Your next ${rules.p2pRepeatBuyMax} P2P buys`, `+${rules.p2pRepeatBuy} each`],
    ["A referral who mines on 3 of their first 7 days", `+${rules.qualifiedReferral}`],
    [`A P2P sale (up to ${rules.p2pSaleMax}, one per buyer)`, `+${rules.p2pSale} each`],
    [`${rules.streak.days}-day mining streak (up to ${rules.streak.max})`, `+${rules.streak.points}`],
    ["Follow all our social accounts", `+${rules.followAll}`],
  ] : [];
  const maxStep = pool?.steps?.length ? pool.steps[pool.steps.length - 1].trades : 0;

  return (
    <>
      {big.length ? (
        <section className="mt-80 px-4 md:px-20 xl:px-40">
          <h2 className="text-5xl lg:text-7xl font-bold text-center">Big Points</h2>
          <p className="mx-auto mt-6 max-w-3xl text-center text-xl text-tertiary">The checklist rewards showing up. The leaderboard is won by bringing people in, most of all P2P buyers.</p>
          <div className="mx-auto mt-12 max-w-5xl divide-y divide-primary/20">
            {big.map(([label, value]) => (
              <div key={label} className="flex items-center gap-4 py-4 text-xl"><span className="flex-1">{label}</span><span className="font-semibold text-primary">{value}</span></div>
            ))}
          </div>
          <p className="mx-auto mt-8 max-w-5xl text-lg text-tertiary">A P2P trade counts when it is completed with a verified USDT (TRC20) transaction hash, both sides through KYC, above the minimum size. Trades between the same two accounts count once.</p>
        </section>
      ) : null}

      {rules?.tiers?.length ? (
        <section className="mt-60 px-4 md:px-20 xl:px-40">
          <h2 className="text-5xl lg:text-7xl font-bold text-center">Tiers</h2>
          <div className="mx-auto mt-12 grid max-w-6xl gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {rules.tiers.map(t => (
              <div key={t.key} className="rounded-3xl border border-primary/40 p-8 text-center">
                <p className="text-5xl font-bold text-primary">{t.points}</p>
                <p className="text-lg text-tertiary">points</p>
                <h3 className="mt-4 text-3xl font-semibold">{tierTitle(t)}</h3>
                {t.reward ? <p className="mt-2 text-2xl font-semibold text-primary">{t.reward}</p> : null}
              </div>
            ))}
          </div>
          <p className="mx-auto mt-8 max-w-4xl text-center text-lg text-tertiary">Everyone who reaches a tier gets that tier&apos;s reward, after review. Amounts are drafts until the final rules.</p>
        </section>
      ) : null}

      {pool && pool.steps.length ? (
        <section className="mt-60 px-4 md:px-20 xl:px-40">
          <h2 className="text-5xl lg:text-7xl font-bold text-center">Community Pool</h2>
          <div className="mx-auto mt-12 max-w-5xl rounded-3xl bg-bg1 p-8 md:p-12">
            <p className="text-3xl font-semibold">{pool.newBuyerTrades} P2P trades with new buyers</p>
            <Bar value={pool.newBuyerTrades} target={maxStep} />
            <div className="mt-6 divide-y divide-white/10">
              {pool.steps.map(step => (
                <div key={step.step} className={`flex justify-between py-3 text-xl ${step.unlocked ? "text-primary" : "text-tertiary"}`}>
                  <span>{step.unlocked ? "✓ " : ""}Step {step.step}: {step.trades} trades</span>
                  <span className="font-semibold">{step.amount != null && step.amount !== "" ? `${step.amount} ${step.currency}` : "TBA"}</span>
                </div>
              ))}
            </div>
            <p className="mt-6 text-lg text-tertiary">{pool.next ? `${pool.next.remaining} more to unlock step ${pool.next.step}. ` : ""}Only trades with a new, unique buyer count. The unlocked pool is split equally between everyone at Silver or above.</p>
          </div>
        </section>
      ) : null}

      <section className="mt-60 px-4 md:px-20 xl:px-40">
        <h2 className="text-5xl lg:text-7xl font-bold text-center">Top 100</h2>
        <p className="mx-auto mt-6 max-w-3xl text-center text-xl text-tertiary">The Top 100 share a bonus BTCY pool. Ties go to more referred buyers, then whoever got there first.</p>
        <div className="mx-auto mt-12 max-w-5xl divide-y divide-primary/20">
          {board?.rows?.length ? board.rows.map(row => (
            <div className="flex items-center gap-4 py-4 text-xl" key={`${row.rank}-${row.participant}`}>
              <span className="w-14 font-bold text-primary">#{row.rank}</span>
              <span className="flex-1">{row.participant}{row.tier ? <span className="block text-base text-primary">{tierTitle({ key: row.tier })}</span> : null}</span>
              <span className="text-right"><span className="block font-semibold text-primary">{row.points} pts</span>{row.referredBuyers ? <span className="text-base text-tertiary">{row.referredBuyers} buyer{row.referredBuyers === 1 ? "" : "s"}</span> : null}</span>
            </div>
          )) : <p className="py-6 text-center text-xl text-tertiary">No points yet. Join and complete today&apos;s checklist to get on the board.</p>}
        </div>
      </section>
    </>
  );
}
