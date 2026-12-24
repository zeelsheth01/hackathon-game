"use client";

import { useState } from "react";
import { Webhook, Copy, Check } from "lucide-react";

export function WebhookCard({ webhookToken }: { webhookToken?: string | null }) {
  const [copied, setCopied] = useState(false);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://hackathon-game-mu.vercel.app";
  const webhookUrl = webhookToken
    ? `${origin}/api/game/webhook/${webhookToken}`
    : "";

  const handleCopy = async () => {
    if (!webhookUrl) return;
    try {
      await navigator.clipboard.writeText(webhookUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="glass-card rounded-xl p-6 space-y-4">
      <div className="space-y-1">
        <h3 className="inline-flex items-center gap-2 font-bold text-ink text-[15px]">
          <Webhook className="w-4 h-4 text-primary" />
          GitHub Auto-Webhook Scoring
        </h3>
        <p className="text-[13px] text-body">
          Add this URL under your GitHub repo&apos;s{" "}
          <strong>Settings → Webhooks → Add webhook</strong> (`application/json`, push events) to automatically re-score on every <code>git push</code>!
        </p>
      </div>

      {webhookUrl ? (
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            readOnly
            value={webhookUrl}
            className="flex-1 bg-surface-soft border border-hairline-strong rounded-md px-3 py-2 font-mono text-[12px] text-ink"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="btn-primary-glow px-4 py-2 rounded-md text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? "Copied!" : "Copy URL"}
          </button>
        </div>
      ) : (
        <p className="text-[13px] text-mute font-mono">
          Link a GitHub repository first to generate your webhook URL.
        </p>
      )}
    </div>
  );
}
