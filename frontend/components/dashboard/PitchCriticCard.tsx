"use client";

import { useState } from "react";
import { PitchDraft } from "@/shared/types";
import { Mic, FileText, Copy, Check, ListChecks } from "lucide-react";

export function PitchCriticCard({ pitchDraft }: { pitchDraft: PitchDraft | null }) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  if (!pitchDraft) {
    return (
      <div className="glass-card rounded-xl p-8 text-center space-y-2">
        <Mic className="w-7 h-7 text-primary mx-auto opacity-70" />
        <p className="font-bold text-ink text-[15px]">AI Pitch &amp; README Critic</p>
        <p className="text-[13px] text-body">
          Sync your repo to generate a 30-second elevator pitch, README critique, and Devpost bullets.
        </p>
      </div>
    );
  }

  return (
    <div className="glass-card rounded-xl p-6 space-y-5">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="inline-flex items-center gap-2 text-[13px] font-bold text-ink">
            <Mic className="w-4 h-4 text-primary" />
            30-Second Elevator Pitch
          </h3>
          <button
            type="button"
            onClick={() => copyText("pitch", pitchDraft.elevatorPitch)}
            className="inline-flex items-center gap-1 text-[12px] font-semibold text-primary hover:underline cursor-pointer"
          >
            {copiedKey === "pitch" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedKey === "pitch" ? "Copied" : "Copy"}
          </button>
        </div>
        <p className="text-[14px] text-charcoal leading-relaxed bg-surface-soft border border-hairline rounded-lg p-3.5 italic">
          &ldquo;{pitchDraft.elevatorPitch}&rdquo;
        </p>
      </div>

      <div className="space-y-1.5">
        <h3 className="inline-flex items-center gap-2 text-[13px] font-bold text-ink">
          <FileText className="w-4 h-4 text-warning" />
          README Critic
        </h3>
        <p className="text-[13px] text-body leading-relaxed">
          {pitchDraft.readmeCritique}
        </p>
      </div>

      {pitchDraft.devpostBullets?.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="inline-flex items-center gap-2 text-[13px] font-bold text-ink">
              <ListChecks className="w-4 h-4 text-primary" />
              Devpost Submission Bullets
            </h3>
            <button
              type="button"
              onClick={() =>
                copyText(
                  "bullets",
                  pitchDraft.devpostBullets.map((b) => `- ${b}`).join("\n")
                )
              }
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-primary hover:underline cursor-pointer"
            >
              {copiedKey === "bullets" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedKey === "bullets" ? "Copied" : "Copy All"}
            </button>
          </div>
          <ul className="space-y-1.5 text-[13px] text-charcoal">
            {pitchDraft.devpostBullets.map((b, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-primary mt-2 shrink-0" />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
