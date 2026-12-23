"use client";

import { useSession } from "next-auth/react";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Copy, Check, Loader2, CheckCircle2, AlertCircle, Lock } from "lucide-react";

export default function CompleteRegistrationPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin");
    }
  }, [status, router]);

  const hackerId = session?.user
    ? (session.user as { hackerId?: string }).hackerId || "HACK-XXXX"
    : "HACK-XXXX";

  const handleCopy = () => {
    navigator.clipboard.writeText(hackerId);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      setError("Password must be at least 6 characters long");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/set-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const data = await res.json();

      if (res.ok) {
        setSuccess(true);
        setTimeout(() => {
          router.push("/auth/signin?tab=login");
        }, 2000);
      } else {
        setError(data.error || "Failed to set password");
      }
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  if (status === "loading" || !session?.user) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-surface">
        <Loader2 className="w-7 h-7 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 sm:p-6 bg-surface">
      <div className="w-full max-w-md glass-card rounded-xl p-8 shadow-lg">
        <div className="text-center mb-7">
          <div className="w-12 h-12 rounded-lg bg-[#e8f8ee] border border-[#b4e8c6] flex items-center justify-center mx-auto mb-4">
            <KeyRound className="w-6 h-6 text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-ink">Complete Registration</h1>
          <p className="text-[14px] text-body mt-1.5">
            Set a password to secure your Hacker ID for future sign-ins.
          </p>
        </div>

        {success ? (
          <div className="bg-[#e8f8ee] border border-[#b4e8c6] rounded-lg p-6 text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-primary mx-auto" />
            <h3 className="text-primary font-bold text-[17px]">Password Saved</h3>
            <p className="text-body text-[14px]">Redirecting you to log in...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="bg-surface-soft rounded-lg p-4 border border-hairline flex items-center justify-between gap-4">
              <div>
                <p className="text-mute text-[11px] font-mono uppercase tracking-widest mb-1">
                  Your Game ID
                </p>
                <p className="text-primary font-mono text-lg font-bold">{hackerId}</p>
                <p className="text-mute text-[12px] mt-1">
                  Save this ID for your arena profile.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="p-2.5 rounded-md border border-hairline-strong bg-white hover:border-primary transition-colors text-ink shrink-0 cursor-pointer"
                title="Copy Game ID"
              >
                {isCopied ? (
                  <Check className="w-4 h-4 text-primary" />
                ) : (
                  <Copy className="w-4 h-4 text-body" />
                )}
              </button>
            </div>

            {error && (
              <div className="flex items-start gap-2.5 bg-red-50 border border-red-200 rounded-md p-3.5 text-[13px] text-danger">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-[13px] font-semibold text-charcoal mb-1.5">
                Set a Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-mute absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  placeholder="Minimum 6 characters"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-surface-soft text-ink border border-hairline-strong rounded-md py-2.5 pl-10 pr-3.5 text-[15px] placeholder:text-stone focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="btn-primary-glow w-full py-3 rounded-md text-[15px] font-semibold flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Saving...
                </>
              ) : (
                "Save Password"
              )}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
