"use client";

// Under "Daily Social Boost" in the airdrop checklist: links to our social pages
// and the screenshot upload for today's post.
import { ChangeEvent, useEffect, useRef, useState } from "react";
import CustomButton2 from "@/components/CustomButton2";
import { useAuth } from "@/contexts/AuthContext";
import { EXTERNAL_URLS } from "@/lib/api-config";
import { SCREENSHOT_TYPES, SocialBoostState, getSocialBoostState, screenshotError, uploadSocialBoostScreenshot } from "@/lib/social-boost";
import UploadImage from "@/assets/images/buttons/arrow-up-button.webp";

const PAGES: Array<[string, string]> = [
  ["X", EXTERNAL_URLS.social.x],
  ["Instagram", EXTERNAL_URLS.social.instagram],
  ["Facebook", EXTERNAL_URLS.social.facebook],
];

export default function SocialBoostUpload() {
  const { user } = useAuth();
  const token = user?.access_token;
  const email = user?.email;
  const input = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<SocialBoostState>("none");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token || !email) return;
    let active = true;
    getSocialBoostState(token, email).then(next => { if (active) setState(next); }).catch(() => undefined);
    return () => { active = false; };
  }, [token, email]);

  if (!token || !email || state === "approved") return null;

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // so the same file can be chosen again
    if (!file || uploading) return;
    const problem = screenshotError(file);
    setError(problem);
    if (problem) return;
    setUploading(true);
    try {
      setState(await uploadSocialBoostScreenshot(token, email, file));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="mt-4 flex flex-col items-center gap-6 rounded-2xl bg-white/5 p-6 sm:flex-row">
      <div className="flex-1 text-lg text-tertiary">
        {state === "review" ? (
          <p><span className="font-semibold text-primary">Screenshot received.</span> Your point is added after our team approves it, and it counts for today.</p>
        ) : (
          <>
            <p>
              1. Open today&apos;s post on{" "}
              {PAGES.map(([name, href], i) => (
                <span key={name}>{i ? (i === PAGES.length - 1 ? " or " : ", ") : ""}<a className="text-primary underline" href={href} target="_blank" rel="noopener noreferrer">{name}</a></span>
              ))}.
            </p>
            <p>2. Like it, share it and leave a comment.</p>
            <p>3. Upload one screenshot that shows all three. Our team checks it, then adds your point.</p>
          </>
        )}
        {error ? <p role="alert" className="mt-2 text-red-400">{error}</p> : null}
      </div>
      <input ref={input} type="file" accept={SCREENSHOT_TYPES.join(",")} aria-label="Daily Social Boost screenshot" className="hidden" onChange={upload} />
      <CustomButton2
        image={UploadImage}
        text={uploading ? "Uploading..." : state === "review" ? "Send another" : "Upload screenshot"}
        disabled={uploading}
        onClick={() => input.current?.click()}
        imageStyling="w-20"
      />
    </div>
  );
}
