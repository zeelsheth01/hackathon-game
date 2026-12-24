import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/backend/config/auth";
import GameSession from "@/backend/models/GameSession";
import { connectDB } from "@/frontend/lib/db";
import mongoose from "mongoose";

const TWISTS = [
  {
    id: "twist-dark-mode",
    title: "Scope Creep: Dark Mode Toggle",
    description:
      "Judges loved the MVP—now add a theme/dark-mode toggle or CSS color-scheme switch before demo time.",
    bonusPoints: 30,
    type: "scope_creep" as const,
  },
  {
    id: "twist-tests",
    title: "Judge Twist: Automated Tests",
    description:
      "Reliability matters! Add unit or API tests (Jest, Vitest, Pytest, or Go test) covering your core logic.",
    bonusPoints: 40,
    type: "twist" as const,
  },
  {
    id: "twist-ci",
    title: "Crisis Alert: Ship CI/CD",
    description:
      "Before the pitch, add a GitHub Actions workflow under .github/workflows to verify builds automatically.",
    bonusPoints: 35,
    type: "crisis" as const,
  },
  {
    id: "twist-readme",
    title: "VC Request: Demo-Ready README",
    description:
      "Investors are reading your repo! Add setup steps, architecture overview, and screenshots/live URL to README.md.",
    bonusPoints: 25,
    type: "twist" as const,
  },
  {
    id: "twist-mobile",
    title: "Scope Creep: Mobile Polish & A11y",
    description:
      "A judge opened your app on their phone! Add responsive breakpoints and proper aria-label attributes.",
    bonusPoints: 30,
    type: "scope_creep" as const,
  },
  {
    id: "twist-rate-limit",
    title: "Crisis Alert: API Hardening",
    description:
      "Traffic spiked on launch day! Add input validation, error boundaries, or rate limiting to critical endpoints.",
    bonusPoints: 40,
    type: "crisis" as const,
  },
];

export async function POST() {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as { id?: string } | undefined)?.id;
    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    let activeSession = await GameSession.findOne({
      userId,
      status: "IN_PROGRESS",
    }).sort({ updatedAt: -1, createdAt: -1 });

    if (!activeSession) {
      activeSession = await GameSession.create({
        userId,
        stack: "General",
        pace: "MEDIUM",
        status: "IN_PROGRESS",
      });
    }

    const candidates = TWISTS.filter((t) => t.id !== activeSession.twistEvent?.id);
    const chosen =
      candidates[Math.floor(Math.random() * candidates.length)] || TWISTS[0];

    activeSession.twistEvent = {
      ...chosen,
      completed: false,
      triggeredAt: new Date(),
    };
    await activeSession.save();

    return NextResponse.json({
      success: true,
      twistEvent: activeSession.twistEvent,
    });
  } catch (error) {
    console.error("POST /api/twist error:", error);
    return NextResponse.json(
      { error: "Failed to trigger twist event." },
      { status: 500 }
    );
  }
}
