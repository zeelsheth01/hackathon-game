import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/backend/config/auth";
import "@/backend/models/User";
import Duel from "@/backend/models/Duel";
import GameSession from "@/backend/models/GameSession";
import { connectDB } from "@/frontend/lib/db";
import mongoose from "mongoose";
import crypto from "crypto";

const DUEL_FALLBACK_PROBLEM = {
  id: "duel-ship-sprint",
  title: "Lightning Status Page",
  description:
    "Build a clean real-time service status dashboard with incident badges, uptime metrics, and a public shareable view.",
  category: "Duel Sprint",
  difficulty: "intermediate",
  constraints: [
    "Must show live operational / degraded / outage indicators.",
    "Include clean mobile-friendly layout and clear README.",
    "Push to a public GitHub repo to compete for the highest AI judge score.",
  ],
  bonusObjectives: [
    "Add automated tests or GitHub Actions CI.",
    "Include historical incident timeline.",
  ],
};

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as { id?: string } | undefined)?.id;
    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    const duels = await Duel.find({
      $or: [{ creatorId: userId }, { opponentId: userId }],
    })
      .sort({ updatedAt: -1 })
      .limit(20)
      .populate("creatorId", "name hackerId")
      .populate("opponentId", "name hackerId")
      .lean();

    return NextResponse.json({ duels });
  } catch (error) {
    console.error("GET /api/duels error:", error);
    return NextResponse.json({ error: "Failed to load duels." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as { id?: string } | undefined)?.id;
    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const body = await req.json().catch(() => ({}));

    const activeSession = await GameSession.findOne({
      userId,
      status: "IN_PROGRESS",
    }).sort({ updatedAt: -1, createdAt: -1 });

    const problem =
      (body?.problem?.title ? body.problem : null) ||
      activeSession?.problem ||
      DUEL_FALLBACK_PROBLEM;

    const code = crypto.randomBytes(3).toString("hex").toUpperCase();

    const duel = await Duel.create({
      code,
      problem: {
        id: String(problem.id || `duel-${Date.now()}`),
        title: String(problem.title),
        description: String(problem.description),
        category: String(problem.category || "Duel Sprint"),
        difficulty: String(problem.difficulty || "intermediate"),
        constraints: Array.isArray(problem.constraints) ? problem.constraints.map(String) : [],
        bonusObjectives: Array.isArray(problem.bonusObjectives)
          ? problem.bonusObjectives.map(String)
          : [],
      },
      creatorId: userId,
      status: "WAITING",
    });

    return NextResponse.json({ success: true, duel });
  } catch (error) {
    console.error("POST /api/duels error:", error);
    return NextResponse.json({ error: "Failed to create duel." }, { status: 500 });
  }
}
