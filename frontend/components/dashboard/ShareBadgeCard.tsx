"use client";

import { useState } from "react";
import Link from "next/link";
import { Award, Copy, Check, ExternalLink } from "lucide-react";

export function ShareBadgeCard({ hackerId }: { hackerId?: string }) {
  const [copied, setCopied] = useState(false);
  const safeId = hackerId || "HACK-0000";
  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://hackathon-game-mu.vercel.app";
  const badgePath = `/api/badge/${safeId}`;
  const scorecardPath = `/score/${safeId}`;
  const markdown = `[![HACKATHON GAME Score](${origin}${badgePath})](${origin}${scorecardPath})`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="glass-card rounded-xl p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="inline-flex items-center gap-2 font-bold text-ink text-[15px]">
            <Award className="w-4 h-4 text-primary" />
            Verified README Badge &amp; Scorecard
          </h3>
          <p className="text-[13px] text-body mt-0.5">
            Embed your live score &amp; rank straight inside your GitHub README or portfolio!
          </p>
        </div>
        <Link
          href={scorecardPath}
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary hover:underline shrink-0"
        >
          View Scorecard
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Live Badge Preview */}
      <div className="rounded-lg bg-surface-soft border border-hairline p-4 flex items-center justify-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={badgePath}
          alt="HACKATHON GAME Verified Badge"
          className="h-7"
        />
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          readOnly
          value={markdown}
          className="flex-1 bg-surface-soft border border-hairline-strong rounded-md px-3 py-2 font-mono text-[12px] text-ink"
        />
        <button
          type="button"
          onClick={handleCopy}
          className="px-4 py-2 rounded-md border border-hairline-strong bg-white hover:border-primary hover:text-primary text-ink text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
        >
          {copied ? <Check className="w-4 h-4 text-primary" /> : <Copy className="w-4 h-4" />}
          {copied ? "Copied!" : "Copy Markdown"}
        </button>
      </div>
    </div>
  );
}
