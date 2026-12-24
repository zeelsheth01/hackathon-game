"use client";

import { ScoreHistoryEntry } from "@/shared/types";
import { GitCommitHorizontal, TrendingUp } from "lucide-react";

export function ScoreHistoryChart({
  history,
}: {
  history: ScoreHistoryEntry[];
}) {
  if (!history || history.length === 0) {
    return (
      <div className="glass-card rounded-xl p-10 text-center space-y-2">
        <TrendingUp className="w-8 h-8 text-primary mx-auto opacity-70" />
        <p className="font-bold text-ink text-[16px]">No Commit History Yet</p>
        <p className="text-[14px] text-body">
          Every time you click <strong>Sync &amp; Score from GitHub</strong>, a score
          snapshot is recorded here so you can watch your progress climb.
        </p>
      </div>
    );
  }

  const width = 620;
  const height = 190;
  const padX = 36;
  const padY = 24;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const points = history.map((entry, idx) => {
    const x =
      history.length === 1
        ? padX + plotW / 2
        : padX + (idx / (history.length - 1)) * plotW;
    const y = padY + plotH - (Math.min(500, Math.max(0, entry.totalScore)) / 500) * plotH;
    return { x, y, entry };
  });

  const polyline = points.map((p) => `${p.x},${p.y}`).join(" ");
  const areaPath =
    points.length > 1
      ? `M ${points[0].x},${padY + plotH} L ${points
          .map((p) => `${p.x},${p.y}`)
          .join(" L ")} L ${points[points.length - 1].x},${padY + plotH} Z`
      : "";

  const reversed = [...history].reverse();

  return (
    <div className="space-y-4">
      <div className="glass-card rounded-xl p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="inline-flex items-center gap-2 font-bold text-ink text-[15px]">
            <TrendingUp className="w-4 h-4 text-primary" />
            Score Progression
          </div>
          <span className="font-mono text-[12px] text-mute">
            {history.length} {history.length === 1 ? "run" : "runs"}
          </span>
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full min-w-[340px] h-auto"
          >
            {[0, 250, 500].map((val) => {
              const y = padY + plotH - (val / 500) * plotH;
              return (
                <g key={val}>
                  <line
                    x1={padX}
                    y1={y}
                    x2={width - padX}
                    y2={y}
                    stroke="#dce3ea"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={padX - 8}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="10"
                    fill="#5c6876"
                    fontFamily="ui-monospace, monospace"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {areaPath && <path d={areaPath} fill="rgba(6,137,50,0.12)" />}
            {points.length > 1 && (
              <polyline
                fill="none"
                stroke="#068932"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={polyline}
              />
            )}

            {points.map((p, idx) => (
              <g key={idx}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="5"
                  fill="#00ea64"
                  stroke="#0d141e"
                  strokeWidth="2"
                />
                <text
                  x={p.x}
                  y={p.y - 10}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fill="#0d141e"
                  fontFamily="ui-monospace, monospace"
                >
                  {p.entry.totalScore}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </div>

      {/* Commit Timeline */}
      <div className="glass-card rounded-xl divide-y divide-hairline overflow-hidden">
        <div className="px-5 py-3 bg-surface-soft text-[11px] font-mono font-bold uppercase tracking-widest text-mute">
          Commit Evaluation Timeline
        </div>
        {reversed.map((item, idx) => (
          <div
            key={`${item.scoredAt}-${idx}`}
            className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-surface-soft transition-colors"
          >
            <div className="flex items-start gap-3 min-w-0">
              <GitCommitHorizontal className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-[13px] font-semibold text-ink truncate">
                  {item.commitMessage || "Evaluation snapshot"}
                </div>
                <div className="font-mono text-[11px] text-mute flex items-center gap-2">
                  {item.commitSha && <span>#{item.commitSha}</span>}
                  <span>
                    {new Date(item.scoredAt).toLocaleString(undefined, {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              </div>
            </div>
            <div className="font-mono font-extrabold text-[15px] text-primary shrink-0">
              {item.totalScore} <span className="text-[11px] text-mute font-normal">/500</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
