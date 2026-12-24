import Link from "next/link";
import { connection } from "next/server";
import { Trophy, GitBranch, ArrowLeft, ExternalLink, Award } from "lucide-react";
import User from "@/backend/models/User";
import Leaderboard from "@/backend/models/Leaderboard";
import GameSession from "@/backend/models/GameSession";
import { connectDB } from "@/frontend/lib/db";
import { Footer } from "@/frontend/components/layout/Footer";

export const revalidate = 0;

export default async function PublicScorecardPage({
  params,
}: {
  params: Promise<{ hackerId: string }>;
}) {
  await connection();
  const { hackerId } = await params;

  let found = false;
  let displayName = hackerId;
  let totalScore = 0;
  let rank: number | null = null;
  let repoName: string | undefined;
  let problemTitle: string | undefined;
  let feedback: string | undefined;
  let breakdown = { innovation: 0, execution: 0, design: 0, pitch: 0, bonus: 0 };

  try {
    await connectDB();
    const user = (await User.findOne({ hackerId }).lean()) as {
      _id: unknown;
      name?: string;
    } | null;

    if (user) {
      found = true;
      displayName = user.name || hackerId;

      const [lb, gs] = await Promise.all([
        Leaderboard.findOne({ userId: user._id }).lean() as Promise<{ score?: number } | null>,
        GameSession.findOne({ userId: user._id })
          .sort({ currentScore: -1, updatedAt: -1 })
          .lean() as Promise<{
          currentScore?: number;
          githubRepoName?: string;
          problem?: { title?: string };
          analysisResult?: string;
          lastScoreBreakdown?: typeof breakdown;
        } | null>,
      ]);

      totalScore = Math.max(lb?.score || 0, gs?.currentScore || 0);
      repoName = gs?.githubRepoName;
      problemTitle = gs?.problem?.title;
      feedback = gs?.analysisResult;
      if (gs?.lastScoreBreakdown) breakdown = gs.lastScoreBreakdown;

      if (totalScore > 0) {
        const higher = await Leaderboard.countDocuments({ score: { $gt: totalScore } });
        rank = higher + 1;
      }
    }
  } catch (err) {
    console.error("Scorecard load error:", err);
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col bg-surface">
      <div className="bg-surface-dark border-b border-[#1e293b] py-10 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-[#00ea64]">
              <Award className="w-3.5 h-3.5" />
              Verified Scorecard
            </div>
            <h1 className="text-3xl font-extrabold text-white">{displayName}</h1>
            <div className="font-mono text-[13px] text-[#9aa7b8] flex items-center gap-3">
              <span>{hackerId}</span>
              {rank && <span className="text-[#00ea64] font-bold">Rank #{rank}</span>}
            </div>
          </div>
          <Link
            href="/leaderboard"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-[#2d3b4e] bg-[#141c28] text-white text-[13px] font-medium hover:border-[#00ea64] self-start sm:self-auto"
          >
            <ArrowLeft className="w-4 h-4" /> Leaderboard
          </Link>
        </div>
      </div>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-10 space-y-6">
        {!found ? (
          <div className="glass-card rounded-xl p-12 text-center space-y-3">
            <h2 className="text-xl font-bold text-ink">Scorecard Not Found</h2>
            <p className="text-body text-[14px]">
              No player with ID <span className="font-mono">{hackerId}</span> exists yet.
            </p>
          </div>
        ) : (
          <>
            <div className="glass-card rounded-xl p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-1">
                <div className="text-[11px] font-mono uppercase tracking-widest text-mute">
                  Total Arena Score
                </div>
                <div className="text-5xl font-extrabold font-mono text-primary">
                  {totalScore}{" "}
                  <span className="text-[18px] text-mute font-normal">/ 500</span>
                </div>
                {problemTitle && (
                  <p className="text-[13px] text-charcoal pt-1">
                    Challenge: <strong>{problemTitle}</strong>
                  </p>
                )}
              </div>
              <div className="flex flex-col items-start sm:items-end gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/badge/${hackerId}`} alt="Score Badge" className="h-7" />
                {repoName && (
                  <a
                    href={`https://github.com/${repoName}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 font-mono text-[12px] text-primary hover:underline"
                  >
                    <GitBranch className="w-3.5 h-3.5" />
                    {repoName}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>

            {feedback && (
              <div className="glass-card rounded-xl p-6 border-l-4 border-l-primary space-y-2">
                <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-primary inline-flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5" /> AI Judge Summary
                </div>
                <p className="text-[14px] text-charcoal italic leading-relaxed">
                  &ldquo;{feedback}&rdquo;
                </p>
              </div>
            )}

            <div className="glass-card rounded-xl p-6 space-y-3.5">
              <h2 className="font-bold text-ink text-[15px]">Rubric Breakdown</h2>
              {[
                { label: "Innovation", value: breakdown.innovation },
                { label: "Execution", value: breakdown.execution },
                { label: "Design", value: breakdown.design },
                { label: "Story & Pitch", value: breakdown.pitch },
                { label: "Bonus Objectives", value: breakdown.bonus },
              ].map((item) => (
                <div key={item.label} className="space-y-1">
                  <div className="flex justify-between text-[13px]">
                    <span className="font-medium text-charcoal">{item.label}</span>
                    <span className="font-mono font-bold text-primary">{item.value}/100</span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-elevated overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${Math.min(100, item.value)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
