import Link from "next/link";
import { Terminal, SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-surface flex flex-col items-center justify-center p-6 text-center">
      <div className="glass-card rounded-xl p-10 max-w-md w-full shadow-lg">
        <div className="w-16 h-16 rounded-xl bg-[#e8f8ee] border border-[#b4e8c6] flex items-center justify-center mx-auto mb-6">
          <SearchX className="w-8 h-8 text-primary" />
        </div>
        <h1 className="text-6xl font-extrabold font-mono text-primary mb-2 tracking-tight">
          404
        </h1>
        <h2 className="text-xl font-bold text-ink mb-2">Page Not Found</h2>
        <p className="text-body text-[15px] leading-relaxed mb-8">
          The requested route does not exist in this environment.
        </p>

        <Link
          href="/"
          className="btn-primary-glow inline-flex items-center justify-center gap-2 px-7 py-3 font-semibold rounded-md"
        >
          <Terminal className="w-4 h-4" />
          Return to Overview
        </Link>
      </div>
    </div>
  );
}
