"use client";

import { useState } from "react";
import { TwistEvent } from "@/shared/types";
import { Zap, CheckCircle2, Loader2, AlertTriangle, Shuffle } from "lucide-react";

export function TwistEventCard({
  twist,
  onTwistUpdated,
}: {
  twist: TwistEvent | null;
  onTwistUpdated: (next: TwistEvent) => void;
}) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleTrigger = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await fetch("/api/twist", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not trigger twist.");
      onTwistUpdated(data.twistEvent);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to trigger twist.");
    } finally {
      setIsLoading(false);
    }
  };

  if (!twist) {
    return (
      <div className="glass-card rounded-xl p-5 border-dashed border-2 border-amber-300 bg-amber-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-amber-700">
            <Zap className="w-3.5 h-3.5" />
            Scope Creep &amp; Twist Events
          </div>
          <p className="text-[13px] text-charcoal">
            Want extra bonus points? Trigger a realistic mid-hackathon curveball for the AI judges to check.
          </p>
        </div>
        <button
          type="button"
          onClick={handleTrigger}
          disabled={isLoading}
          className="px-4 py-2 rounded-md bg-amber-500 hover:bg-amber-600 text-white font-semibold text-[13px] inline-flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50 transition-colors cursor-pointer"
        >
          {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
          Trigger Twist
        </button>
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl border p-5 space-y-3 ${
        twist.completed
          ? "bg-[#e8f8ee] border-[#9be0b5]"
          : twist.type === "crisis"
          ? "bg-red-50/70 border-red-200"
          : "bg-amber-50/70 border-amber-200"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-ink">
          {twist.completed ? (
            <CheckCircle2 className="w-4 h-4 text-primary" />
          ) : (
            <AlertTriangle
              className={`w-4 h-4 ${twist.type === "crisis" ? "text-danger" : "text-amber-600"}`}
            />
          )}
          {twist.completed ? "Twist Completed!" : twist.type.replace("_", " ")}
        </div>

        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded bg-surface-dark text-[#00ea64] font-mono text-[11px] font-bold">
            +{twist.bonusPoints} Bonus Pts
          </span>
          <button
            type="button"
            onClick={handleTrigger}
            disabled={isLoading}
            className="text-[12px] font-semibold text-body hover:text-ink inline-flex items-center gap-1 cursor-pointer"
          >
            {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Shuffle className="w-3.5 h-3.5" />}
            New Twist
          </button>
        </div>
      </div>

      <div>
        <h4 className="font-bold text-ink text-[15px]">{twist.title}</h4>
        <p className="text-[13px] text-charcoal mt-1 leading-relaxed">
          {twist.description}
        </p>
      </div>

      {error && <p className="text-[12px] text-danger">{error}</p>}
    </div>
  );
}
