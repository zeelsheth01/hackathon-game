import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/backend/config/auth";
import GameSession from "@/backend/models/GameSession";
import { connectDB } from "@/frontend/lib/db";
import mongoose from "mongoose";
import crypto from "crypto";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as { id?: string } | undefined)?.id;

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    const activeSession = await GameSession.findOne({
      userId,
      status: "IN_PROGRESS",
    }).sort({ updatedAt: -1, createdAt: -1 });

    if (activeSession && !activeSession.webhookToken) {
      activeSession.webhookToken = crypto.randomBytes(16).toString("hex");
      await activeSession.save();
    }

    return NextResponse.json({
      session: activeSession || null,
    });
  } catch (error) {
    console.error("GET /api/active-challenge error:", error);
    return NextResponse.json(
      { error: "Failed to load saved challenge." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as { id?: string } | undefined)?.id;

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { problem, stack, pace } = body || {};

    if (!problem || !problem.title || !problem.description) {
      return NextResponse.json(
        { error: "Valid problem statement is required." },
        { status: 400 }
      );
    }

    await connectDB();

    const stackStr = Array.isArray(stack)
      ? stack.filter(Boolean).join(", ").trim() || "General"
      : typeof stack === "string" && stack.trim()
      ? stack.trim()
      : "General";
    const paceStr = typeof pace === "string" && pace ? pace : "MEDIUM";

    const savedProblem = {
      id: String(problem.id || `prob-${Date.now()}`),
      title: String(problem.title),
      description: String(problem.description),
      category: String(problem.category || "Hackathon"),
      difficulty: String(problem.difficulty || "intermediate"),
      constraints: Array.isArray(problem.constraints)
        ? problem.constraints.map(String)
        : [],
      bonusObjectives: Array.isArray(problem.bonusObjectives)
        ? problem.bonusObjectives.map(String)
        : [],
    };

    let activeSession = await GameSession.findOne({
      userId,
      status: "IN_PROGRESS",
    }).sort({ updatedAt: -1, createdAt: -1 });

    if (!activeSession) {
      activeSession = await GameSession.create({
        userId,
        stack: stackStr,
        pace: paceStr,
        problem: savedProblem,
        webhookToken: crypto.randomBytes(16).toString("hex"),
        status: "IN_PROGRESS",
      });
    } else {
      activeSession.problem = savedProblem;
      activeSession.stack = stackStr;
      activeSession.pace = paceStr;
      if (!activeSession.webhookToken) {
        activeSession.webhookToken = crypto.randomBytes(16).toString("hex");
      }
      await activeSession.save();
    }

    return NextResponse.json({
      success: true,
      session: activeSession,
    });
  } catch (error) {
    console.error("POST /api/active-challenge error:", error);
    return NextResponse.json(
      { error: "Failed to save challenge." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as { id?: string } | undefined)?.id;

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    await GameSession.updateMany(
      { userId, status: "IN_PROGRESS" },
      { $set: { status: "COMPLETED" } }
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/active-challenge error:", error);
    return NextResponse.json(
      { error: "Failed to reset active challenge." },
      { status: 500 }
    );
  }
}
