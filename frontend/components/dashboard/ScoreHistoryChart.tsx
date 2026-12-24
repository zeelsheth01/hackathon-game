"use client";

import { useMemo, useState } from "react";
import { ScoreHistoryEntry } from "@/shared/types";
import {
  GitCommitHorizontal,
  TrendingUp,
  Flame,
  Calendar,
  Award,
} from "lucide-react";

const HEATMAP_WEEKS = 24;
const HEATMAP_COLORS = [
  "#eef2f5", // 0 runs
  "#c6f0d4", // 1 run
  "#7be0a0", // 2 runs
  "#26b95c", // 3 runs
  "#068932", // 4+ runs
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function dateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function getTier(score: number) {
  if (score >= 420) return { label: "Grandmaster", color: "text-primary bg-[#e8f8ee] border-[#9be0b5]" };
  if (score >= 340) return { label: "Knight", color: "text-blue-700 bg-blue-50 border-blue-200" };
  if (score >= 240) return { label: "Guardian", color: "text-amber-700 bg-amber-50 border-amber-200" };
  return { label: "Builder", color: "text-mute bg-surface-soft border-hairline" };
}

export function ScoreHistoryChart({
  history,
}: {
  history: ScoreHistoryEntry[];
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [hoveredCell, setHoveredCell] = useState<{
    key: string;
    label: string;
    count: number;
    best: number;
  } | null>(null);

  const stats = useMemo(() => {
    const map = new Map<string, { count: number; best: number }>();
    for (const item of history) {
      const d = new Date(item.scoredAt);
      if (Number.isNaN(d.getTime())) continue;
      const k = dateKey(d);
      const prev = map.get(k) || { count: 0, best: 0 };
      map.set(k, {
        count: prev.count + 1,
        best: Math.max(prev.best, item.totalScore),
      });
    }

    const totalRuns = history.length;
    const activeDays = map.size;
    const latestScore = history.length > 0 ? history[history.length - 1].totalScore : 0;
    const peakScore = history.reduce((m, h) => Math.max(m, h.totalScore), 0);
    const delta =
      history.length >= 2
        ? history[history.length - 1].totalScore - history[history.length - 2].totalScore
        : 0;

    // Max consecutive day streak
    const sortedDays = Array.from(map.keys()).sort();
    let maxStreak = 0;
    let curStreak = 0;
    let prevDate: Date | null = null;
    for (const key of sortedDays) {
      const d = new Date(`${key}T00:00:00`);
      if (prevDate && Math.round((d.getTime() - prevDate.getTime()) / 86400000) === 1) {
        curStreak += 1;
      } else {
        curStreak = 1;
      }
      if (curStreak > maxStreak) maxStreak = curStreak;
      prevDate = d;
    }

    // Build 24-week calendar ending today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const start = new Date(today);
    start.setDate(today.getDate() - (HEATMAP_WEEKS * 7 - 1) - today.getDay());

    const weeks: Array<
      Array<{ key: string; label: string; count: number; best: number; month: number; isFuture: boolean }>
    > = [];
    const monthLabels: Array<{ col: number; text: string }> = [];
    let lastMonth = -1;

    for (let w = 0; w < HEATMAP_WEEKS; w++) {
      const col: (typeof weeks)[number] = [];
      for (let day = 0; day < 7; day++) {
        const cur = new Date(start);
        cur.setDate(start.getDate() + w * 7 + day);
        const key = dateKey(cur);
        const entry = map.get(key);
        const month = cur.getMonth();
        if (day === 0 && month !== lastMonth) {
          monthLabels.push({ col: w, text: MONTHS[month] });
          lastMonth = month;
        }
        col.push({
          key,
          label: cur.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }),
          count: entry?.count || 0,
          best: entry?.best || 0,
          month,
          isFuture: cur.getTime() > today.getTime(),
        });
      }
      weeks.push(col);
    }

    return {
      totalRuns,
      activeDays,
      maxStreak,
      latestScore,
      peakScore,
      delta,
      weeks,
      monthLabels,
    };
  }, [history]);

  const latestBreakdown =
    history.length > 0 ? history[history.length - 1].breakdown : null;
  const tier = getTier(stats.peakScore);

  // Donut Ring Geometry
  const ringR = 52;
  const ringCirc = 2 * Math.PI * ringR;
  const ringPct = Math.min(1, stats.peakScore / 500);
  const ringOffset = ringCirc * (1 - ringPct);

  // Rating Curve Geometry
  const width = 620;
  const height = 200;
  const padX = 40;
  const padY = 26;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const points = history.map((entry, idx) => {
    const x =
      history.length === 1
        ? padX + plotW / 2
        : padX + (idx / (history.length - 1)) * plotW;
    const y =
      padY + plotH - (Math.min(500, Math.max(0, entry.totalScore)) / 500) * plotH;
    return { x, y, entry };
  });

  // Smooth quadratic path
  const smoothPath = useMemo(() => {
    if (points.length === 0) return "";
    if (points.length === 1) return `M ${points[0].x},${points[0].y}`;
    let d = `M ${points[0].x},${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const curr = points[i];
      const midX = (prev.x + curr.x) / 2;
      d += ` C ${midX},${prev.y} ${midX},${curr.y} ${curr.x},${curr.y}`;
    }
    return d;
  }, [points]);

  const areaPath =
    points.length > 1
      ? `${smoothPath} L ${points[points.length - 1].x},${padY + plotH} L ${points[0].x},${padY + plotH} Z`
      : "";

  const reversed = [...history].reverse();

  return (
    <div className="space-y-5">
      {/* Top Row: LeetCode-Style Solved/Score Ring + Mini Stats */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-5 glass-card rounded-xl p-5 flex items-center gap-5">
          <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 128 128" className="w-full h-full -rotate-90">
              <circle
                cx="64"
                cy="64"
                r={ringR}
                fill="none"
                stroke="#e5ecf0"
                strokeWidth="10"
              />
              <circle
                cx="64"
                cy="64"
                r={ringR}
                fill="none"
                stroke="#068932"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
                className="transition-all duration-700"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono text-2xl font-extrabold text-ink leading-none">
                {stats.peakScore}
              </span>
              <span className="font-mono text-[11px] text-mute mt-0.5">/ 500</span>
              <span className="text-[10px] font-semibold text-primary mt-1">
                Peak
              </span>
            </div>
          </div>

          <div className="flex-1 space-y-2.5 min-w-0">
            {[
              {
                label: "Code",
                value: latestBreakdown ? latestBreakdown.execution : 0,
                color: "bg-primary",
              },
              {
                label: "Design",
                value: latestBreakdown ? latestBreakdown.design : 0,
                color: "bg-amber-500",
              },
              {
                label: "Pitch",
                value: latestBreakdown ? latestBreakdown.pitch : 0,
                color: "bg-rose-500",
              },
            ].map((bar) => (
              <div key={bar.label} className="space-y-1">
                <div className="flex justify-between text-[11px] font-mono">
                  <span className="text-mute">{bar.label}</span>
                  <span className="font-bold text-ink">{bar.value}/100</span>
                </div>
                <div className="h-1.5 rounded-full bg-surface-elevated overflow-hidden">
                  <div
                    className={`h-full rounded-full ${bar.color}`}
                    style={{ width: `${Math.min(100, bar.value)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Contest Rating Summary Card */}
        <div className="md:col-span-7 glass-card rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-widest text-mute">
                Arena Rating
              </div>
              <div className="flex items-baseline gap-2.5 mt-1">
                <span className="font-mono text-3xl font-extrabold text-ink">
                  {stats.latestScore}
                </span>
                {stats.delta !== 0 && (
                  <span
                    className={`font-mono text-[13px] font-bold ${
                      stats.delta > 0 ? "text-primary" : "text-danger"
                    }`}
                  >
                    {stats.delta > 0 ? `+${stats.delta}` : stats.delta}
                  </span>
                )}
              </div>
            </div>
            <span
              className={`px-2.5 py-1 rounded-md border text-[11px] font-mono font-bold inline-flex items-center gap-1 ${tier.color}`}
            >
              <Award className="w-3.5 h-3.5" />
              {tier.label}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-3 border-t border-hairline">
            <div>
              <div className="flex items-center gap-1 text-[11px] text-mute">
                <TrendingUp className="w-3.5 h-3.5 text-primary" /> Total Runs
              </div>
              <div className="font-mono text-lg font-extrabold text-ink mt-0.5">
                {stats.totalRuns}
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1 text-[11px] text-mute">
                <Calendar className="w-3.5 h-3.5 text-primary" /> Active Days
              </div>
              <div className="font-mono text-lg font-extrabold text-ink mt-0.5">
                {stats.activeDays}
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1 text-[11px] text-mute">
                <Flame className="w-3.5 h-3.5 text-amber-500" /> Max Streak
              </div>
              <div className="font-mono text-lg font-extrabold text-ink mt-0.5">
                {stats.maxStreak}d
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* LeetCode Contest Rating Curve */}
      <div className="glass-card rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 font-bold text-ink text-[15px]">
            <TrendingUp className="w-4 h-4 text-primary" />
            Score Rating Curve
          </div>
          {hoveredIdx !== null && points[hoveredIdx] ? (
            <span className="font-mono text-[12px] text-primary font-semibold">
              {points[hoveredIdx].entry.totalScore}/500 ·{" "}
              {points[hoveredIdx].entry.commitSha
                ? `#${points[hoveredIdx].entry.commitSha}`
                : "sync"}
            </span>
          ) : (
            <span className="font-mono text-[11px] text-mute">
              Hover dots for commit details
            </span>
          )}
        </div>

        {history.length === 0 ? (
          <div className="py-12 text-center text-[13px] text-mute">
            Click <strong>Sync &amp; Score from GitHub</strong> to start plotting your rating curve.
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[340px] h-auto">
              <defs>
                <linearGradient id="hrScoreFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#00ea64" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#068932" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {/* Tier Horizontal Guides */}
              {[
                { val: 0, label: "0" },
                { val: 250, label: "250" },
                { val: 400, label: "400" },
                { val: 500, label: "500" },
              ].map((line) => {
                const y = padY + plotH - (line.val / 500) * plotH;
                return (
                  <g key={line.val}>
                    <line
                      x1={padX}
                      y1={y}
                      x2={width - padX}
                      y2={y}
                      stroke="#dce3ea"
                      strokeDasharray={line.val === 400 ? "3 3" : "4 4"}
                    />
                    <text
                      x={padX - 8}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="10"
                      fill="#5c6876"
                      fontFamily="ui-monospace, monospace"
                    >
                      {line.label}
                    </text>
                  </g>
                );
              })}

              {areaPath && <path d={areaPath} fill="url(#hrScoreFill)" />}
              {points.length > 1 && (
                <path
                  d={smoothPath}
                  fill="none"
                  stroke="#068932"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              )}

              {points.map((p, idx) => {
                const isHovered = hoveredIdx === idx;
                return (
                  <g
                    key={idx}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="cursor-pointer"
                  >
                    {isHovered && (
                      <line
                        x1={p.x}
                        y1={padY}
                        x2={p.x}
                        y2={padY + plotH}
                        stroke="#068932"
                        strokeDasharray="3 3"
                        opacity="0.5"
                      />
                    )}
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={isHovered ? 7 : 5}
                      fill={isHovered ? "#00ea64" : "#ffffff"}
                      stroke="#068932"
                      strokeWidth="2.5"
                    />
                    <text
                      x={p.x}
                      y={p.y - 11}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="700"
                      fill="#0d141e"
                      fontFamily="ui-monospace, monospace"
                    >
                      {p.entry.totalScore}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </div>

      {/* LeetCode-Style Submission Activity Heatmap */}
      <div className="glass-card rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-bold text-ink text-[15px]">
            {stats.totalRuns} {stats.totalRuns === 1 ? "evaluation" : "evaluations"} in the last 6 months
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-mute font-mono">
            <span>Less</span>
            {HEATMAP_COLORS.map((hex, i) => (
              <span
                key={i}
                className="w-3 h-3 rounded-[3px] inline-block"
                style={{ backgroundColor: hex }}
              />
            ))}
            <span>More</span>
          </div>
        </div>

        <div className="w-full overflow-x-auto pb-1">
          <div className="inline-block min-w-max">
            {/* Month Labels */}
            <div className="flex gap-[4px] mb-1.5 pl-0">
              {stats.weeks.map((_, wIdx) => {
                const match = stats.monthLabels.find((m) => m.col === wIdx);
                return (
                  <div
                    key={wIdx}
                    className="w-3.5 text-[10px] font-mono text-mute leading-none"
                  >
                    {match ? match.text : ""}
                  </div>
                );
              })}
            </div>

            {/* 7x24 Squares */}
            <div className="flex gap-[4px]">
              {stats.weeks.map((week, wIdx) => (
                <div key={wIdx} className="flex flex-col gap-[4px]">
                  {week.map((cell) => {
                    const level =
                      cell.count === 0 ? 0 : Math.min(4, cell.count);
                    return (
                      <div
                        key={cell.key}
                        onMouseEnter={() =>
                          !cell.isFuture &&
                          setHoveredCell({
                            key: cell.key,
                            label: cell.label,
                            count: cell.count,
                            best: cell.best,
                          })
                        }
                        onMouseLeave={() => setHoveredCell(null)}
                        className={`w-3.5 h-3.5 rounded-[3px] transition-transform hover:scale-125 ${
                          cell.isFuture ? "opacity-25" : "cursor-pointer"
                        }`}
                        style={{ backgroundColor: HEATMAP_COLORS[level] }}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="text-[12px] font-mono text-mute h-4">
          {hoveredCell
            ? hoveredCell.count > 0
              ? `${hoveredCell.label}: ${hoveredCell.count} ${
                  hoveredCell.count === 1 ? "run" : "runs"
                } · best ${hoveredCell.best}/500`
              : `${hoveredCell.label}: no evaluations`
            : "Hover any square to inspect daily activity."}
        </div>
      </div>

      {/* Commit Evaluation Timeline */}
      {reversed.length > 0 && (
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
                {item.totalScore}{" "}
                <span className="text-[11px] text-mute font-normal">/500</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
