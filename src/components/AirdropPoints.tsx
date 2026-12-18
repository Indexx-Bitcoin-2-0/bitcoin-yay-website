"use client";

// Yay Points sections of the airdrop page, shown only for points-based
// airdrops (New Year Airdrop): your points and today's checklist, how to earn,
// the BTCY reward pool, tiers with the live estimate, and the leaderboard
// (Top 10 win prizes). BTCY amounts only, never a dollar value.
import { useEffect, useState } from "react";
import SocialBoostUpload from "@/components/SocialBoostUpload";
import { Campaign, PointsLeaderboard, Progress, RewardEstimate, getPointsLeaderboard, getRewardEstimate } from "@/lib/black-friday";

const CHECKLIST: Array<{ key: string; label: string; how: string }> = [
  { key: "mining", label: "Start mining", how: "Start a mining session in the app" },
  { key: "watch_earn", label: "Watch & Earn", how: "Finish a Watch & Earn round" },
  { key: "social_boost", label: "Daily Social Boost", how: "Like, share and comment on today's post" },
  { key: "share_boost", label: "Share & Boost", how: "Share your mining result from the mining screen" },
];

const tierTitle = (t?: { key: string; title?: string } | null) => t?.title || t?.key || "";
const btcy = (n?: number | null) => `${Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 2 })} BTCY`;
const turbo = (days?: number) => (days ? `${days} days Turbo Mining` : "");
const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] || "th"}`;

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
      {points?.estimate && points.tier ? (
        <div className="mt-6 rounded-2xl border border-primary/40 p-6 text-center">
          <p className="text-lg text-tertiary">Your estimated reward right now</p>
          <p className="mt-2 text-4xl font-bold text-primary">{btcy(points.estimate.total)}</p>
          <p className="mt-2 text-lg text-tertiary">
            {tierTitle(points.tier)} share {btcy(points.estimate.tierShare)}
            {points.estimate.leaderboardPrize ? ` + leaderboard prize ${btcy(points.estimate.leaderboardPrize)}` : ""}
            {points.estimate.turboDays ? ` + ${turbo(points.estimate.turboDays)}` : ""}.
            {" "}It changes as more people reach each tier. Final amounts after the review.
          </p>
        </div>
      ) : null}
      {next ? (
        <div className="mt-6">
          <Bar value={points?.total || 0} target={next.points} />
          <p className="mt-2 text-lg text-tertiary">{next.remaining} more points to {tierTitle(next)} ({next.points})</p>
        </div>
      ) : null}
      <h3 className="mt-10 text-3xl font-semibold">Today&apos;s checklist</h3>
      <ul className="mt-4 divide-y divide-white/10">
        {CHECKLIST.map(item => (
          <li key={item.key} className="py-4">
            <div className="flex items-center gap-4">
              <span className={`w-8 text-3xl font-bold ${done.has(item.key) ? "text-primary" : "text-white/30"}`}>{done.has(item.key) ? "✓" : "○"}</span>
              <span className="flex-1"><span className="block text-xl font-semibold">{item.label}</span><span className="text-lg text-tertiary">{item.how}</span></span>
              {rules ? <span className="text-xl font-semibold text-primary">+{(rules.daily as Record<string, number>)[item.key] || 0}</span> : null}
            </div>
            {item.key === "social_boost" && progress?.joined && campaign.status === "live" && !done.has(item.key) ? <SocialBoostUpload /> : null}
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
  const [estimate, setEstimate] = useState<RewardEstimate | null>(null);

  useEffect(() => {
    getPointsLeaderboard().then(setBoard).catch(() => setBoard(null));
    getRewardEstimate().then(setEstimate).catch(() => setEstimate(null));
  }, []);

  const big: Array<[string, string]> = rules ? [
    ["A friend you refer completes their first P2P buy", `+${rules.referralFirstBuy}`],
    ["Buy or renew a Power Mining plan (once)", rules.powerMining ? `+${rules.powerMining}` : ""],
    ["Your own first P2P buy", `+${rules.p2pFirstBuy}`],
    [`Your next ${rules.p2pRepeatBuyMax} P2P buys`, `+${rules.p2pRepeatBuy} each`],
    ["A referral who mines on 3 of their first 7 days", `+${rules.qualifiedReferral}`],
    [`A P2P sale (up to ${rules.p2pSaleMax}, one per buyer)`, `+${rules.p2pSale} each`],
    [`${rules.streak.days}-day mining streak (up to ${rules.streak.max})`, `+${rules.streak.points}`],
    ["Follow all our social accounts", `+${rules.followAll}`],
  ].filter(([, value]) => value) as Array<[string, string]> : [];
  const prizes = rules?.leaderboardPrizes || [];
  const pooled = Boolean(rules?.tiers?.some(t => Number(t.pool) > 0));
  const tierPoolTotal = (rules?.tiers || []).reduce((sum, t) => sum + (Number(t.pool) || 0), 0);
  const prizeTotal = prizes.reduce((sum, n) => sum + n, 0);
  const live = new Map((estimate?.tiers || []).map(t => [t.key, t]));
  // 1st-5th one by one, then equal prizes grouped ("6th – 10th").
  const prizeRows: Array<[string, number]> = [];
  for (let i = 0; i < prizes.length; i += 1) {
    let j = i;
    while (j + 1 < prizes.length && prizes[j + 1] === prizes[i] && i >= 5) j += 1;
    prizeRows.push([j > i ? `${ordinal(i + 1)} – ${ordinal(j + 1)}` : ordinal(i + 1), prizes[i]]);
    i = j;
  }

  return (
    <>
      {big.length ? (
        <section className="mt-80 px-4 md:px-20 xl:px-40">
          <h2 className="text-5xl lg:text-7xl font-bold text-center">Big Points</h2>
          <p className="mx-auto mt-6 max-w-3xl text-center text-xl text-tertiary">The checklist rewards showing up. Higher tiers need referrals and P2P buys.</p>
          <div className="mx-auto mt-12 max-w-5xl divide-y divide-primary/20">
            {big.map(([label, value]) => (
              <div key={label} className="flex items-center gap-4 py-4 text-xl"><span className="flex-1">{label}</span><span className="font-semibold text-primary">{value}</span></div>
            ))}
          </div>
          <p className="mx-auto mt-8 max-w-5xl text-lg text-tertiary">A P2P buy counts when the trade is completed with a validated USDT (TRC20) transaction hash, both sides have passed KYC, and it is above the minimum trade size. Trades between the same two accounts count once.</p>
        </section>
      ) : null}

      {pooled ? (
        <section className="mt-60 px-4 md:px-20 xl:px-40">
          <h2 className="text-5xl lg:text-7xl font-bold text-center">{btcy(tierPoolTotal + prizeTotal)} Reward Pool</h2>
          <p className="mx-auto mt-6 max-w-3xl text-center text-xl text-tertiary">Fixed. Always paid out in full, never more.</p>
          <div className="mx-auto mt-12 grid max-w-5xl gap-8 sm:grid-cols-2">
            <div className="rounded-3xl bg-white/5 p-8 text-center"><p className="text-4xl font-bold text-primary">{btcy(tierPoolTotal)}</p><p className="mt-2 text-xl">Tier pools</p><p className="text-lg text-tertiary">Everyone who reaches a tier</p></div>
            <div className="rounded-3xl bg-white/5 p-8 text-center"><p className="text-4xl font-bold text-primary">{btcy(prizeTotal)}</p><p className="mt-2 text-xl">Final leaderboard, Top {prizes.length}</p><p className="text-lg text-tertiary">On top of their tier share</p></div>
          </div>
        </section>
      ) : null}

      {rules?.tiers?.length ? (
        <section className="mt-60 px-4 md:px-20 xl:px-40">
          <h2 className="text-5xl lg:text-7xl font-bold text-center">Tiers</h2>
          <div className="mx-auto mt-12 grid max-w-6xl gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {rules.tiers.map(t => {
              const now = live.get(t.key);
              return (
                <div key={t.key} className="rounded-3xl border border-primary/40 p-8 text-center">
                  <p className="text-5xl font-bold text-primary">{t.points}+</p>
                  <p className="text-lg text-tertiary">points</p>
                  <h3 className="mt-4 text-3xl font-semibold">{tierTitle(t)}</h3>
                  {pooled ? <>
                    <p className="mt-2 text-2xl font-semibold text-primary">{btcy(t.pool)} pool</p>
                    <p className="text-lg text-tertiary">Up to {btcy(t.maxPerPerson)} each</p>
                    {t.turboDays ? <p className="text-lg text-tertiary">+ {turbo(t.turboDays)}</p> : null}
                    {now ? (
                      <p className="mt-4 rounded-xl bg-white/5 p-3 text-lg">
                        <span className="block">{now.members.toLocaleString("en-US")} {now.members === 1 ? "person" : "people"} now</span>
                        <span className="block font-semibold text-primary">≈ {btcy(now.estimatedPerPerson)} each</span>
                      </p>
                    ) : null}
                  </> : t.reward ? <p className="mt-2 text-2xl font-semibold text-primary">{t.reward}</p> : null}
                </div>
              );
            })}
          </div>
          {pooled ? (
            <ul className="mx-auto mt-8 max-w-4xl list-disc pl-6 text-lg text-tertiary">
              <li>You are paid from the pool of the highest tier you reach.</li>
              <li>Each pool is split equally between everyone in that tier, up to the max per person. For example, if 300 people reach Starter, each gets 50 BTCY; if 100 reach it, each gets the full 100.</li>
              <li>If a tier has too few people to use its whole pool, the rest moves to the tier below (Legend, then Gold, then Silver, then Starter). Anything left after Starter is split equally between everyone who qualified.</li>
              <li>The live estimate updates as people reach each tier. Turbo Mining days are credited on 15 January.</li>
            </ul>
          ) : (
            <p className="mx-auto mt-8 max-w-4xl text-center text-lg text-tertiary">Everyone who reaches a tier gets that tier&apos;s reward, after review.</p>
          )}
        </section>
      ) : null}

      {rules?.buyerBonus?.enabled ? (
        <section className="mt-60 px-4 md:px-20 xl:px-40">
          <h2 className="text-5xl lg:text-7xl font-bold text-center">Buyer Bonus</h2>
          <p className="mx-auto mt-6 max-w-3xl text-center text-xl text-tertiary">A campaign bonus of {rules.buyerBonus.percent}% of the BTCY you buy on P2P during the campaign, up to {btcy(rules.buyerBonus.maxPerPerson)}. It is on top of the reward pool.</p>
        </section>
      ) : null}

      <section className="mt-60 px-4 md:px-20 xl:px-40">
        <h2 className="text-5xl lg:text-7xl font-bold text-center">Leaderboard</h2>
        <p className="mx-auto mt-6 max-w-3xl text-center text-xl text-tertiary">
          {prizes.length ? `The final Top ${prizes.length} win prizes on top of their tier share. ` : ""}Ranked on total campaign points. Ties go to more referred buyers, then whoever reached the score first.
        </p>
        {prizeRows.length ? (
          <div className="mx-auto mt-10 grid max-w-5xl grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {prizeRows.map(([label, amount]) => (
              <div key={label} className="rounded-2xl bg-white/5 p-4 text-center"><p className="text-lg text-tertiary">{label}</p><p className="text-xl font-semibold text-primary">{btcy(amount)}</p></div>
            ))}
          </div>
        ) : null}
        <div className="mx-auto mt-12 max-w-5xl divide-y divide-primary/20">
          {board?.rows?.length ? board.rows.map(row => (
            <div className={`flex items-center gap-4 py-4 text-xl ${row.prize ? "" : "opacity-90"}`} key={`${row.rank}-${row.participant}`}>
              <span className="w-14 font-bold text-primary">#{row.rank}</span>
              <span className="flex-1">{row.participant}{row.tier ? <span className="block text-base text-primary">{tierTitle({ key: row.tier })}</span> : null}</span>
              <span className="text-right">
                <span className="block font-semibold text-primary">{row.points} pts</span>
                {row.prize ? <span className="block text-base text-primary">Prize {btcy(row.prize)}</span> : null}
                {row.referredBuyers ? <span className="text-base text-tertiary">{row.referredBuyers} buyer{row.referredBuyers === 1 ? "" : "s"}</span> : null}
              </span>
            </div>
          )) : <p className="py-6 text-center text-xl text-tertiary">No points yet. Join and complete today&apos;s checklist to get on the board.</p>}
        </div>
      </section>
    </>
  );
}
