"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useGameStore } from "@/frontend/store";
import { Problem } from "@/shared/types";
import { motion } from "framer-motion";
import {
  Loader2,
  RefreshCw,
  Trophy,
  Star,
  Lightbulb,
  PenTool,
  Rocket,
  MessageSquare,
  GitBranch,
  Sparkles,
  AlertCircle,
  ExternalLink,
} from "lucide-react";

export default function GameDashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const {
    selectedProblem,
    setSelectedProblem,
    score,
    updateScore,
    scoreEvaluation,
    setScoreEvaluation,
    linkedRepoName,
    setLinkedRepoName,
  } = useGameStore();

  const [isScoring, setIsScoring] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const userId = (session?.user as { id?: string } | undefined)?.id;

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin");
    }
  }, [status, router]);

  // Restore saved problem statement, linked repository, and feedback from MongoDB Atlas
  useEffect(() => {
    if (status !== "authenticated") return;
    if (selectedProblem && linkedRepoName) return;

    const loadSession = async () => {
      try {
        setIsCheckingSession(true);
        const res = await fetch("/api/active-challenge", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        const saved = data.session;
        if (saved?.problem?.title && !selectedProblem) {
          setSelectedProblem(saved.problem as Problem);
        }
        if (saved?.githubRepoName && !linkedRepoName) {
          setLinkedRepoName(saved.githubRepoName);
        }
        if (saved?.analysisResult && !scoreEvaluation) {
          setScoreEvaluation({
            feedback: saved.analysisResult,
            modifiers: {
              innovation: 0,
              execution: 0,
              design: 0,
              pitch: 0,
            },
          });
        }
      } catch (err) {
        console.warn("Could not restore active session:", err);
      } finally {
        setIsCheckingSession(false);
      }
    };

    loadSession();
  }, [
    status,
    selectedProblem,
    linkedRepoName,
    scoreEvaluation,
    setSelectedProblem,
    setLinkedRepoName,
    setScoreEvaluation,
  ]);

  const handleSyncAndScore = async () => {
    if (!userId) {
      setError("Please sign in again to score your repository.");
      return;
    }

    if (!linkedRepoName) {
      router.push("/import");
      return;
    }

    try {
      setIsScoring(true);
      setError(null);

      const res = await fetch("/api/game/score", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": userId,
        },
        body: JSON.stringify({
          userId,
          problem: selectedProblem || {
            title: `GitHub Project: ${linkedRepoName}`,
            description: "Evaluate this public GitHub repository for hackathon quality.",
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to score repository.");
      }

      updateScore(data.score);
      setScoreEvaluation({
        feedback: data.feedback,
        modifiers: data.score,
      });
    } catch (err: unknown) {
      console.error(err);
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsScoring(false);
    }
  };

  if (status === "loading" || isCheckingSession) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-surface">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  const activeProblem = selectedProblem || {
    title: linkedRepoName ? `Project: ${linkedRepoName}` : "No Active Challenge",
    description: linkedRepoName
      ? "Sync your latest commits from GitHub to receive an AI evaluation across all 5 rubric categories."
      : "Link a public GitHub repository to start getting evaluated by the AI judges.",
  };

  const totalScore =
    (score.innovation || 0) +
    (score.execution || 0) +
    (score.design || 0) +
    (score.pitch || 0) +
    (score.bonus || 0);
  const percent = Math.min(100, Math.round((totalScore / 500) * 100));

  const categories = [
    {
      label: "Innovation",
      desc: "Creativity and originality of the approach.",
      value: score.innovation || 0,
      icon: Lightbulb,
    },
    {
      label: "Execution",
      desc: "Code quality, stability, and working features.",
      value: score.execution || 0,
      icon: Rocket,
    },
    {
      label: "Design",
      desc: "System architecture, polish, and UX/UI craft.",
      value: score.design || 0,
      icon: PenTool,
    },
    {
      label: "Story & Pitch",
      desc: "Commit clarity, docs, and technical storytelling.",
      value: score.pitch || 0,
      icon: Star,
    },
    {
      label: "Bonus Objectives",
      desc: "Extra points awarded for stretch goals.",
      value: score.bonus || 0,
      icon: Sparkles,
    },
  ];

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-surface">
      {/* Dark Navy Dashboard Header */}
      <div className="bg-surface-dark border-b border-[#1e293b] py-8 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-1">
            <div className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#00ea64]">
              {"// Live Evaluation Hub"}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Hackathon Dashboard
            </h1>
            <p className="text-[#9aa7b8] text-[14px]">
              Push commits to GitHub, then sync below to let Gemini grade your
              submission.
            </p>
          </div>

          <div className="flex items-center gap-4 bg-[#141c28] border border-[#243041] rounded-xl px-6 py-4 w-full md:w-auto">
            <div className="w-12 h-12 rounded-lg bg-[#00ea64]/15 border border-[#00ea64]/35 flex items-center justify-center shrink-0">
              <Trophy className="w-6 h-6 text-[#00ea64]" />
            </div>
            <div className="flex-1 min-w-[150px]">
              <div className="text-[11px] font-mono text-[#8a9bb0] uppercase tracking-widest">
                Total Score
              </div>
              <div className="text-3xl font-extrabold font-mono text-white leading-tight">
                {totalScore}{" "}
                <span className="text-[14px] text-[#8a9bb0] font-normal">
                  / 500
                </span>
              </div>
              <div className="mt-2 h-2 w-full rounded-full bg-[#090e16] overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${percent}%` }}
                  transition={{ duration: 0.7 }}
                  className="h-full rounded-full bg-[#00ea64]"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Challenge & Actions */}
          <div className="lg:col-span-4 space-y-5">
            <div className="glass-card rounded-xl p-6 space-y-5">
              <div>
                <div className="text-[11px] font-mono font-bold text-mute uppercase tracking-widest mb-2">
                  Active Challenge
                </div>
                <h2 className="text-xl font-bold text-ink mb-2">
                  {activeProblem.title}
                </h2>
                <p className="text-[14px] text-body leading-relaxed">
                  {activeProblem.description}
                </p>
              </div>

              {linkedRepoName ? (
                <div className="rounded-lg bg-surface-soft border border-hairline p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <GitBranch className="w-4 h-4 text-primary shrink-0" />
                      <div className="min-w-0">
                        <span className="text-[10px] font-mono uppercase tracking-widest text-mute block">
                          Linked Repo
                        </span>
                        <a
                          href={`https://github.com/${linkedRepoName}`}
                          target="_blank"
                          rel="noreferrer"
                          className="font-mono text-[13px] text-ink font-semibold hover:text-primary inline-flex items-center gap-1 truncate max-w-full"
                        >
                          {linkedRepoName}
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      </div>
                    </div>
                  </div>
                  <Link
                    href="/import"
                    className="text-[12px] font-semibold text-primary hover:underline inline-block"
                  >
                    Change repository
                  </Link>
                </div>
              ) : (
                <Link
                  href="/import"
                  className="btn-primary-glow w-full py-2.5 rounded-md text-[14px] font-semibold flex items-center justify-center gap-2"
                >
                  <GitBranch className="w-4 h-4" />
                  Import GitHub Repo
                </Link>
              )}

              {linkedRepoName && (
                <button
                  onClick={handleSyncAndScore}
                  disabled={isScoring}
                  className="btn-primary-glow w-full py-3 rounded-md text-[14px] font-semibold flex items-center justify-center gap-2 disabled:opacity-55 cursor-pointer"
                >
                  {isScoring ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Evaluating code...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="w-4 h-4" /> Sync &amp; Score from GitHub
                    </>
                  )}
                </button>
              )}

              {error && (
                <div className="flex items-start gap-2 rounded-md bg-red-50 border border-red-200 p-3 text-[12px] text-danger">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}
            </div>

            {scoreEvaluation && (
              <div className="glass-card rounded-xl p-6 border-l-4 border-l-primary space-y-2.5">
                <h3 className="text-[11px] font-mono font-bold text-primary uppercase tracking-widest flex items-center gap-2">
                  <MessageSquare className="w-4 h-4" /> Judge&apos;s Feedback
                </h3>
                <p className="text-charcoal leading-relaxed text-[14px] italic">
                  &ldquo;{scoreEvaluation.feedback}&rdquo;
                </p>
              </div>
            )}
          </div>

          {/* Right Column: Score Breakdown */}
          <div className="lg:col-span-8 space-y-4">
            <h2 className="text-[18px] font-bold text-ink">Score Breakdown</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {categories.map((cat, idx) => {
                const Icon = cat.icon;
                const widthPct = Math.min(100, Math.max(0, cat.value));
                return (
                  <motion.div
                    key={cat.label}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className={`glass-card glass-card-hover rounded-xl p-6 flex flex-col justify-between gap-4 ${
                      idx === categories.length - 1 ? "sm:col-span-2" : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="w-10 h-10 rounded-lg bg-[#e8f8ee] border border-[#b4e8c6] text-primary flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="text-right">
                        <span className="font-mono text-3xl font-extrabold text-ink">
                          {cat.value}
                        </span>
                        <span className="font-mono text-[12px] text-mute ml-1">
                          /100
                        </span>
                      </div>
                    </div>

                    <div>
                      <h3 className="font-bold text-ink text-[15px]">
                        {cat.label}
                      </h3>
                      <p className="text-[13px] text-mute mt-0.5">{cat.desc}</p>
                      <div className="mt-3 h-2 rounded-full bg-surface-elevated overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${widthPct}%` }}
                          transition={{ duration: 0.65, delay: 0.1 + idx * 0.04 }}
                          className="h-full rounded-full bg-primary"
                        />
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
