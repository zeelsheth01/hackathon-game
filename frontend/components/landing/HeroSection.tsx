"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Trophy, CheckCircle2, Cpu, ShieldCheck, Sparkles } from "lucide-react";
import { InteractiveTerminal } from "@/frontend/components/landing/InteractiveTerminal";

const stats = [
  { label: "Judging Criteria", value: "5", icon: Cpu },
  { label: "Max Score", value: "500 pts", icon: Trophy },
  { label: "AI Judge Engine", value: "Gemini 2.5", icon: Sparkles },
  { label: "Verification", value: "GitHub Live", icon: ShieldCheck },
];

export function HeroSection() {
  return (
    <section className="relative overflow-hidden border-b border-hairline bg-white">
      {/* Subtle HackerRank Mint Top Wash */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px]"
        style={{
          background:
            "radial-gradient(ellipse 70% 80% at 80% 0%, rgba(0, 234, 100, 0.12) 0%, transparent 65%), radial-gradient(ellipse 60% 70% at 10% 0%, rgba(6, 137, 50, 0.06) 0%, transparent 65%)",
        }}
      />

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-20 md:pt-20 md:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Copy Column */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#e8f8ee] border border-[#b4e8c6] text-[12px] font-semibold text-primary">
              <CheckCircle2 className="w-3.5 h-3.5" />
              AI-Judged Hackathon Platform
            </div>

            <h1 className="text-4xl sm:text-5xl md:text-[54px] font-extrabold leading-[1.1] tracking-tight text-ink">
              Skills speak louder than slides.{" "}
              <span className="text-primary">Prove it in code.</span>
            </h1>

            <p className="text-[16px] sm:text-[17px] text-body leading-relaxed max-w-xl">
              Join a real-world hackathon simulation built for developers. Pick
              your tech stack, receive a challenge directive, push live commits
              to GitHub, and get graded instantly by Gemini AI judges.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/auth/signin?tab=register"
                className="btn-primary-glow inline-flex items-center gap-2 px-6 py-3 rounded-md text-[15px] font-semibold"
              >
                Start Competing
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/leaderboard"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-md text-[15px] font-semibold text-ink bg-white hover:bg-surface border border-hairline-strong transition-colors"
              >
                <Trophy className="w-4 h-4 text-primary" />
                View Leaderboard
              </Link>
            </div>

            {/* Clean Stats Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-hairline">
              {stats.map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="space-y-0.5">
                    <div className="flex items-center gap-1.5 text-ink font-bold text-[17px] font-mono">
                      <Icon className="w-3.5 h-3.5 text-primary shrink-0" />
                      {stat.value}
                    </div>
                    <div className="text-[12px] text-mute">{stat.label}</div>
                  </div>
                );
              })}
            </div>
          </motion.div>

          {/* Right Dark HackerRank IDE Window */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08 }}
            className="lg:col-span-6"
          >
            <InteractiveTerminal />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
