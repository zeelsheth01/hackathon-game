import Link from "next/link";

export function Footer() {
  return (
    <footer className="bg-surface-dark text-on-dark-mute py-12 px-4 sm:px-6 border-t border-[#1e293b]">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="font-extrabold text-[16px] tracking-tight text-white whitespace-nowrap">
              HACKATHON GAME
            </span>
            <span className="inline-block w-2.5 h-3.5 bg-accent rounded-[2px]" />
          </div>
          <span className="text-xs text-[#6e7f93] hidden sm:inline">|</span>
          <span className="font-mono text-[12px] text-[#8a9bb0]">
            Built with Next.js, Express, MongoDB &amp; Gemini AI
          </span>
        </div>

        <div className="flex items-center gap-6 text-[13px] font-medium text-[#b3c0cf]">
          <Link href="/game" className="hover:text-accent transition-colors">
            Compete
          </Link>
          <Link href="/leaderboard" className="hover:text-accent transition-colors">
            Leaderboard
          </Link>
          <Link href="/auth/signin" className="hover:text-accent transition-colors">
            Sign In
          </Link>
        </div>
      </div>
    </footer>
  );
}
