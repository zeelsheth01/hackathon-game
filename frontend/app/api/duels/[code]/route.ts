import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/backend/config/auth";
import "@/backend/models/User";
import Duel from "@/backend/models/Duel";
import GameSession from "@/backend/models/GameSession";
import { connectDB } from "@/frontend/lib/db";
import mongoose from "mongoose";

async function getLatestPlayerSession(userId?: string) {
  if (!userId || !mongoose.Types.ObjectId.isValid(userId)) return null;
  const s = await GameSession.findOne({ userId })
    .sort({ currentScore: -1, updatedAt: -1 })
    .select("githubRepoName currentScore analysisResult")
    .lean();
  return s as {
    githubRepoName?: string;
    currentScore?: number;
    analysisResult?: string;
  } | null;
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    await connectDB();

    const duel = await Duel.findOne({ code: code.toUpperCase() })
      .populate("creatorId", "name hackerId")
      .populate("opponentId", "name hackerId")
      .lean();

    if (!duel) {
      return NextResponse.json({ error: "Duel not found." }, { status: 404 });
    }

    const d = duel as {
      creatorId?: { _id?: mongoose.Types.ObjectId; toString(): string } | string;
      opponentId?: { _id?: mongoose.Types.ObjectId; toString(): string } | string;
      [key: string]: unknown;
    };
    const creatorUserId =
      typeof d.creatorId === "object" && d.creatorId?._id
        ? d.creatorId._id.toString()
        : d.creatorId?.toString();
    const opponentUserId =
      typeof d.opponentId === "object" && d.opponentId?._id
        ? d.opponentId._id.toString()
        : d.opponentId?.toString();

    const [creatorSession, opponentSession] = await Promise.all([
      getLatestPlayerSession(creatorUserId),
      getLatestPlayerSession(opponentUserId),
    ]);

    return NextResponse.json({
      duel: {
        ...d,
        creatorStats: {
          score: creatorSession?.currentScore || 0,
          repoName: creatorSession?.githubRepoName || null,
          feedback: creatorSession?.analysisResult || null,
        },
        opponentStats: d.opponentId
          ? {
              score: opponentSession?.currentScore || 0,
              repoName: opponentSession?.githubRepoName || null,
              feedback: opponentSession?.analysisResult || null,
            }
          : null,
      },
    });
  } catch (error) {
    console.error("GET /api/duels/[code] error:", error);
    return NextResponse.json({ error: "Failed to load duel." }, { status: 500 });
  }
}

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as { id?: string } | undefined)?.id;
    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return NextResponse.json({ error: "Please sign in to join this duel." }, { status: 401 });
    }

    const { code } = await context.params;
    await connectDB();

    const duel = await Duel.findOne({ code: code.toUpperCase() });
    if (!duel) {
      return NextResponse.json({ error: "Duel not found." }, { status: 404 });
    }

    if (duel.creatorId.toString() !== userId && !duel.opponentId) {
      duel.opponentId = userId;
      duel.status = "ACTIVE";
      await duel.save();
    }

    // Assign the exact duel problem to the joining user's active session
    const activeSession = await GameSession.findOne({
      userId,
      status: "IN_PROGRESS",
    }).sort({ updatedAt: -1, createdAt: -1 });

    if (!activeSession) {
      await GameSession.create({
        userId,
        stack: "General",
        pace: "HIGH",
        problem: duel.problem,
        status: "IN_PROGRESS",
      });
    } else {
      activeSession.problem = duel.problem;
      await activeSession.save();
    }

    return NextResponse.json({ success: true, duel });
  } catch (error) {
    console.error("POST /api/duels/[code] error:", error);
    return NextResponse.json({ error: "Failed to join duel." }, { status: 500 });
  }
}
