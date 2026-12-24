"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  Loader2,
  GitBranch,
  Link2,
  AlertCircle,
  ShieldAlert,
  ArrowRight,
  CheckCircle2,
  Star,
  Code2,
  GitFork,
  SearchCheck,
  BookmarkCheck,
} from "lucide-react";
import { useGameStore } from "@/frontend/store";
import { Problem } from "@/shared/types";

interface VerifiedRepo {
  repoName: string;
  repoUrl: string;
  description: string;
  language: string;
  stars: number;
  forks: number;
  defaultBranch: string;
  ownerAvatar?: string;
}

export default function ImportRepoPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const {
    setLinkedRepoName,
    selectedTech,
    pace,
    selectedProblem,
    setSelectedProblem,
  } = useGameStore();

  const [repoInput, setRepoInput] = useState("");
  const [error, setError] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isLinking, setIsLinking] = useState(false);
  const [verifiedRepo, setVerifiedRepo] = useState<VerifiedRepo | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin");
    }
  }, [status, router]);

  useEffect(() => {
    if (status !== "authenticated" || selectedProblem) return;
    fetch("/api/active-challenge", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.session?.problem?.title) {
          setSelectedProblem(data.session.problem as Problem);
        }
      })
      .catch(() => {});
  }, [status, selectedProblem, setSelectedProblem]);

  const parseErrorMessage = async (res: Response, fallback: string) => {
    try {
      const data = await res.json();
      return data?.error || fallback;
    } catch {
      return fallback;
    }
  };

  const handleVerify = async () => {
    setError("");
    setVerifiedRepo(null);

    if (!repoInput.trim()) {
      setError("Paste a GitHub repo URL or owner/repo (e.g. vercel/next.js).");
      return;
    }

    try {
      setIsVerifying(true);
      const res = await fetch("/api/game/verify-repo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repoUrl: repoInput.trim() }),
      });

      if (!res.ok) {
        const msg = await parseErrorMessage(res, "Could not verify repository.");
        setError(msg);
        return;
      }

      const data = await res.json();
      setVerifiedRepo(data.repo);
      setRepoInput(data.repo.repoUrl);
    } catch {
      setError("Network error while checking GitHub. Please try again.");
    } finally {
      setIsVerifying(false);
    }
  };

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const userId = (session?.user as { id?: string } | undefined)?.id;
    if (!userId) {
      setError("Your session is missing a user ID. Please sign out and sign in again.");
      return;
    }

    if (!repoInput.trim()) {
      setError("Please enter a GitHub repository URL or owner/repo.");
      return;
    }

    try {
      setIsLinking(true);
      const res = await fetch("/api/game/link-repo", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": userId,
        },
        body: JSON.stringify({
          repoUrl: repoInput.trim(),
          userId,
          stack: selectedTech,
          pace: pace || "MEDIUM",
        }),
      });

      if (!res.ok) {
        const msg = await parseErrorMessage(res, "Failed to link repository.");
        setError(msg);
        return;
      }

      const data = await res.json();
      setLinkedRepoName(data.repo?.repoName || data.session?.githubRepoName);
      router.push("/game/dashboard");
    } catch {
      setError("Could not connect to the backend server. Make sure it is running.");
    } finally {
      setIsLinking(false);
    }
  };

  if (status === "loading") {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-surface">
        <Loader2 className="w-7 h-7 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] flex items-center justify-center py-12 px-4 sm:px-6 bg-surface">
      <div className="max-w-xl w-full space-y-6">
        <header className="text-center space-y-2">
          <div className="w-12 h-12 rounded-lg bg-[#e8f8ee] border border-[#b4e8c6] flex items-center justify-center mx-auto mb-3">
            <GitBranch className="w-6 h-6 text-primary" />
          </div>
          <h1 className="text-3xl font-extrabold text-ink tracking-tight">
            Import GitHub Repository
          </h1>
          <p className="text-[15px] text-body max-w-md mx-auto">
            Paste any public GitHub URL or <span className="font-mono text-ink">owner/repo</span>{" "}
            to verify and link it for AI scoring.
          </p>
        </header>

        <div className="glass-card rounded-xl p-7 sm:p-9 shadow-lg">
          {selectedProblem && (
            <div className="mb-5 rounded-lg bg-[#e8f8ee] border border-[#b4e8c6] px-3.5 py-2.5 flex items-center gap-2 text-[13px] text-primary">
              <BookmarkCheck className="w-4 h-4 shrink-0" />
              <span className="truncate">
                Submitting for: <strong>{selectedProblem.title}</strong>
              </span>
            </div>
          )}
          <form onSubmit={handleImport} className="space-y-5">
            {error && (
              <div className="flex items-start gap-2.5 bg-red-50 border border-red-200 rounded-md p-3.5 text-[13px] text-danger">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-2">
              <label
                htmlFor="repo-input"
                className="block text-[12px] font-mono font-bold text-charcoal uppercase tracking-widest"
              >
                GitHub URL or owner/repo
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Link2 className="w-4 h-4 text-mute absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="repo-input"
                    type="text"
                    placeholder="https://github.com/username/project or username/project"
                    value={repoInput}
                    onChange={(e) => {
                      setRepoInput(e.target.value);
                      if (verifiedRepo) setVerifiedRepo(null);
                    }}
                    className="w-full bg-surface-soft border border-hairline-strong py-3 pl-10 pr-4 text-ink placeholder:text-stone focus:outline-none focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all text-[14px] rounded-md font-mono"
                    required
                  />
                </div>
                <button
                  type="button"
                  onClick={handleVerify}
                  disabled={isVerifying || !repoInput.trim()}
                  className="px-4 py-3 rounded-md border border-hairline-strong bg-white hover:border-primary hover:text-primary text-ink font-semibold text-[14px] flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer shrink-0"
                >
                  {isVerifying ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <SearchCheck className="w-4 h-4" />
                  )}
                  Verify
                </button>
              </div>
            </div>

            {verifiedRepo && (
              <div className="rounded-lg bg-[#f2fbf5] border border-[#9be0b5] p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {verifiedRepo.ownerAvatar && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={verifiedRepo.ownerAvatar}
                        alt={verifiedRepo.repoName}
                        className="w-10 h-10 rounded-md border border-[#b4e8c6] shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="font-mono font-bold text-[14px] text-ink truncate">
                        {verifiedRepo.repoName}
                      </div>
                      <div className="text-[12px] text-body line-clamp-2">
                        {verifiedRepo.description}
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-primary text-white text-[11px] font-semibold shrink-0">
                    <CheckCircle2 className="w-3 h-3" /> Public
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-[12px] font-mono text-mute pt-2 border-t border-[#cbead6]">
                  <span className="inline-flex items-center gap-1">
                    <Code2 className="w-3.5 h-3.5 text-primary" />
                    {verifiedRepo.language}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 text-amber-500" />
                    {verifiedRepo.stars}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <GitFork className="w-3.5 h-3.5 text-mute" />
                    {verifiedRepo.forks}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <GitBranch className="w-3.5 h-3.5 text-primary" />
                    {verifiedRepo.defaultBranch}
                  </span>
                </div>
              </div>
            )}

            <div className="rounded-md bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-2.5 text-[13px] text-amber-800">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Only <strong>public</strong> GitHub repositories can be imported
                and evaluated. Supports full URLs, <code>.git</code> URLs, or{" "}
                <code>owner/repo</code>.
              </span>
            </div>

            <button
              type="submit"
              disabled={isLinking}
              className="btn-primary-glow w-full py-3 rounded-md font-semibold text-[15px] disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              {isLinking ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Verifying &amp; linking...
                </>
              ) : (
                <>
                  Link Repository &amp; Continue <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
