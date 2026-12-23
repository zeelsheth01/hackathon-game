"use client";

import { motion } from "framer-motion";
import { BrainCircuit, GitPullRequest, Trophy, Layers } from "lucide-react";

const features = [
  {
    icon: Layers,
    title: "Curated Tech Stack Arena",
    description:
      "Select your frontend, backend, and database loadout—or randomize—and receive a challenge tailored to your stack.",
  },
  {
    icon: BrainCircuit,
    title: "AI Judge Evaluation",
    description:
      "Automated virtual judges powered by Google Gemini 2.5 inspect your code diffs for innovation, execution, and clean design.",
  },
  {
    icon: GitPullRequest,
    title: "Live GitHub Repo Sync",
    description:
      "Connect any public repository and re-evaluate whenever you push fresh commits. Track every score jump live.",
  },
  {
    icon: Trophy,
    title: "Global Leaderboard",
    description:
      "Earn up to 500 points across Innovation, Execution, Design, Pitch, and Bonus objectives to claim the #1 rank.",
  },
];

export function ArchitectureShowcase() {
  return (
    <section id="features" className="py-20 sm:py-24 px-4 sm:px-6 bg-surface border-b border-hairline">
      <div className="max-w-6xl mx-auto">
        <div className="max-w-2xl mb-12 space-y-2.5">
          <div className="font-mono text-[12px] font-bold uppercase tracking-widest text-primary">
            {"// Built for Developers"}
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
            It&apos;s not a slideshow. It&apos;s a coding arena.
          </h2>
          <p className="text-body text-[16px] leading-relaxed">
            Everything you need to practice rapid engineering, ship under
            constraints, and earn objective AI feedback.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {features.map((feature, idx) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.06 }}
                className="group glass-card glass-card-hover rounded-xl p-7"
              >
                <div className="w-11 h-11 rounded-lg bg-[#e8f8ee] border border-[#b4e8c6] text-primary flex items-center justify-center mb-5 group-hover:bg-primary group-hover:text-white group-hover:border-primary transition-colors">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-[19px] font-bold text-ink mb-2">
                  {feature.title}
                </h3>
                <p className="text-body text-[15px] leading-relaxed">
                  {feature.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
