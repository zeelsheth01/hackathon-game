import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

const FALLBACK_PROBLEMS = [
  {
    id: "prob-devops-radar",
    title: "Real-Time Incident Pulse",
    description:
      "Build a lightweight status and incident dashboard that aggregates service health checks, highlights outages instantly, and lets teams post live status updates.",
    category: "Developer Tools",
    difficulty: "intermediate" as const,
    constraints: [
      "Must display live status indicators with timestamps.",
      "Include filtering by service severity or status.",
      "Ship a clean README describing setup and architecture.",
    ],
    bonusObjectives: [
      "Add webhook or mock alert simulation.",
      "Provide a shareable public status page route.",
    ],
  },
  {
    id: "prob-ai-study",
    title: "Smart Study Sprint Companion",
    description:
      "Create an interactive web app that turns any pasted notes or documentation into bite-sized quiz cards, tracks streak progress, and adapts focus timers.",
    category: "Productivity",
    difficulty: "beginner" as const,
    constraints: [
      "Persist quiz history or session progress locally or in a database.",
      "Keep the core quiz flow usable in under 3 clicks.",
      "Responsive layout working cleanly on mobile and desktop.",
    ],
    bonusObjectives: [
      "Add keyboard shortcuts for rapid flashcard review.",
      "Include summary analytics showing weak topics.",
    ],
  },
  {
    id: "prob-collab-board",
    title: "Hackathon Team Pitch Board",
    description:
      "Design a crisp project showcase board where teams pitch ideas, collect upvotes, tag required skills, and track build milestones in real time.",
    category: "Collaboration",
    difficulty: "intermediate" as const,
    constraints: [
      "Allow creating, editing, and filtering project ideas.",
      "Support skill/tech tags for quick discovery.",
      "Include clear empty, loading, and error states.",
    ],
    bonusObjectives: [
      "Add live sorting by trending votes and newest.",
      "Export a summary card or markdown pitch snippet.",
    ],
  },
];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const tech: string[] = Array.isArray(body?.tech) ? body.tech : [];
    const pace: string = body?.pace || "MEDIUM";

    const difficultyMap: Record<string, "beginner" | "intermediate" | "advanced"> = {
      LOW: "beginner",
      MEDIUM: "intermediate",
      HIGH: "advanced",
    };
    const difficulty = difficultyMap[pace] || "intermediate";

    if (process.env.GEMINI_API_KEY) {
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        const prompt = `
Generate ONE creative, practical hackathon problem statement.
Preferred tech stack: ${tech.length > 0 ? tech.join(", ") : "Any modern web stack"}
Difficulty / pace: ${pace} (${difficulty})

Return ONLY valid JSON matching this exact shape:
{
  "id": "short-kebab-id",
  "title": "Catchy 3-6 word title",
  "description": "2 concise sentences explaining what to build.",
  "category": "e.g. Developer Tools, AI, FinTech, Productivity",
  "difficulty": "${difficulty}",
  "constraints": ["3 concise realistic constraints"],
  "bonusObjectives": ["2 concise bonus objectives"]
}
`;
        const response = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: prompt,
          config: { responseMimeType: "application/json" },
        });

        const text = response.text;
        if (text) {
          const parsed = JSON.parse(text);
          if (parsed?.title && parsed?.description) {
            return NextResponse.json({
              id: parsed.id || `prob-${Date.now()}`,
              title: parsed.title,
              description: parsed.description,
              category: parsed.category || "Hackathon",
              difficulty: parsed.difficulty || difficulty,
              constraints: Array.isArray(parsed.constraints) ? parsed.constraints : [],
              bonusObjectives: Array.isArray(parsed.bonusObjectives) ? parsed.bonusObjectives : [],
            });
          }
        }
      } catch (aiErr) {
        console.warn("Gemini problem generation failed, using fallback:", aiErr);
      }
    }

    // Reliable fallback tailored with selected stack & difficulty
    const picked =
      FALLBACK_PROBLEMS[Math.floor(Math.random() * FALLBACK_PROBLEMS.length)];
    return NextResponse.json({
      ...picked,
      id: `${picked.id}-${Date.now()}`,
      difficulty,
      constraints:
        tech.length > 0
          ? [`Build using your chosen stack: ${tech.join(", ")}.`, ...picked.constraints.slice(0, 2)]
          : picked.constraints,
    });
  } catch (error) {
    console.error("Generate problem error:", error);
    return NextResponse.json({ error: "Failed to generate problem" }, { status: 500 });
  }
}
