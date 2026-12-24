"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useGameStore } from "@/frontend/store";
import { GamePhase, Pace, Problem } from "@/shared/types";
import {
  Loader2,
  ArrowRight,
  Shuffle,
  Plus,
  Flame,
  Scale,
  Coffee,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  BookmarkCheck,
  RotateCcw,
} from "lucide-react";

const POPULAR_TECH = [
  "Next.js",
  "React",
  "Vue",
  "TailwindCSS",
  "Node.js",
  "Python",
  "Go",
  "Rust",
  "MongoDB",
  "PostgreSQL",
  "Redis",
  "Supabase",
];

const PACE_OPTIONS: {
  type: Pace;
  title: string;
  desc: string;
  icon: typeof Flame;
}[] = [
  { type: "HIGH", title: "Sprint", desc: "Hard · 24h", icon: Flame },
  { type: "MEDIUM", title: "Balanced", desc: "Medium · Weekend", icon: Scale },
  { type: "LOW", title: "Chill", desc: "Easy · Evening", icon: Coffee },
];

export default function GameSetupPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const {
    selectedTech,
    addSelectedTech,
    removeSelectedTech,
    pace,
    setPace,
    selectedProblem,
    setSelectedProblem,
    linkedRepoName,
    setLinkedRepoName,
    setPlayerProfile,
    setPhase,
  } = useGameStore();

  const [techInput, setTechInput] = useState("");
  const [selectedPace, setSelectedPace] = useState<Pace>(pace || "MEDIUM");
  const [isCheckingSaved, setIsCheckingSaved] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [showChallenge, setShowChallenge] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin");
    }
  }, [status, router]);

  // Restore saved problem statement from MongoDB Atlas whenever the user returns
  useEffect(() => {
    if (status !== "authenticated") return;

    let cancelled = false;
    const restoreChallenge = async () => {
      try {
        const res = await fetch("/api/active-challenge", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;

        const saved = data.session;
        if (saved?.problem?.title) {
          setSelectedProblem(saved.problem as Problem);
          if (saved.pace === "HIGH" || saved.pace === "MEDIUM" || saved.pace === "LOW") {
            setPace(saved.pace);
            setSelectedPace(saved.pace);
          }
          if (typeof saved.stack === "string" && saved.stack !== "General" && saved.stack !== "Unknown") {
            saved.stack
              .split(",")
              .map((s: string) => s.trim())
              .filter(Boolean)
              .forEach((t: string) => addSelectedTech(t));
          }
          if (saved.githubRepoName) {
            setLinkedRepoName(saved.githubRepoName);
          }
          setPhase(GamePhase.PROBLEM_REVEAL);
          setShowChallenge(true);
        }
      } catch (err) {
        console.warn("Could not restore saved challenge:", err);
      } finally {
        if (!cancelled) setIsCheckingSaved(false);
      }
    };

    restoreChallenge();
    return () => {
      cancelled = true;
    };
  }, [status, addSelectedTech, setLinkedRepoName, setPace, setPhase, setSelectedProblem]);

  if (status === "loading" || isCheckingSaved) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-surface">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  const hackerId =
    (session?.user as { hackerId?: string } | undefined)?.hackerId || "HACK";
  const displayName =
    session?.user?.name || session?.user?.email?.split("@")[0] || hackerId;

  const toggleTech = (tech: string) => {
    if (selectedTech.includes(tech)) {
      removeSelectedTech(tech);
    } else {
      addSelectedTech(tech);
    }
  };

  const handleAddCustomTech = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = techInput.trim();
    if (trimmed && !selectedTech.includes(trimmed)) {
      addSelectedTech(trimmed);
    }
    setTechInput("");
  };

  const handleRandomTech = () => {
    const shuffled = [...POPULAR_TECH].sort(() => Math.random() - 0.5).slice(0, 3);
    shuffled.forEach((t) => {
      if (!selectedTech.includes(t)) addSelectedTech(t);
    });
  };

  const generateProblem = async (targetPace: Pace = selectedPace) => {
    try {
      setError(null);
      setConfirmReset(false);
      setIsLoading(true);
      setPace(targetPace);
      setPlayerProfile({
        id: (session?.user as { id?: string } | undefined)?.id || "guest",
        handle: displayName,
        title: "Developer",
        avatarBg: hackerId,
      });

      const res = await fetch("/api/generate-problem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tech: selectedTech,
          pace: targetPace,
        }),
      });

      if (!res.ok) throw new Error("Failed to generate challenge.");
      const problem: Problem = await res.json();

      // Persist selected problem to MongoDB Atlas so it survives logouts/reloads
      await fetch("/api/active-challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          problem,
          stack: selectedTech,
          pace: targetPace,
        }),
      });

      setSelectedProblem(problem);
      setPhase(GamePhase.PROBLEM_REVEAL);
      setShowChallenge(true);
    } catch (err) {
      console.error(err);
      setError("Could not generate a challenge. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartNewChallenge = async () => {
    try {
      setIsResetting(true);
      setError(null);
      await fetch("/api/active-challenge", { method: "DELETE" });
      setSelectedProblem(null);
      setShowChallenge(false);
      setConfirmReset(false);
    } catch {
      setError("Could not reset your saved challenge. Please try again.");
    } finally {
      setIsResetting(false);
    }
  };

  const customTech = selectedTech.filter((t) => !POPULAR_TECH.includes(t));

  return (
    <main className="min-h-[calc(100vh-4rem)] w-full bg-surface py-10 px-4 sm:px-6 flex items-center justify-center">
      <div className="max-w-xl w-full space-y-5">
        {!showChallenge || !selectedProblem ? (
          <div className="glass-card rounded-xl p-7 sm:p-8 shadow-sm space-y-7">
            {/* Simple Header */}
            <div className="flex items-center justify-between gap-4 pb-5 border-b border-hairline">
              <div>
                <h1 className="text-2xl font-extrabold text-ink">Quick Setup</h1>
                <p className="text-[14px] text-body mt-0.5">
                  Pick your stack and pace to get a challenge.
                </p>
              </div>
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-md bg-surface-soft border border-hairline shrink-0">
                <span className="w-2 h-2 rounded-full bg-primary" />
                <span className="font-mono text-[12px] font-semibold text-ink">
                  {hackerId}
                </span>
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2.5 bg-red-50 border border-red-200 rounded-md p-3.5 text-[13px] text-danger">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* 1. Tech Stack */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-[13px] font-bold text-ink">
                  1. Tech Stack
                </label>
                <button
                  type="button"
                  onClick={handleRandomTech}
                  className="inline-flex items-center gap-1 text-[12px] font-semibold text-primary hover:underline cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  Random
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {[...POPULAR_TECH, ...customTech].map((tech) => {
                  const active = selectedTech.includes(tech);
                  return (
                    <button
                      key={tech}
                      type="button"
                      onClick={() => toggleTech(tech)}
                      className={`px-3 py-1.5 rounded-md text-[13px] font-medium border transition-all cursor-pointer ${
                        active
                          ? "bg-surface-dark border-surface-dark text-[#00ea64]"
                          : "bg-white border-hairline-strong text-charcoal hover:border-primary hover:text-primary"
                      }`}
                    >
                      {tech}
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleAddCustomTech} className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={techInput}
                  onChange={(e) => setTechInput(e.target.value)}
                  placeholder="Add custom tech..."
                  className="flex-1 bg-surface-soft text-ink border border-hairline-strong rounded-md py-2 px-3 text-[14px] placeholder:text-stone focus:bg-white focus:border-primary focus:outline-none transition-all"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-md border border-hairline-strong bg-white hover:border-primary hover:text-primary text-ink text-[13px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add
                </button>
              </form>
            </div>

            {/* 2. Pace */}
            <div className="space-y-3">
              <label className="text-[13px] font-bold text-ink block">
                2. Pace
              </label>
              <div className="grid grid-cols-3 gap-2.5">
                {PACE_OPTIONS.map((p) => {
                  const Icon = p.icon;
                  const active = selectedPace === p.type;
                  return (
                    <button
                      key={p.type}
                      type="button"
                      onClick={() => setSelectedPace(p.type)}
                      className={`rounded-lg border p-3.5 text-center transition-all cursor-pointer ${
                        active
                          ? "bg-[#e8f8ee] border-primary text-primary ring-1 ring-primary"
                          : "bg-white border-hairline-strong text-charcoal hover:border-primary"
                      }`}
                    >
                      <Icon className="w-4 h-4 mx-auto mb-1.5" />
                      <div className="font-bold text-[14px]">{p.title}</div>
                      <div className="text-[11px] text-mute mt-0.5">{p.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Primary CTA */}
            <div className="pt-1 space-y-2.5">
              <button
                type="button"
                onClick={() => generateProblem(selectedPace)}
                disabled={isLoading}
                className="btn-primary-glow w-full py-3 rounded-md text-[15px] font-semibold flex items-center justify-center gap-2 disabled:opacity-55 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Generating challenge...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" /> Generate Challenge{" "}
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
              <p className="text-center text-[12px] text-mute">
                Already have a repo ready?{" "}
                <button
                  type="button"
                  onClick={() => router.push("/import")}
                  className="text-primary font-semibold hover:underline cursor-pointer"
                >
                  Skip &amp; import GitHub repo
                </button>
              </p>
            </div>
          </div>
        ) : (
          <div className="glass-card rounded-xl overflow-hidden shadow-md">
            <div className="p-6 sm:p-7 bg-surface-dark text-white border-b border-[#243041]">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded bg-[#00ea64]/15 border border-[#00ea64]/40 text-[#00ea64] text-[11px] font-mono uppercase tracking-wider font-semibold">
                    {selectedProblem.category}
                  </span>
                  <span className="px-2.5 py-0.5 rounded bg-[#1f2b3c] border border-[#334155] text-[#cbd5e1] text-[11px] font-mono uppercase tracking-wider font-semibold">
                    {selectedProblem.difficulty}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-white/10 text-[#00ea64] text-[11px] font-mono font-semibold">
                  <BookmarkCheck className="w-3.5 h-3.5" />
                  Saved
                </span>
              </div>
              <h1 className="text-2xl font-extrabold text-white mb-2">
                {selectedProblem.title}
              </h1>
              <p className="text-[14px] text-[#b3c0cf] leading-relaxed">
                {selectedProblem.description}
              </p>
            </div>

            <div className="p-6 sm:p-7 space-y-5 bg-white">
              {error && (
                <div className="flex items-start gap-2.5 bg-red-50 border border-red-200 rounded-md p-3.5 text-[13px] text-danger">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <h3 className="text-[11px] font-mono font-bold text-mute uppercase tracking-widest mb-2.5">
                  Requirements
                </h3>
                <ul className="space-y-2 text-[14px]">
                  {selectedProblem.constraints.map((c, i) => (
                    <li key={i} className="flex items-start gap-2 text-charcoal">
                      <span className="w-1.5 h-1.5 rounded-full bg-warning mt-2 shrink-0" />
                      {c}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-[11px] font-mono font-bold text-mute uppercase tracking-widest mb-2.5">
                  Bonus Points
                </h3>
                <ul className="space-y-2 text-[14px]">
                  {selectedProblem.bonusObjectives.map((b, i) => (
                    <li key={i} className="flex items-start gap-2 text-charcoal">
                      <CheckCircle2 className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                      {b}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="text-[12px] text-primary bg-[#e8f8ee] border border-[#b4e8c6] rounded-md px-3.5 py-2.5 flex items-start gap-2">
                <BookmarkCheck className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  This challenge is <strong>saved to your account</strong>. Close the tab, build your project, and come back anytime to submit your public GitHub repo.
                </span>
              </div>

              {confirmReset && (
                <div className="rounded-md bg-amber-50 border border-amber-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[13px] text-amber-900">
                  <span>Replace your saved challenge with a new one?</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-3 py-1 rounded bg-white border border-amber-300 text-ink font-semibold text-[12px] cursor-pointer"
                    >
                      Keep
                    </button>
                    <button
                      type="button"
                      onClick={handleStartNewChallenge}
                      disabled={isResetting}
                      className="px-3 py-1 rounded bg-danger text-white font-semibold text-[12px] disabled:opacity-50 cursor-pointer"
                    >
                      {isResetting ? "Resetting..." : "Yes, start new"}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 sm:p-5 border-t border-hairline bg-surface-soft flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="px-3.5 py-2.5 rounded-md bg-white border border-hairline-strong text-ink font-semibold text-[13px] hover:bg-surface inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> New
              </button>
              <button
                type="button"
                onClick={() => generateProblem(selectedPace)}
                disabled={isLoading}
                className="px-3.5 py-2.5 rounded-md bg-white border border-hairline-strong text-ink font-semibold text-[13px] hover:bg-surface inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
                Reroll
              </button>
              {linkedRepoName ? (
                <button
                  type="button"
                  onClick={() => router.push("/game/dashboard")}
                  className="flex-1 btn-primary-glow py-2.5 px-5 rounded-md font-semibold text-[14px] inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  Open Dashboard <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => router.push("/import")}
                  className="flex-1 btn-primary-glow py-2.5 px-5 rounded-md font-semibold text-[14px] inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  Submit GitHub Repo <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
