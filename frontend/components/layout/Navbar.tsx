"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { Trophy, Zap, LogOut, Menu, X, LayoutDashboard, Code2, Swords } from "lucide-react";
import { useState } from "react";
import { useGameStore } from "@/frontend/store";

const navItems = [
  { href: "/", label: "Overview", icon: Code2 },
  { href: "/game", label: "Compete", icon: Zap },
  { href: "/duels", label: "Duels", icon: Swords },
  { href: "/game/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
];

export function Navbar() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const resetGame = useGameStore((s) => s.resetGame);

  const handleSignOut = () => {
    resetGame();
    if (typeof window !== "undefined") {
      localStorage.removeItem("hackathon-game-storage");
    }
    signOut({ callbackUrl: "/" });
  };

  const hackerId = (session?.user as { hackerId?: string } | undefined)?.hackerId;

  // Hide navbar on auth pages for a clean login screen
  if (pathname?.startsWith("/auth")) {
    return null;
  }

  return (
    <header className="sticky top-0 z-50 w-full bg-white/95 backdrop-blur-md border-b border-hairline">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* HackerRank-inspired Brand Mark */}
        <Link href="/" className="flex items-center gap-1.5 group shrink-0">
          <span className="font-extrabold text-[17px] sm:text-[18px] tracking-tight text-ink whitespace-nowrap">
            HACKATHON GAME
          </span>
          <span className="inline-block w-3 h-4.5 bg-accent rounded-[2px] group-hover:scale-105 transition-transform" />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href ||
                  (item.href === "/game" && pathname === "/import");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex items-center gap-1.5 px-3.5 py-2 rounded-md text-[14px] font-medium transition-colors ${
                  isActive
                    ? "text-primary bg-primary/8 font-semibold"
                    : "text-body hover:text-ink hover:bg-surface"
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? "text-primary" : "text-mute"}`} />
                {item.label}
                {isActive && (
                  <span className="absolute bottom-[-13px] left-3 right-3 h-[3px] bg-primary rounded-t-full" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          {status === "authenticated" && session?.user ? (
            <>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-surface border border-hairline">
                <span className="w-2 h-2 rounded-full bg-accent-dark" />
                <span className="font-mono text-[12px] text-ink font-semibold">
                  {hackerId || session.user.name || "Hacker"}
                </span>
              </div>
              <button
                onClick={handleSignOut}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[13px] font-medium text-body hover:text-danger hover:bg-red-50 border border-transparent hover:border-red-200 transition-all cursor-pointer"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
                Log Out
              </button>
            </>
          ) : (
            <Link
              href="/auth/signin"
              className="btn-primary-glow px-5 py-2 rounded-md text-[14px] font-semibold"
            >
              Sign In
            </Link>
          )}
        </div>

        {/* Mobile Toggle */}
        <button
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden p-2 rounded-md border border-hairline bg-white text-ink hover:border-primary transition-colors"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="md:hidden border-t border-hairline bg-white px-4 py-4 space-y-1.5 shadow-lg">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-md text-[14px] font-medium transition-colors ${
                  isActive
                    ? "bg-primary/10 text-primary font-semibold"
                    : "text-body hover:text-ink hover:bg-surface"
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? "text-primary" : "text-mute"}`} />
                {item.label}
              </Link>
            );
          })}
          <div className="pt-3 mt-2 border-t border-hairline flex flex-col gap-2">
            {status === "authenticated" && session?.user ? (
              <>
                <div className="flex items-center gap-2 px-3.5 py-2 rounded-md bg-surface border border-hairline">
                  <span className="w-2 h-2 rounded-full bg-accent-dark" />
                  <span className="font-mono text-[13px] text-ink font-semibold">
                    {hackerId || session.user.name || "Hacker"}
                  </span>
                </div>
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    handleSignOut();
                  }}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-[14px] font-semibold text-danger bg-red-50 border border-red-200"
                >
                  <LogOut className="w-4 h-4" /> Log Out
                </button>
              </>
            ) : (
              <Link
                href="/auth/signin"
                onClick={() => setMobileOpen(false)}
                className="btn-primary-glow text-center px-4 py-2.5 rounded-md text-[14px] font-semibold"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
