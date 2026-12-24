"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Swords, Plus, ArrowRight, Loader2, Users } from "lucide-react";

interface DuelSummary {
  _id: string;
  code: string;
  status: string;
  problem: { title: string; difficulty?: string };
  creatorId?: { name?: string; hackerId?: string };
  opponentId?: { name?: string; hackerId?: string };
}

export default function DuelsPage() {
  const { status } = useSession();
  const router = useRouter();
  const [duels, setDuels] = useState<DuelSummary[]>([]);
  const [joinCode, setJoinCode] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin");
      return;
    }
    if (status !== "authenticated") return;

    fetch("/api/duels", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { duels: [] }))
      .then((data) => setDuels(Array.isArray(data.duels) ? data.duels : []))
      .finally(() => setIsLoading(false));
  }, [status, router]);

  const handleCreate = async () => {
    try {
      setIsCreating(true);
      setError("");
      const res = await fetch("/api/duels", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create duel.");
      router.push(`/duel/${data.duel.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create duel.");
      setIsCreating(false);
    }
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (!cleaned) return;
    router.push(`/duel/${cleaned}`);
  };

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-surface">
      <div className="bg-surface-dark border-b border-[#1e293b] py-10 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 font-mono text-[12px] font-bold uppercase tracking-widest text-[#00ea64]">
              <Swords className="w-3.5 h-3.5" />
              Head-to-Head Mode
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              1v1 Coding Duels
            </h1>
            <p className="text-[#9aa7b8] text-[15px]">
              Same problem statement, two GitHub repos, one AI Judge Panel winner.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCreate}
            disabled={isCreating}
            className="btn-hr-neon inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-[14px] cursor-pointer self-start sm:self-auto"
          >
            {isCreating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Create Duel
          </button>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        {error && (
          <div className="bg-red-50 border border-red-200 text-danger rounded-md p-3.5 text-[13px]">
            {error}
          </div>
        )}

        {/* Join by Code */}
        <div className="glass-card rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-bold text-ink text-[16px]">Have a duel invite code?</h2>
            <p className="text-[13px] text-body">Enter the 6-character code shared by your opponent.</p>
          </div>
          <form onSubmit={handleJoin} className="flex gap-2">
            <input
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
              placeholder="e.g. A1B2C3"
              className="w-40 bg-surface-soft border border-hairline-strong rounded-md px-3 py-2 font-mono text-[14px] uppercase text-ink focus:bg-white focus:border-primary focus:outline-none"
            />
            <button
              type="submit"
              className="btn-primary-glow px-4 py-2 rounded-md text-[14px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              Join <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>

        {/* User's Duels */}
        <div className="space-y-3">
          <h2 className="text-[17px] font-bold text-ink">Your Duels</h2>
          {isLoading ? (
            <div className="glass-card rounded-xl p-12 flex justify-center">
              <Loader2 className="w-6 h-6 text-primary animate-spin" />
            </div>
          ) : duels.length === 0 ? (
            <div className="glass-card rounded-xl p-12 text-center space-y-2">
              <Users className="w-8 h-8 text-primary mx-auto opacity-70" />
              <p className="font-bold text-ink">No duels yet</p>
              <p className="text-[14px] text-body">
                Click <strong>Create Duel</strong> to generate a shareable link and challenge a friend.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {duels.map((d) => (
                <Link
                  key={d._id}
                  href={`/duel/${d.code}`}
                  className="glass-card glass-card-hover rounded-xl p-5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[12px] font-bold text-primary">
                        #{d.code}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                          d.status === "ACTIVE"
                            ? "bg-[#e8f8ee] text-primary"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {d.status}
                      </span>
                    </div>
                    <div className="font-bold text-ink truncate">{d.problem.title}</div>
                    <div className="text-[12px] text-mute font-mono">
                      {d.creatorId?.name || d.creatorId?.hackerId || "Host"} vs{" "}
                      {d.opponentId?.name || d.opponentId?.hackerId || "Waiting..."}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-mute shrink-0" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
