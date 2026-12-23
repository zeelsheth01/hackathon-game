import Link from "next/link";
import { connection } from "next/server";
import mongoose from "mongoose";
import { Trophy, ArrowLeft } from "lucide-react";
import { Footer } from "@/frontend/components/layout/Footer";
import {
  LeaderboardClient,
  LeaderboardEntry,
} from "@/frontend/components/leaderboard/LeaderboardClient";
import "@/backend/models/User";
import Leaderboard from "@/backend/models/Leaderboard";
import GameSession from "@/backend/models/GameSession";

export const revalidate = 0;

async function fetchLeaderboardScores(): Promise<LeaderboardEntry[]> {
  // 1. Try Express backend first
  try {
    const backendUrl =
      process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000";
    const res = await fetch(`${backendUrl}/api/leaderboard/top`, {
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) {
        return data;
      }
    }
  } catch {
    // Fallback to direct MongoDB query below
  }

  // 2. Reliable direct MongoDB fallback
  try {
    if (!process.env.DATABASE_URL) return [];
    if (mongoose.connection.readyState < 1) {
      await mongoose.connect(process.env.DATABASE_URL);
    }

    const [lbRows, scoredSessions] = await Promise.all([
      Leaderboard.find()
        .sort({ score: -1 })
        .populate("userId", "name hackerId")
        .lean(),
      GameSession.find({ currentScore: { $gt: 0 } })
        .sort({ currentScore: -1, updatedAt: -1 })
        .populate("userId", "name hackerId")
        .lean(),
    ]);

    const byUser = new Map<string, LeaderboardEntry>();

    for (const row of lbRows as Array<{
      _id: mongoose.Types.ObjectId;
      score: number;
      updatedAt?: Date;
      createdAt?: Date;
      userId?: { _id?: mongoose.Types.ObjectId; name?: string; hackerId?: string } | mongoose.Types.ObjectId;
    }>) {
      const isObj = row.userId && typeof row.userId === "object" && "hackerId" in row.userId;
      const uid = isObj
        ? (row.userId as { _id?: mongoose.Types.ObjectId })._id?.toString() || row._id.toString()
        : row.userId?.toString() || row._id.toString();

      byUser.set(uid, {
        id: row._id.toString(),
        score: Number(row.score || 0),
        updatedAt: (row.updatedAt || row.createdAt || new Date()).toISOString(),
        userId: isObj
          ? {
              _id: uid,
              name: (row.userId as { name?: string }).name,
              hackerId: (row.userId as { hackerId?: string }).hackerId,
            }
          : { _id: uid },
      });
    }

    for (const s of scoredSessions as Array<{
      _id: mongoose.Types.ObjectId;
      currentScore: number;
      githubRepoName?: string;
      updatedAt?: Date;
      createdAt?: Date;
      userId?: { _id?: mongoose.Types.ObjectId; name?: string; hackerId?: string } | mongoose.Types.ObjectId;
    }>) {
      const isObj = s.userId && typeof s.userId === "object" && "hackerId" in s.userId;
      const uid = isObj
        ? (s.userId as { _id?: mongoose.Types.ObjectId })._id?.toString() || s._id.toString()
        : s.userId?.toString() || s._id.toString();
      const score = Number(s.currentScore || 0);
      const existing = byUser.get(uid);

      if (!existing) {
        byUser.set(uid, {
          id: s._id.toString(),
          score,
          repoName: s.githubRepoName,
          updatedAt: (s.updatedAt || s.createdAt || new Date()).toISOString(),
          userId: isObj
            ? {
                _id: uid,
                name: (s.userId as { name?: string }).name,
                hackerId: (s.userId as { hackerId?: string }).hackerId,
              }
            : { _id: uid },
        });
      } else if (score >= existing.score) {
        existing.score = score;
        existing.repoName = s.githubRepoName || existing.repoName;
      } else if (!existing.repoName && s.githubRepoName) {
        existing.repoName = s.githubRepoName;
      }
    }

    return Array.from(byUser.values())
      .sort((a, b) => b.score - a.score)
      .slice(0, 50);
  } catch (err) {
    console.error("Leaderboard DB fallback error:", err);
    return [];
  }
}

export default async function LeaderboardPage() {
  await connection();
  const scores = await fetchLeaderboardScores();

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col bg-surface">
      {/* Dark Header Band */}
      <div className="bg-surface-dark border-b border-[#1e293b] py-10 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 font-mono text-[12px] font-bold uppercase tracking-widest text-[#00ea64]">
              <Trophy className="w-3.5 h-3.5" />
              Global Rankings
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              Leaderboard
            </h1>
            <p className="text-[#9aa7b8] text-[15px]">
              Top developers ranked by the Gemini AI Judge Panel.
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-[#2d3b4e] bg-[#141c28] hover:border-[#00ea64] text-[14px] font-medium text-white transition-colors self-start sm:self-auto"
          >
            <ArrowLeft className="w-4 h-4 text-[#9aa7b8]" />
            Back
          </Link>
        </div>
      </div>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-10">
        <LeaderboardClient initialScores={scores} />
      </main>
      <Footer />
    </div>
  );
}
