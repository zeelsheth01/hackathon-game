"use client";

import { JudgeVerdict } from "@/shared/types";
import { Cpu, Briefcase, Flame } from "lucide-react";

const PERSONA_STYLE = {
  architect: {
    icon: Cpu,
    badge: "bg-blue-50 text-blue-700 border-blue-200",
    header: "bg-[#0d141e] text-white",
    accent: "text-[#60a5fa]",
  },
  vc: {
    icon: Briefcase,
    badge: "bg-[#e8f8ee] text-primary border-[#b4e8c6]",
    header: "bg-[#0d141e] text-white",
    accent: "text-[#00ea64]",
  },
  reviewer: {
    icon: Flame,
    badge: "bg-amber-50 text-amber-800 border-amber-200",
    header: "bg-[#0d141e] text-white",
    accent: "text-[#fbbf24]",
  },
};

export function JudgePanel({ judges }: { judges: JudgeVerdict[] }) {
  if (!judges || judges.length === 0) {
    return (
      <div className="glass-card rounded-xl p-10 text-center space-y-2">
        <p className="font-bold text-ink text-[16px]">3-Judge Panel Standing By</p>
        <p className="text-[14px] text-body">
          Click <strong>Sync &amp; Score from GitHub</strong> to hear verdicts from the
          Principal Architect, VC Judge, and Senior Code Reviewer.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {judges.map((judge) => {
        const style = PERSONA_STYLE[judge.persona] || PERSONA_STYLE.architect;
        const Icon = style.icon;
        return (
          <div key={judge.id} className="glass-card rounded-xl overflow-hidden flex flex-col">
            <div className={`${style.header} p-4 flex items-center justify-between gap-3`}>
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                  <Icon className={`w-4.5 h-4.5 ${style.accent}`} />
                </div>
                <div className="min-w-0">
                  <div className="font-bold text-[14px] text-white truncate">
                    {judge.name}
                  </div>
                  <div className="text-[11px] text-[#9aa7b8] truncate">
                    {judge.role}
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className={`font-mono text-xl font-extrabold ${style.accent}`}>
                  {judge.score}
                </div>
                <div className="text-[10px] font-mono text-[#8a9bb0]">/100</div>
              </div>
            </div>

            <div className="p-4 flex-1 flex flex-col justify-between gap-3 bg-white">
              <p className="text-[13px] text-charcoal leading-relaxed italic">
                &ldquo;{judge.verdict}&rdquo;
              </p>
              {judge.highlight && (
                <span
                  className={`self-start px-2.5 py-0.5 rounded border text-[11px] font-mono font-semibold ${style.badge}`}
                >
                  {judge.highlight}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
