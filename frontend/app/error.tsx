"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Terminal, RotateCcw } from "lucide-react";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Production Error Caught:", error);
  }, [error]);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-surface flex flex-col items-center justify-center p-6 text-center">
      <div className="glass-card rounded-xl p-10 max-w-md w-full border border-red-200 shadow-lg">
        <div className="w-16 h-16 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center mx-auto mb-6">
          <AlertTriangle className="w-8 h-8 text-danger" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-ink mb-3">
          System Fault Detected
        </h1>
        <p className="text-body text-[15px] leading-relaxed mb-8">
          The simulation hit an unexpected runtime error. We logged the trace
          for the maintainers.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={() => reset()}
            className="btn-primary-glow px-5 py-2.5 font-semibold rounded-md flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Retry
          </button>
          <Link
            href="/"
            className="px-5 py-2.5 bg-white border border-hairline-strong text-ink font-semibold rounded-md hover:bg-surface transition-colors flex items-center justify-center gap-2"
          >
            <Terminal className="w-4 h-4 text-primary" />
            Go Home
          </Link>
        </div>
      </div>
    </div>
  );
}
