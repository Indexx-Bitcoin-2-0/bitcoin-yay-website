// Mining Station leaderboard: station owners (25+ referrals) ranked by referrals
// who watched an ad in the last 7 days. Public endpoint (short names only);
// with a token the response also carries the caller's own rank in `me`.
import { API_BASE_URL } from "@/lib/api-config";

export type StationLeaderboardRow = {
  rank: number;
  name: string;
  activeReferrals: number;
  totalReferrals: number;
  status: "Active" | "Inactive";
  isMe?: boolean;
};

export type StationLeaderboard = {
  days: number;
  since: string;
  minReferrals: number;
  stations: number;
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
  rows: StationLeaderboardRow[];
  me: {
    rank: number | null;
    activeReferrals?: number;
    totalReferrals: number;
    status?: "Active" | "Inactive";
    isStation: boolean;
    requiredReferrals?: number;
    remainingReferrals?: number;
  } | null;
};

export async function getStationLeaderboard(
  params: { page?: number; pageSize?: number; days?: number; token?: string } = {},
): Promise<StationLeaderboard> {
  const query = new URLSearchParams({
    days: String(params.days ?? 7),
    page: String(params.page ?? 0),
    pageSize: String(params.pageSize ?? 20),
  });
  const response = await fetch(`${API_BASE_URL}/api/v1/mining/station/leaderboard?${query}`, {
    headers: params.token ? { Authorization: `Bearer ${params.token}` } : undefined,
    cache: "no-store",
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.data?.message || body?.message || "The leaderboard is not available right now.");
  return body?.data as StationLeaderboard;
}
