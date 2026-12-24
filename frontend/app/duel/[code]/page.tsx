"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  Swords,
  Copy,
  Check,
  Loader2,
  Trophy,
  GitBranch,
  ArrowRight,
  RefreshCw,
} from "lucide-react";

interface PlayerStats {
  score: number;
  repoName: string | null;
  feedback: string | null;
}

interface DuelData {
  code: string;
  status: string;
  problem: { title: string; description: string; category?: string; difficulty?: string };
  creatorId?: { _id?: string; name?: string; hackerId?: string };
  opponentId?: { _id?: string; name?: string; hackerId?: string };
  creatorStats: PlayerStats;
  opponentStats: PlayerStats | null;
}

export default function DuelDetailPage() {
  const params = useParams<{ code: string }>();
  const code = (params?.code || "").toUpperCase();
  const { data: session, status } = useSession();
  const router = useRouter();

  const [duel, setDuel] = useState<DuelData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isJoining, setIsJoining] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  const userId = (session?.user as { id?: string } | undefined)?.id;

  const loadDuel = useCallback(async () => {
    try {
      setError("");
      const res = await fetch(`/api/duels/${code}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Duel not found.");
      setDuel(data.duel);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load duel.");
    } finally {
      setIsLoading(false);
    }
  }, [code]);

  useEffect(() => {
    if (!code) return;
    let cancelled = false;
    fetch(`/api/duels/${code}`, { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Duel not found.");
        return data.duel;
      })
      .then((loaded) => {
        if (!cancelled) {
          setError("");
          setDuel(loaded);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load duel.");
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [code]);

  const handleJoin = async () => {
    if (status !== "authenticated") {
      router.push("/auth/signin");
      return;
    }
    try {
      setIsJoining(true);
      const res = await fetch(`/api/duels/${code}`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not join duel.");
      await loadDuel();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to join duel.");
    } finally {
      setIsJoining(false);
    }
  };

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-surface">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  if (error || !duel) {
    return (
      <main className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-surface p-6">
        <div className="glass-card rounded-xl p-8 text-center max-w-md space-y-4">
          <h1 className="text-xl font-bold text-ink">Duel Not Found</h1>
          <p className="text-body text-[14px]">{error || "Invalid duel code."}</p>
          <Link href="/duels" className="btn-primary-glow inline-flex px-5 py-2.5 rounded-md font-semibold text-[14px]">
            Back to Duels
          </Link>
        </div>
      </main>
    );
  }

  const isParticipant =
    userId &&
    (duel.creatorId?._id === userId || duel.opponentId?._id === userId);
  const canJoin = !duel.opponentId && duel.creatorId?._id !== userId;

  const creatorScore = duel.creatorStats?.score || 0;
  const opponentScore = duel.opponentStats?.score || 0;
  const leader =
    duel.opponentId && creatorScore !== opponentScore
      ? creatorScore > opponentScore
        ? "creator"
        : "opponent"
      : null;

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-surface">
      <div className="bg-surface-dark border-b border-[#1e293b] py-9 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 font-mono text-[12px] font-bold uppercase tracking-widest text-[#00ea64]">
              <Swords className="w-3.5 h-3.5" />
              Duel #{duel.code} · {duel.status}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
              {duel.problem.title}
            </h1>
            <p className="text-[#9aa7b8] text-[14px] max-w-2xl">
              {duel.problem.description}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyInvite}
              className="px-4 py-2 rounded-md border border-[#2d3b4e] bg-[#141c28] hover:border-[#00ea64] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-[#00ea64]" /> : <Copy className="w-4 h-4" />}
              {copied ? "Link Copied!" : "Copy Invite"}
            </button>
            <button
              type="button"
              onClick={loadDuel}
              className="px-3 py-2 rounded-md border border-[#2d3b4e] bg-[#141c28] hover:border-[#00ea64] text-white text-[13px] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Creator Card */}
          <div
            className={`glass-card rounded-xl p-6 space-y-4 ${
              leader === "creator" ? "ring-2 ring-primary" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="font-mono text-[11px] uppercase text-mute">Challenger</div>
                <div className="font-bold text-xl text-ink">
                  {duel.creatorId?.name || duel.creatorId?.hackerId || "Host"}
                </div>
              </div>
              {leader === "creator" && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#e8f8ee] text-primary text-[11px] font-mono font-bold">
                  <Trophy className="w-3.5 h-3.5" /> Leading
                </span>
              )}
            </div>
            <div className="font-mono text-4xl font-extrabold text-primary">
              {creatorScore} <span className="text-[14px] text-mute font-normal">/500</span>
            </div>
            {duel.creatorStats?.repoName ? (
              <a
                href={`https://github.com/${duel.creatorStats.repoName}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 font-mono text-[12px] text-primary hover:underline"
              >
                <GitBranch className="w-3.5 h-3.5" />
                {duel.creatorStats.repoName}
              </a>
            ) : (
              <span className="text-[12px] text-mute font-mono">No repo linked yet</span>
            )}
          </div>

          {/* Opponent Card */}
          <div
            className={`glass-card rounded-xl p-6 space-y-4 ${
              leader === "opponent" ? "ring-2 ring-primary" : ""
            }`}
          >
            {duel.opponentId ? (
              <>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="font-mono text-[11px] uppercase text-mute">Opponent</div>
                    <div className="font-bold text-xl text-ink">
                      {duel.opponentId?.name || duel.opponentId?.hackerId || "Opponent"}
                    </div>
                  </div>
                  {leader === "opponent" && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#e8f8ee] text-primary text-[11px] font-mono font-bold">
                      <Trophy className="w-3.5 h-3.5" /> Leading
                    </span>
                  )}
                </div>
                <div className="font-mono text-4xl font-extrabold text-primary">
                  {opponentScore} <span className="text-[14px] text-mute font-normal">/500</span>
                </div>
                {duel.opponentStats?.repoName ? (
                  <a
                    href={`https://github.com/${duel.opponentStats.repoName}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 font-mono text-[12px] text-primary hover:underline"
                  >
                    <GitBranch className="w-3.5 h-3.5" />
                    {duel.opponentStats.repoName}
                  </a>
                ) : (
                  <span className="text-[12px] text-mute font-mono">No repo linked yet</span>
                )}
              </>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center py-6 space-y-3">
                <Swords className="w-8 h-8 text-primary opacity-75" />
                <div className="font-bold text-ink">Waiting for an opponent</div>
                {canJoin ? (
                  <button
                    type="button"
                    onClick={handleJoin}
                    disabled={isJoining}
                    className="btn-primary-glow px-5 py-2.5 rounded-md font-semibold text-[14px] inline-flex items-center gap-2 cursor-pointer"
                  >
                    {isJoining ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                    Accept Duel &amp; Assign Problem
                  </button>
                ) : (
                  <p className="text-[13px] text-body">
                    Share the invite link above with a friend to start racing!
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {isParticipant && (
          <div className="glass-card rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-[14px] text-charcoal">
              Push your code to GitHub and score it on your Dashboard—your duel score updates automatically!
            </p>
            <div className="flex gap-2 shrink-0">
              <Link
                href="/import"
                className="px-4 py-2 rounded-md border border-hairline-strong bg-white hover:border-primary text-[13px] font-semibold text-ink"
              >
                Import Repo
              </Link>
              <Link
                href="/game/dashboard"
                className="btn-primary-glow px-4 py-2 rounded-md text-[13px] font-semibold inline-flex items-center gap-1.5"
              >
                Dashboard <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
