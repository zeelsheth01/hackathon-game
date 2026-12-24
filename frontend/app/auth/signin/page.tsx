"use client";

import { signIn } from "next-auth/react";
import { useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import {
  Loader2,
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  User,
  Copy,
  Check,
} from "lucide-react";

const DEMO_EMAIL = "demo.hacker@test.com";
const DEMO_PASSWORD = "DemoPass123";

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-surface">
          <Loader2 className="w-7 h-7 text-primary animate-spin" />
        </div>
      }
    >
      <SignInContent />
    </Suspense>
  );
}

function SignInContent() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const loginWithCredentials = async (targetEmail: string, targetPassword: string) => {
    setError("");
    const trimmedEmail = targetEmail.trim().toLowerCase();
    if (!trimmedEmail || targetPassword.length < 6) {
      setError("Enter a valid email and a password of at least 6 characters.");
      return;
    }

    setIsLoading(true);
    try {
      const result = await signIn("credentials", {
        email: trimmedEmail,
        password: targetPassword,
        redirect: false,
      });

      if (result?.error) {
        setError(result.error);
        setIsLoading(false);
      } else {
        router.push("/game");
        router.refresh();
      }
    } catch {
      setError("Could not sign in right now. Please try again.");
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await loginWithCredentials(email, password);
  };

  const handleFillDemo = () => {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    setError("");
  };

  const handleCopyDemo = async () => {
    try {
      await navigator.clipboard.writeText(`Email: ${DEMO_EMAIL}\nPassword: ${DEMO_PASSWORD}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard errors in restricted contexts
    }
  };

  const handleDemoLogin = async () => {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    await loginWithCredentials(DEMO_EMAIL, DEMO_PASSWORD);
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-4 sm:p-6 bg-surface">
      <div className="w-full max-w-md glass-card rounded-xl p-7 sm:p-9 shadow-lg">
        <div className="text-center mb-7">
          <div className="inline-flex items-center gap-1.5 mb-3">
            <span className="font-extrabold text-[20px] tracking-tight text-ink whitespace-nowrap">
              HACKATHON GAME
            </span>
            <span className="inline-block w-3 h-4.5 bg-accent rounded-[2px]" />
          </div>
          <p className="text-[14px] text-body mt-1.5">
            One quick step — enter your email and password.
          </p>
        </div>

        {error && (
          <div className="mb-5 flex items-start gap-2.5 bg-red-50 border border-red-200 rounded-md p-3.5 text-[13px] text-danger">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="block text-[13px] font-semibold text-charcoal mb-1.5"
            >
              Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-mute absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-surface-soft text-ink border border-hairline-strong rounded-md py-2.5 pl-10 pr-3.5 text-[15px] placeholder:text-stone focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-[13px] font-semibold text-charcoal mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-mute absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Min. 6 characters"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-surface-soft text-ink border border-hairline-strong rounded-md py-2.5 pl-10 pr-11 text-[15px] placeholder:text-stone focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-mute hover:text-ink transition-colors cursor-pointer"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="btn-primary-glow w-full mt-2 py-3 rounded-md text-[15px] font-semibold flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Signing you in...
              </>
            ) : (
              <>
                Continue <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Quick Demo Login Card */}
        <div className="mt-6 rounded-2xl bg-[#eaf7ef] border border-[#b7e6c9] p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 text-[13px] font-bold text-primary">
              <User className="w-4 h-4" />
              Demo Credentials
            </div>
            <button
              type="button"
              onClick={handleCopyDemo}
              className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-body hover:text-ink transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-primary" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy
                </>
              )}
            </button>
          </div>

          <div className="rounded-xl bg-white border border-[#cfead9] px-4 py-3 space-y-1.5 font-mono text-[13px]">
            <div className="flex items-center justify-between gap-3">
              <span className="text-mute">Email:</span>
              <span className="font-bold text-ink truncate">{DEMO_EMAIL}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-mute">Password:</span>
              <span className="font-bold text-ink">{DEMO_PASSWORD}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleFillDemo}
              disabled={isLoading}
              className="px-3 py-2.5 rounded-xl bg-white border border-[#c5e2d0] hover:border-primary text-[13px] font-semibold text-ink transition-colors disabled:opacity-50 cursor-pointer"
            >
              Fill Credentials
            </button>
            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={isLoading}
              className="btn-primary-glow px-3 py-2.5 rounded-xl text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-50 cursor-pointer"
            >
              Instant Login
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>
        </div>

        <div className="mt-4 rounded-md bg-[#e8f8ee] border border-[#b4e8c6] px-3.5 py-2.5 flex items-center gap-2 text-[12px] text-primary">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            New here? Entering a new email automatically creates your account.
          </span>
        </div>
      </div>
    </main>
  );
}
