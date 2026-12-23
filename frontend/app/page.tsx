import { HeroSection } from "@/frontend/components/landing/HeroSection";
import { ArchitectureShowcase } from "@/frontend/components/landing/ArchitectureShowcase";
import { GuidanceSection } from "@/frontend/components/landing/GuidanceSection";
import { LiveTicker } from "@/frontend/components/landing/LiveTicker";
import { Footer } from "@/frontend/components/layout/Footer";
import { getRecentRuns } from "@/app/actions/getRecentRuns";
import { connection } from "next/server";

export default async function HomePage() {
  await connection();
  const recentRuns = await getRecentRuns();

  return (
    <main className="min-h-screen bg-canvas text-ink flex flex-col">
      <div className="flex-1">
        <HeroSection />
        <LiveTicker initialRuns={recentRuns} />
        <ArchitectureShowcase />
        <GuidanceSection />
      </div>
      <Footer />
    </main>
  );
}
