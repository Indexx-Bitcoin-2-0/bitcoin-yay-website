"use client";

import React, { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import MiningStationLogo from "@/assets/images/mining-station/mining-station-logo.png";
import { useAuth } from "@/contexts/AuthContext";
import { getStationLeaderboard, StationLeaderboard, StationLeaderboardRow } from "@/lib/mining-station-leaderboard";

// Mining Station Leaderboard: station owners (25+ referrals) ranked by referrals
// who watched an ad in the last 7 days. 20 per page with "Show more".
const PAGE_SIZE = 20;

type StationStatus = "Active" | "Inactive";

const MEDALS: Record<number, string> = { 1: "🥇", 2: "🥈", 3: "🥉" };

const Avatar = ({ name, top }: { name: string; top: boolean }) => (
  <div
    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
      top ? "bg-primary/25 text-primary" : "bg-white/10 text-tertiary"
    }`}
  >
    {name.charAt(0).toUpperCase()}
  </div>
);

const StatusBadge = ({ status }: { status: StationStatus }) => {
  const active = status === "Active";
  const color = active ? "#4CAF50" : "#86868b";
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold"
      style={{ color, backgroundColor: `${color}1f` }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />
      {status}
    </span>
  );
};

export default function LeaderboardPage() {
  const { user } = useAuth();
  const token = user?.access_token;
  const [board, setBoard] = useState<StationLeaderboard | null>(null);
  const [rows, setRows] = useState<StationLeaderboardRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const first = await getStationLeaderboard({ page: 0, pageSize: PAGE_SIZE, token });
      setBoard(first);
      setRows(first.rows);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The leaderboard is not available right now.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { load(); }, [load]);

  const nextPage = board ? board.pagination.page + 1 : 0;
  const hasMore = !!board && nextPage < board.pagination.totalPages;
  const loadMore = async () => {
    if (!hasMore || loadingMore) return;
    setLoadingMore(true);
    try {
      const more = await getStationLeaderboard({ page: nextPage, pageSize: PAGE_SIZE, token });
      setBoard(more);
      setRows(prev => {
        const seen = new Set(prev.map(r => r.rank));
        return [...prev, ...more.rows.filter(r => !seen.has(r.rank))];
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load more.");
    } finally {
      setLoadingMore(false);
    }
  };

  const me = board?.me;
  const minReferrals = board?.minReferrals ?? 25;

  return (
    <div className="mt-40 min-h-screen bg-[#202020] px-4 pb-24">
      <div className="mx-auto w-full max-w-3xl">
        {/* Header */}
        <div className="mb-10 text-center">
          <Image
            src={MiningStationLogo}
            alt="Mining Station"
            className="mx-auto mb-6 h-20 w-auto object-contain md:h-24"
          />
          <span className="mb-3 inline-block rounded-full bg-primary/15 px-4 py-1 text-sm font-semibold text-primary">
            Last 7 days
          </span>
          <h1 className="text-3xl font-bold text-white md:text-4xl">
            Mining Station Leaderboard
          </h1>
          <p className="mt-3 text-tertiary">
            Mining Station owners ({minReferrals}+ referrals) ranked by active referrals: referrals who watched an ad in the last 7 days.
          </p>
        </div>

        {me ? (
          <div className="mb-6 rounded-2xl border border-primary/40 bg-primary/10 px-5 py-4 text-center text-white">
            {me.isStation ? (
              <>Your rank: <span className="font-bold text-primary">#{me.rank}</span> · {me.activeReferrals ?? 0} active of {me.totalReferrals} referrals</>
            ) : (
              <>You have {me.totalReferrals} referrals. Reach {minReferrals} to open your Mining Station and join the board ({me.remainingReferrals ?? Math.max(0, minReferrals - me.totalReferrals)} to go).</>
            )}
          </div>
        ) : null}

        {error ? (
          <div className="mb-6 text-center text-tertiary">
            {error}{" "}
            <button className="ml-2 font-semibold text-primary underline" onClick={load}>Try again</button>
          </div>
        ) : null}

        {/* Leaderboard */}
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#2a2a2a]">
          {/* Column headers */}
          <div className="grid grid-cols-[44px_1fr_auto_auto] items-center gap-3 border-b border-white/10 px-4 py-4 text-[11px] font-semibold uppercase tracking-wide text-tertiary md:grid-cols-[64px_1fr_140px_120px] md:px-6">
            <span>Rank</span>
            <span>User</span>
            <span className="text-right">Active</span>
            <span className="hidden text-right sm:block">Status</span>
          </div>

          {/* Rows */}
          {loading ? (
            <div className="px-6 py-10 text-center text-tertiary">Loading…</div>
          ) : !rows.length ? (
            <div className="px-6 py-10 text-center text-tertiary">
              No Mining Stations yet. Reach {minReferrals} referrals to open yours and lead the board.
            </div>
          ) : null}
          {rows.map((entry) => {
            const top = entry.rank <= 3;
            return (
              <div
                key={entry.rank}
                className={`grid grid-cols-[44px_1fr_auto_auto] items-center gap-3 border-b border-l-[3px] border-b-white/5 px-4 py-4 transition-colors last:border-b-0 hover:bg-white/5 md:grid-cols-[64px_1fr_140px_120px] md:px-6 ${
                  entry.isMe
                    ? "border-l-primary bg-primary/[0.14]"
                    : `border-l-transparent ${top ? "bg-primary/[0.06]" : ""}`
                }`}
              >
                {/* Rank */}
                <span className="text-lg font-bold text-white">
                  {MEDALS[entry.rank] ?? (
                    <span className="text-tertiary">{entry.rank}</span>
                  )}
                </span>

                {/* User */}
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={entry.name} top={top} />
                  <span className="truncate font-semibold text-white">
                    {entry.name}{entry.isMe ? " (you)" : ""}
                  </span>
                </div>

                {/* Referrals */}
                <span className="text-right text-base font-bold text-primary md:text-lg">
                  {entry.activeReferrals.toLocaleString()}
                </span>

                {/* Status */}
                <span className="hidden text-right sm:block">
                  <StatusBadge status={entry.status} />
                </span>
              </div>
            );
          })}
        </div>

        {hasMore ? (
          <div className="mt-6 text-center">
            <button
              onClick={loadMore}
              disabled={loadingMore}
              className="rounded-full border border-primary/60 px-6 py-2 font-semibold text-primary disabled:opacity-50"
            >
              {loadingMore ? "Loading…" : `Show more (${rows.length} of ${board?.pagination.total})`}
            </button>
          </div>
        ) : null}

        <p className="mt-6 text-center text-sm text-tertiary">
          Status shows whether the owner watched an ad in the last 7 days. The board updates every few minutes.
        </p>
      </div>
    </div>
  );
}
