"use server";

import mongoose from "mongoose";
import "@/backend/models/User";
import Leaderboard from "@/backend/models/Leaderboard";
import GameSession from "@/backend/models/GameSession";

interface RunItem {
  score: number;
  userId?: { hackerId?: string; name?: string };
}

export async function getRecentRuns(): Promise<string[]> {
  // 1. Try Express backend first
  try {
    const backendUrl =
      process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000";
    const res = await fetch(`${backendUrl}/api/leaderboard/recent`, {
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (res.ok) {
      const leaderboards: RunItem[] = await res.json();
      if (Array.isArray(leaderboards) && leaderboards.length > 0) {
        return leaderboards.map((entry) => {
          const name =
            entry.userId?.hackerId || entry.userId?.name || "Anonymous_Hacker";
          return `${name} completed a run with score: ${entry.score}/500`;
        });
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

    const sessions = await GameSession.find({ currentScore: { $gt: 0 } })
      .sort({ updatedAt: -1 })
      .limit(10)
      .populate("userId", "name hackerId")
      .lean();

    if (sessions.length > 0) {
      return (
        sessions as Array<{
          currentScore: number;
          userId?: { hackerId?: string; name?: string };
        }>
      ).map((entry) => {
        const name =
          entry.userId?.hackerId || entry.userId?.name || "Anonymous_Hacker";
        return `${name} completed a run with score: ${entry.currentScore}/500`;
      });
    }

    const lb = await Leaderboard.find()
      .sort({ updatedAt: -1 })
      .limit(10)
      .populate("userId", "name hackerId")
      .lean();

    return (lb as RunItem[]).map((entry) => {
      const name =
        entry.userId?.hackerId || entry.userId?.name || "Anonymous_Hacker";
      return `${name} completed a run with score: ${entry.score}/500`;
    });
  } catch {
    return [];
  }
}
