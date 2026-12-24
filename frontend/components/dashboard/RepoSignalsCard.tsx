"use client";

import { RepoSignals } from "@/shared/types";
import { ShieldCheck, CheckCircle2, XCircle, Star, GitFork, Code2 } from "lucide-react";

export function RepoSignalsCard({ signals }: { signals: RepoSignals | null }) {
  if (!signals) {
    return (
      <div className="glass-card rounded-xl p-8 text-center space-y-2">
        <ShieldCheck className="w-7 h-7 text-primary mx-auto opacity-70" />
        <p className="font-bold text-ink text-[15px]">Objective Code Quality Signals</p>
        <p className="text-[13px] text-body">
          Sync your GitHub repo to scan README, tests, CI workflows, license, TypeScript ratio, and commits.
        </p>
      </div>
    );
  }

  const checks = [
    { label: "README.md present", pass: signals.hasReadme },
    { label: "Automated tests found", pass: signals.hasTests },
    { label: "GitHub Actions CI workflow", pass: signals.hasCI },
    { label: "Open-source license", pass: signals.hasLicense },
  ];

  return (
    <div className="glass-card rounded-xl p-6 space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="inline-flex items-center gap-2 font-bold text-ink text-[15px]">
            <ShieldCheck className="w-4 h-4 text-primary" />
            Objective Repo Signals
          </h3>
          <p className="text-[12px] text-mute mt-0.5">
            Fetched directly from GitHub API to keep scoring grounded.
          </p>
        </div>
        <div className="text-right">
          <div className="font-mono text-2xl font-extrabold text-primary">
            {signals.qualityScore}
          </div>
          <div className="font-mono text-[10px] text-mute uppercase">Quality /100</div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {checks.map((c) => (
          <div
            key={c.label}
            className={`rounded-lg border px-3.5 py-2.5 flex items-center gap-2 text-[13px] font-medium ${
              c.pass
                ? "bg-[#e8f8ee] border-[#b4e8c6] text-primary"
                : "bg-surface-soft border-hairline text-mute"
            }`}
          >
            {c.pass ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{c.label}</span>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-hairline font-mono text-[12px] text-charcoal">
        <span className="inline-flex items-center gap-1">
          <Code2 className="w-3.5 h-3.5 text-primary" />
          {signals.primaryLanguage} ({signals.typescriptRatio}% TS)
        </span>
        <span>{signals.commitCount} recent commits</span>
        <span>{signals.fileCount} files</span>
        <span className="inline-flex items-center gap-1">
          <Star className="w-3.5 h-3.5 text-amber-500" /> {signals.stars}
        </span>
        <span className="inline-flex items-center gap-1">
          <GitFork className="w-3.5 h-3.5 text-mute" /> {signals.forks}
        </span>
      </div>
    </div>
  );
}
