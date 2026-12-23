"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { CheckCircle2, GitBranch, Play, Sparkles } from "lucide-react";

const codeLines = [
  { num: 1, content: "const evaluation = await judge.evaluate({", tone: "text-[#e2e8f0]" },
  { num: 2, content: "  repo: 'github.com/hacker/incident-radar',", tone: "text-[#00ea64]" },
  { num: 3, content: "  stack: ['Next.js', 'Express', 'MongoDB'],", tone: "text-[#93c5fd]" },
  { num: 4, content: "  pace: 'SPRINT',", tone: "text-[#fbbf24]" },
  { num: 5, content: "});", tone: "text-[#e2e8f0]" },
];

const testCases = [
  { label: "Innovation", value: 92 },
  { label: "Execution", value: 88 },
  { label: "Design & UX", value: 95 },
  { label: "Story & Pitch", value: 84 },
];

export function InteractiveTerminal() {
  const [activeTab, setActiveTab] = useState<"editor" | "results">("editor");

  return (
    <div className="hr-ide-card rounded-xl overflow-hidden">
      {/* Dark IDE Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#141c28] border-b border-[#243041]">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#ef4444]/85" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#f59e0b]/85" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#00ea64]" />
        </div>

        <div className="flex items-center gap-1 bg-[#0d141e] p-0.5 rounded-md border border-[#243041]">
          <button
            type="button"
            onClick={() => setActiveTab("editor")}
            className={`px-3 py-1 rounded text-[11px] font-mono font-medium transition-colors cursor-pointer ${
              activeTab === "editor"
                ? "bg-[#1f2b3c] text-[#00ea64]"
                : "text-[#8a9bb0] hover:text-white"
            }`}
          >
            solution.ts
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("results")}
            className={`px-3 py-1 rounded text-[11px] font-mono font-medium transition-colors cursor-pointer ${
              activeTab === "results"
                ? "bg-[#1f2b3c] text-[#00ea64]"
                : "text-[#8a9bb0] hover:text-white"
            }`}
          >
            verdict.log
          </button>
        </div>

        <div className="hidden sm:flex items-center gap-1.5 font-mono text-[11px] text-[#00ea64]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#00ea64] animate-pulse" />
          Online
        </div>
      </div>

      {/* Body */}
      <div className="p-5 sm:p-6 min-h-[340px] flex flex-col justify-between gap-5">
        {activeTab === "editor" ? (
          <>
            <div className="space-y-4">
              <div className="flex items-center justify-between text-[12px] font-mono text-[#8a9bb0]">
                <span className="inline-flex items-center gap-1.5">
                  <GitBranch className="w-3.5 h-3.5 text-[#00ea64]" />
                  main · latest commit
                </span>
                <span className="px-2 py-0.5 rounded bg-[#00ea64]/12 text-[#00ea64] border border-[#00ea64]/30 text-[11px]">
                  All Checks Passed
                </span>
              </div>

              <div className="rounded-lg bg-[#090e16] border border-[#1e293b] p-4 font-mono text-[13px] space-y-2 overflow-x-auto">
                {codeLines.map((line, i) => (
                  <motion.div
                    key={line.num}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 + i * 0.08 }}
                    className="flex items-center gap-4 whitespace-nowrap"
                  >
                    <span className="text-[#4a5a6e] select-none w-4 text-right text-[12px]">
                      {line.num}
                    </span>
                    <span className={line.tone}>{line.content}</span>
                  </motion.div>
                ))}
                <div className="flex items-center gap-4 pt-1">
                  <span className="text-[#4a5a6e] w-4 text-right text-[12px]">6</span>
                  <span className="inline-block w-2 h-4 bg-[#00ea64] animate-pulse" />
                </div>
              </div>
            </div>

            {/* Bottom Run Bar (Iconic HackerRank Test Runner feel) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-[#1e293b]">
              <div className="flex items-center gap-2 text-[13px] font-mono text-[#00ea64]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>4/4 rubric suites passed</span>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("results")}
                className="btn-hr-neon inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md text-[13px] cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Run AI Judge
              </button>
            </div>
          </>
        ) : (
          <div className="space-y-5 flex-1 flex flex-col justify-center">
            <div className="flex items-center justify-between pb-3 border-b border-[#1e293b]">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-widest text-[#8a9bb0]">
                  Submission Score
                </div>
                <div className="text-3xl font-extrabold font-mono text-white mt-0.5">
                  447 <span className="text-[14px] text-[#8a9bb0] font-normal">/ 500</span>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#00ea64]/15 border border-[#00ea64]/40 text-[#00ea64] text-[12px] font-mono font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Accepted
              </span>
            </div>

            <div className="space-y-3">
              {testCases.map((tc, idx) => (
                <div key={tc.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="text-[#cbd5e1] font-medium flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#00ea64]" />
                      {tc.label}
                    </span>
                    <span className="font-mono font-bold text-[#00ea64]">
                      {tc.value}/100
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#1a2433] overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${tc.value}%` }}
                      transition={{ duration: 0.65, delay: idx * 0.08 }}
                      className="h-full rounded-full bg-[#00ea64]"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-lg bg-[#141c28] border border-[#243041] p-3.5 flex items-start gap-2.5 text-[13px] text-[#cbd5e1]">
              <Sparkles className="w-4 h-4 text-[#00ea64] shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                &ldquo;Clean architecture, responsive UX, and clear commit history.
                Passed all sprint constraints with bonus points.&rdquo;
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
