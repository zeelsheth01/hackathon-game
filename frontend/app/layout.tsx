import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/frontend/components/providers";
import { Navbar } from "@/frontend/components/layout/Navbar";

export const metadata: Metadata = {
  title: "HACKATHON GAME | AI-Judged Hackathon Simulation",
  description:
    "A high-stakes developer hackathon platform. Build your stack, ship real GitHub code, face AI judges, and climb the global leaderboard.",
  openGraph: {
    title: "HACKATHON GAME",
    description:
      "Build your stack and impress the AI judges in this technical hackathon simulation.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "HACKATHON GAME",
    description: "The AI-judged technical hackathon simulation.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased min-h-screen flex flex-col bg-canvas text-ink">
        <Providers>
          <Navbar />
          <div className="flex-1 flex flex-col">{children}</div>
        </Providers>
      </body>
    </html>
  );
}
