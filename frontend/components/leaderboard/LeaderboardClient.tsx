"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  Medal,
  Search,
  RefreshCw,
  GitBranch,
  ExternalLink,
  Sparkles,
  Trophy,
} from "lucide-react";

export interface LeaderboardEntry {
  id: string;
  score: number;
  repoName?: string;
  updatedAt?: string;
  userId?: { _id?: string; name?: string; hackerId?: string };
}

export function LeaderboardClient({
  initialScores,
}: {
  initialScores: LeaderboardEntry[];
}) {
  const { data: session } = useSession();
  const [scores, setScores] = useState<LeaderboardEntry[]>(initialScores);
  const [query, setQuery] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);

  const currentUserId = (session?.user as { id?: string } | undefined)?.id;
  const currentHackerId = (session?.user as { hackerId?: string } | undefined)
    ?.hackerId;

  const handleRefresh = async () => {
    try {
      setIsRefreshing(true);
      const res = await fetch("/api/leaderboard/top", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setScores(data);
        }
      }
    } catch {
      // Keep existing scores on transient network errors
    } finally {
      setIsRefreshing(false);
    }
  };

  const rankedScores = useMemo(
    () =>
      scores.map((entry, idx) => ({
        ...entry,
        rank: idx + 1,
      })),
    [scores]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rankedScores;
    return rankedScores.filter((entry) => {
      const name = entry.userId?.name?.toLowerCase() || "";
      const hackerId = entry.userId?.hackerId?.toLowerCase() || "";
      const repo = entry.repoName?.toLowerCase() || "";
      return name.includes(q) || hackerId.includes(q) || repo.includes(q);
    });
  }, [rankedScores, query]);

  const myEntry = useMemo(
    () =>
      rankedScores.find(
        (e) =>
          (currentUserId && e.userId?._id === currentUserId) ||
          (currentHackerId && e.userId?.hackerId === currentHackerId)
      ),
    [rankedScores, currentUserId, currentHackerId]
  );

  const podium = rankedScores.slice(0, 3);

  return (
    <div className="space-y-7">
      {/* Personal Rank Strip (when signed in and ranked) */}
      {myEntry && (
        <div className="rounded-xl bg-[#e8f8ee] border border-[#9be0b5] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary text-white flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-primary">
                Your Current Standing
              </div>
              <div className="text-[16px] font-bold text-ink">
                Rank #{myEntry.rank} · {myEntry.score} / 500 pts
              </div>
            </div>
          </div>
          <Link
            href="/game/dashboard"
            className="btn-primary-glow px-4 py-2 rounded-md text-[13px] font-semibold self-start sm:self-auto"
          >
            Improve Score
          </Link>
        </div>
      )}

      {/* Top 3 Podium */}
      {podium.length > 0 && !query.trim() && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {podium.map((entry, idx) => {
            const name =
              entry.userId?.name ||
              entry.userId?.hackerId ||
              "Anonymous Hacker";
            const styles = [
              "border-amber-300 bg-amber-50/70",
              "border-slate-300 bg-slate-50",
              "border-orange-300 bg-orange-50/60",
            ][idx];
            const medalColor = [
              "text-amber-500",
              "text-slate-500",
              "text-orange-500",
            ][idx];

            return (
              <div
                key={entry.id}
                className={`rounded-xl border p-6 text-center flex flex-col items-center gap-1.5 shadow-sm ${styles}`}
              >
                <Medal className={`w-8 h-8 ${medalColor}`} />
                <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-mute">
                  Rank #{entry.rank}
                </span>
                <div className="font-bold text-ink text-[18px] truncate max-w-full">
                  {name}
                </div>
                {entry.repoName && (
                  <a
                    href={`https://github.com/${entry.repoName}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono text-[11px] text-primary hover:underline inline-flex items-center gap-1 max-w-full truncate"
                  >
                    {entry.repoName}
                  </a>
                )}
                <div className="font-mono text-2xl font-extrabold text-primary mt-1">
                  {entry.score}{" "}
                  <span className="text-[12px] text-mute font-normal">pts</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Search & Refresh Controls */}
      {scores.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-mute absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search hacker, ID, or repo..."
              className="w-full bg-white text-ink border border-hairline-strong rounded-md py-2 pl-10 pr-3.5 text-[14px] placeholder:text-stone focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
            />
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md border border-hairline-strong bg-white hover:border-primary hover:text-primary text-[13px] font-semibold text-ink transition-colors disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw
              className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`}
            />
            {isRefreshing ? "Refreshing..." : "Refresh Rankings"}
          </button>
        </div>
      )}

      {/* Table / Empty State */}
      <div className="glass-card rounded-xl overflow-hidden">
        {scores.length === 0 ? (
          <div className="text-center py-20 px-6 space-y-4">
            <div className="w-14 h-14 rounded-xl bg-[#e8f8ee] border border-[#b4e8c6] flex items-center justify-center mx-auto">
              <Sparkles className="w-7 h-7 text-primary" />
            </div>
            <h2 className="text-xl font-bold text-ink">No scores posted yet</h2>
            <p className="text-body text-[14px] max-w-sm mx-auto">
              Import a public GitHub repo and click{" "}
              <strong>Sync &amp; Score from GitHub</strong> on your dashboard to
              claim Rank #1!
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/import"
                className="btn-primary-glow inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-[14px] font-semibold"
              >
                <GitBranch className="w-4 h-4" />
                Import GitHub Repo
              </Link>
              <Link
                href="/game"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md border border-hairline-strong bg-white hover:bg-surface text-[14px] font-semibold text-ink"
              >
                Start Competing
              </Link>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-14 px-6 text-body text-[14px]">
            No hackers matched &ldquo;{query}&rdquo;.
          </div>
        ) : (
          <div className="divide-y divide-hairline">
            <div className="grid grid-cols-12 text-[11px] font-mono font-bold text-mute uppercase tracking-widest px-6 py-3.5 bg-surface-soft">
              <div className="col-span-2">Rank</div>
              <div className="col-span-7">Hacker</div>
              <div className="col-span-3 text-right">Score</div>
            </div>

            {filtered.map((entry) => {
              const isMe =
                (currentUserId && entry.userId?._id === currentUserId) ||
                (currentHackerId && entry.userId?.hackerId === currentHackerId);
              return (
                <div
                  key={entry.id}
                  className={`grid grid-cols-12 items-center px-6 py-4 transition-colors hover:bg-surface-soft ${
                    isMe ? "bg-[#f2fbf5]" : ""
                  }`}
                >
                  <div className="col-span-2 font-mono text-[14px] font-bold">
                    <span
                      className={`inline-flex items-center justify-center w-8 h-8 rounded-md ${
                        entry.rank === 1
                          ? "bg-amber-100 text-amber-700 border border-amber-300"
                          : entry.rank === 2
                          ? "bg-slate-100 text-slate-700 border border-slate-300"
                          : entry.rank === 3
                          ? "bg-orange-100 text-orange-700 border border-orange-300"
                          : "bg-surface text-mute border border-hairline"
                      }`}
                    >
                      {entry.rank}
                    </span>
                  </div>

                  <div className="col-span-7 flex flex-col min-w-0 pr-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-ink text-[15px] truncate">
                        {entry.userId?.name ||
                          entry.userId?.hackerId ||
                          "Anonymous Hacker"}
                      </span>
                      {isMe && (
                        <span className="px-1.5 py-0.5 rounded bg-primary text-white font-mono text-[10px] font-bold uppercase">
                          You
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-mono text-mute">
                      {entry.userId?.hackerId ? (
                        <Link
                          href={`/score/${entry.userId.hackerId}`}
                          className="hover:text-primary hover:underline"
                        >
                          {entry.userId.hackerId}
                        </Link>
                      ) : null}
                      {entry.repoName && (
                        <a
                          href={`https://github.com/${entry.repoName}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-primary hover:underline inline-flex items-center gap-1 truncate max-w-[200px]"
                        >
                          <GitBranch className="w-3 h-3 shrink-0" />
                          {entry.repoName}
                          <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="col-span-3 text-right font-mono font-bold text-[16px] text-primary">
                    {entry.score}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
