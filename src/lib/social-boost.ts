// Daily Social Boost (airdrop checklist): the user likes, shares and comments on
// today's post, then uploads a screenshot. An admin approves it in the dashboard,
// and the point counts for the UTC day of the upload.
import { API_BASE_URL } from "@/lib/api-config";

const REWARD_BASE = `${API_BASE_URL}/api/v1/btcy/reward`;
const PRESIGN_URL = `${API_BASE_URL}/api/v1/inex/basic/getS3PresignedUrlForMobile`;

export const SCREENSHOT_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SCREENSHOT_MB = 10;

type DailyPost = { date?: string; uploadedAt?: string; liked?: boolean; shared?: boolean; commented?: boolean; screenshotUrl?: string };
type RewardStatus = { dailyPosts?: DailyPost[] };

/** "none": nothing sent today. "review": waiting for an admin. "approved": done for today. */
export type SocialBoostState = "none" | "review" | "approved";

const readData = async <T>(response: Response, fallback: string): Promise<T> => {
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.data) throw new Error(fallback);
  return payload.data as T;
};

const utcDay = (value?: string | Date) => {
  const date = new Date(value ?? "");
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
};

const stateFor = (status: RewardStatus): SocialBoostState => {
  const today = utcDay(new Date());
  const posts = (status.dailyPosts || []).filter(post => post.screenshotUrl && utcDay(post.uploadedAt || post.date) === today);
  if (posts.some(post => post.liked && post.shared && post.commented)) return "approved";
  return posts.length ? "review" : "none";
};

export const getSocialBoostState = (token: string, email: string) =>
  fetch(`${REWARD_BASE}/status?email=${encodeURIComponent(email)}`, { headers: { Authorization: `Bearer ${token}` } })
    .then(response => readData<RewardStatus>(response, "Unable to load today's status."))
    .then(stateFor);

/** A message to show the user, or "" when the file is fine. */
export const screenshotError = (file: File) => {
  if (!SCREENSHOT_TYPES.includes(file.type)) return "Please choose a JPG, PNG or WebP image.";
  if (file.size > MAX_SCREENSHOT_MB * 1024 * 1024) return `Please choose an image under ${MAX_SCREENSHOT_MB} MB.`;
  return "";
};

export const uploadSocialBoostScreenshot = async (token: string, email: string, file: File): Promise<SocialBoostState> => {
  const headers = { Authorization: `Bearer ${token}` };
  const failed = "Upload failed. Please try again.";

  const { url, contentType } = await fetch(`${PRESIGN_URL}?fileType=${encodeURIComponent(file.type)}`, { headers })
    .then(response => readData<{ url: string; contentType?: string }>(response, failed));

  const stored = await fetch(url, { method: "PUT", headers: { "Content-Type": contentType || file.type }, body: file });
  if (!stored.ok) throw new Error(failed);

  // The file's address is the signed upload address without its signature.
  const screenshotUrl = url.split("?")[0];
  const status = await fetch(`${REWARD_BASE}/dailypost`, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ email, screenshotUrl }),
  }).then(response => readData<RewardStatus>(response, failed));
  return stateFor(status);
};
