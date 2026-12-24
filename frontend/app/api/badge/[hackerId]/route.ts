import { NextRequest, NextResponse } from "next/server";
import User from "@/backend/models/User";
import Leaderboard from "@/backend/models/Leaderboard";
import GameSession from "@/backend/models/GameSession";
import { connectDB } from "@/frontend/lib/db";

function escapeXml(str: string) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ hackerId: string }> }
) {
  const { hackerId } = await context.params;
  let score = 0;
  let rankText = "Unranked";

  try {
    await connectDB();
    const user = await User.findOne({ hackerId }).lean() as { _id: unknown } | null;
    if (user) {
      const [lb, gs] = await Promise.all([
        Leaderboard.findOne({ userId: user._id }).lean() as Promise<{ score?: number } | null>,
        GameSession.findOne({ userId: user._id })
          .sort({ currentScore: -1 })
          .lean() as Promise<{ currentScore?: number } | null>,
      ]);
      score = Math.max(lb?.score || 0, gs?.currentScore || 0);
      if (score > 0) {
        const higherCount = await Leaderboard.countDocuments({ score: { $gt: score } });
        rankText = `Rank #${higherCount + 1}`;
      }
    }
  } catch {
    // Serve default SVG cleanly
  }

  const label = "HACKATHON GAME";
  const value = escapeXml(`${score}/500 · ${rankText}`);
  const leftW = 128;
  const rightW = Math.max(120, value.length * 7.2 + 24);
  const totalW = leftW + rightW;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="28" role="img" aria-label="${label}: ${value}">
  <rect width="${leftW}" height="28" rx="5" fill="#0d141e"/>
  <rect x="${leftW - 4}" width="${rightW + 4}" height="28" rx="5" fill="#068932"/>
  <rect x="${leftW - 4}" width="6" height="28" fill="#068932"/>
  <rect x="10" y="7" width="6" height="14" rx="1" fill="#00ea64"/>
  <g fill="#fff" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" font-weight="700">
    <text x="23" y="18">${label}</text>
    <text x="${leftW + rightW / 2}" y="18" text-anchor="middle">${value}</text>
  </g>
</svg>`;

  return new NextResponse(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
