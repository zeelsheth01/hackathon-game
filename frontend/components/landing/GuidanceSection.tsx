"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, UserCheck, Wrench, GitCommitHorizontal, Award } from "lucide-react";

const steps = [
  {
    step: "01",
    title: "Create Hacker ID",
    description:
      "Sign up in seconds and claim your unique HACK-XXXX profile with a custom avatar.",
    icon: UserCheck,
  },
  {
    step: "02",
    title: "Pick Stack & Pace",
    description:
      "Choose your technologies and set your pace: Sprint, Balanced, or Chill.",
    icon: Wrench,
  },
  {
    step: "03",
    title: "Link GitHub & Ship",
    description:
      "Connect your public repo so our judge engine can inspect your latest commits and diffs.",
    icon: GitCommitHorizontal,
  },
  {
    step: "04",
    title: "Get Scored & Rank Up",
    description:
      "Receive a 5-category rubric breakdown with detailed feedback and climb the leaderboard.",
    icon: Award,
  },
];

export function GuidanceSection() {
  return (
    <section id="guidance" className="py-20 sm:py-24 px-4 sm:px-6 bg-white">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl space-y-2.5">
            <div className="font-mono text-[12px] font-bold uppercase tracking-widest text-primary">
              {"// How It Works"}
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
              Four steps from setup to submission
            </h2>
          </div>
          <Link
            href="/auth/signin"
            className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-primary hover:text-primary-hover transition-colors group shrink-0"
          >
            Start your run
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={step.step}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.06 }}
                className="glass-card glass-card-hover rounded-xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <span className="font-mono text-2xl font-extrabold text-primary">
                      {step.step}
                    </span>
                    <div className="w-9 h-9 rounded-lg bg-surface border border-hairline flex items-center justify-center text-ink">
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>
                  <h3 className="font-bold text-ink text-[17px] mb-2">
                    {step.title}
                  </h3>
                  <p className="text-body text-[14px] leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* High-contrast Dark Navy HackerRank CTA Banner */}
        <div className="mt-16 rounded-2xl bg-surface-dark border border-[#243041] p-8 sm:p-12 relative overflow-hidden shadow-xl">
          <div
            className="pointer-events-none absolute right-0 top-0 bottom-0 w-1/2 opacity-20"
            style={{
              background:
                "radial-gradient(circle at 80% 50%, #00ea64 0%, transparent 65%)",
            }}
          />
          <div className="relative flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-widest text-[#00ea64]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#00ea64]" />
                Ready to compete
              </div>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
                Show off your engineering instincts.
              </h3>
              <p className="text-[#b3c0cf] text-[15px]">
                Create your Hacker ID, link a public GitHub repository, and get
                graded by Gemini AI in seconds.
              </p>
            </div>
            <Link
              href="/auth/signin?tab=register"
              className="btn-hr-neon inline-flex items-center gap-2 px-7 py-3.5 rounded-md text-[15px] shrink-0"
            >
              Create Free Account
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
