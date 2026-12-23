"use client";

import { motion } from "framer-motion";
import { Radio } from "lucide-react";

export function LiveTicker({ initialRuns }: { initialRuns: string[] }) {
  const items =
    initialRuns.length > 0
      ? initialRuns
      : [
          "Arena live — submit your GitHub project to claim Rank #1",
          "Gemini AI Judge Panel ready for code diff evaluation",
          "Choose your stack and beat the hackathon rubric",
        ];

  return (
    <div className="w-full bg-surface-dark border-y border-[#1e293b] py-3 overflow-hidden flex items-center relative z-20">
      <div className="px-4 sm:px-6 font-mono font-bold text-[#00ea64] text-[12px] uppercase tracking-widest border-r border-[#243041] shrink-0 z-10 flex items-center gap-2 bg-surface-dark">
        <Radio className="w-3.5 h-3.5 animate-pulse" />
        Live Runs
      </div>

      <div className="flex-1 overflow-hidden relative flex">
        <motion.div
          animate={{ x: ["0%", "-50%"] }}
          transition={{ repeat: Infinity, ease: "linear", duration: 35 }}
          className="flex whitespace-nowrap"
        >
          {[...items, ...items, ...items, ...items].map((run, i) => (
            <span
              key={i}
              className="mx-8 text-[#d1dce8] text-[13px] font-mono inline-flex items-center gap-3"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#00ea64]" />
              {run}
            </span>
          ))}
        </motion.div>
      </div>
    </div>
  );
}
