import GameSession, { IGameSession, IRepoSignals, ITwistEvent } from '../models/GameSession';
import Leaderboard from '../models/Leaderboard';
import { connectToDatabase } from '../config/mongodb';
import { GoogleGenAI } from '@google/genai';
import mongoose from 'mongoose';
import crypto from 'crypto';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env.local') });

const TWIST_POOL: Omit<ITwistEvent, 'completed' | 'triggeredAt'>[] = [
  {
    id: 'twist-dark-mode',
    title: 'Scope Creep: Dark Mode Toggle',
    description: 'Judges loved the MVP—now add a theme/dark-mode toggle or CSS color-scheme switch before demo time.',
    bonusPoints: 30,
    type: 'scope_creep',
  },
  {
    id: 'twist-tests',
    title: 'Judge Twist: Automated Tests',
    description: 'Reliability matters! Add unit or API tests (Jest, Vitest, Pytest, or Go test) covering your core logic.',
    bonusPoints: 40,
    type: 'twist',
  },
  {
    id: 'twist-ci',
    title: 'Crisis Alert: Ship CI/CD',
    description: 'Before the pitch, add a GitHub Actions workflow under .github/workflows to verify builds automatically.',
    bonusPoints: 35,
    type: 'crisis',
  },
  {
    id: 'twist-readme',
    title: 'VC Request: Demo-Ready README',
    description: 'Investors are reading your repo! Add setup steps, architecture overview, and screenshots/live URL to README.md.',
    bonusPoints: 25,
    type: 'twist',
  },
  {
    id: 'twist-mobile',
    title: 'Scope Creep: Mobile Polish & A11y',
    description: 'A judge opened your app on their phone! Add responsive breakpoints and proper aria-label attributes.',
    bonusPoints: 30,
    type: 'scope_creep',
  },
  {
    id: 'twist-rate-limit',
    title: 'Crisis Alert: API Hardening',
    description: 'Traffic spiked on launch day! Add input validation, error boundaries, or rate limiting to critical endpoints.',
    bonusPoints: 40,
    type: 'crisis',
  },
];

function buildGithubHeaders(accessToken?: string, accept = 'application/vnd.github+json') {
  const headers: Record<string, string> = {
    Accept: accept,
    'User-Agent': 'Hackathon-Game-App',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  const token = accessToken || process.env.GITHUB_TOKEN;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export function parseGithubRepoInput(input: string): { repoName: string; repoUrl: string } | null {
  const raw = input.trim();
  if (!raw) return null;

  const shorthandMatch = raw.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?\/?$/);
  if (shorthandMatch) {
    const owner = shorthandMatch[1];
    const repo = shorthandMatch[2];
    return {
      repoName: `${owner}/${repo}`,
      repoUrl: `https://github.com/${owner}/${repo}`,
    };
  }

  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const urlObj = new URL(withProtocol);
    const hostname = urlObj.hostname.toLowerCase().replace(/^www\./, '');
    if (hostname !== 'github.com') return null;

    const parts = urlObj.pathname.split('/').filter(Boolean);
    if (parts.length < 2) return null;

    const owner = parts[0];
    const repo = parts[1].replace(/\.git$/i, '');
    if (!owner || !repo) return null;

    return {
      repoName: `${owner}/${repo}`,
      repoUrl: `https://github.com/${owner}/${repo}`,
    };
  } catch {
    return null;
  }
}

async function fetchGithubRepoMeta(repoName: string, accessToken?: string) {
  const res = await fetch(`https://api.github.com/repos/${repoName}`, {
    headers: buildGithubHeaders(accessToken),
  });

  if (res.status === 404) {
    return {
      ok: false as const,
      status: 404,
      error: 'Repository not found or it is private. Please make sure the repo is public and spelled correctly.',
    };
  }

  if (res.status === 403 || res.status === 429) {
    return {
      ok: false as const,
      status: 429,
      error: 'GitHub API rate limit reached. Please wait a minute and try again.',
    };
  }

  if (!res.ok) {
    return {
      ok: false as const,
      status: res.status,
      error: `Could not verify repository on GitHub (HTTP ${res.status}).`,
    };
  }

  const data = await res.json();
  if (data.private) {
    return {
      ok: false as const,
      status: 403,
      error: 'This repository is private. Please change its visibility to Public so AI judges can inspect it.',
    };
  }

  return {
    ok: true as const,
    repo: {
      repoName: data.full_name as string,
      repoUrl: data.html_url as string,
      description: (data.description as string) || 'No description provided.',
      language: (data.language as string) || 'Unknown',
      stars: Number(data.stargazers_count || 0),
      forks: Number(data.forks_count || 0),
      defaultBranch: (data.default_branch as string) || 'main',
      hasLicense: Boolean(data.license),
      updatedAt: data.updated_at as string,
      ownerAvatar: data.owner?.avatar_url as string | undefined,
    },
  };
}

async function collectRepoSignals(
  repoName: string,
  meta: {
    language: string;
    stars: number;
    forks: number;
    defaultBranch: string;
    hasLicense: boolean;
  },
  accessToken?: string
): Promise<{ signals: IRepoSignals; readmeText: string; commitMessages: string[]; latestSha?: string; latestMessage?: string; diffText: string }> {
  let hasReadme = false;
  let hasTests = false;
  let hasCI = false;
  let fileCount = 0;
  let typescriptRatio = 0;
  let commitCount = 0;
  let readmeText = '';
  let commitMessages: string[] = [];
  let latestSha: string | undefined;
  let latestMessage: string | undefined;
  let diffText = '';

  const [readmeRes, treeRes, langsRes, commitsRes] = await Promise.allSettled([
    fetch(`https://api.github.com/repos/${repoName}/readme`, {
      headers: buildGithubHeaders(accessToken, 'application/vnd.github.raw+json'),
    }),
    fetch(`https://api.github.com/repos/${repoName}/git/trees/${meta.defaultBranch}?recursive=1`, {
      headers: buildGithubHeaders(accessToken),
    }),
    fetch(`https://api.github.com/repos/${repoName}/languages`, {
      headers: buildGithubHeaders(accessToken),
    }),
    fetch(`https://api.github.com/repos/${repoName}/commits?per_page=15`, {
      headers: buildGithubHeaders(accessToken),
    }),
  ]);

  if (readmeRes.status === 'fulfilled' && readmeRes.value.ok) {
    hasReadme = true;
    readmeText = await readmeRes.value.text();
  }

  if (treeRes.status === 'fulfilled' && treeRes.value.ok) {
    const treeData = await treeRes.value.json();
    const items: Array<{ path?: string; type?: string }> = Array.isArray(treeData.tree)
      ? treeData.tree
      : [];
    const blobs = items.filter((item) => item.type === 'blob');
    fileCount = blobs.length;
    hasTests = blobs.some((item) =>
      /(^|\/)(__tests__|tests?|spec)(\/|$)|\.(test|spec)\.[jt]sx?$|_test\.go$|test_.*\.py$/i.test(
        item.path || ''
      )
    );
    hasCI = blobs.some((item) =>
      /^\.github\/workflows\/.+\.ya?ml$/i.test(item.path || '')
    );
    if (!hasReadme) {
      hasReadme = blobs.some((item) => /^readme(\.md|\.txt)?$/i.test(item.path || ''));
    }
  }

  if (langsRes.status === 'fulfilled' && langsRes.value.ok) {
    const langs: Record<string, number> = await langsRes.value.json();
    const totalBytes = Object.values(langs).reduce((a, b) => a + Number(b || 0), 0);
    if (totalBytes > 0) {
      const tsBytes = Number(langs.TypeScript || 0);
      typescriptRatio = Math.round((tsBytes / totalBytes) * 100);
    }
  }

  if (commitsRes.status === 'fulfilled' && commitsRes.value.ok) {
    const commits = await commitsRes.value.json();
    if (Array.isArray(commits)) {
      commitCount = commits.length;
      commitMessages = commits
        .slice(0, 6)
        .map((c: any) => c.commit?.message?.split('\n')[0] || 'commit');
      if (commits.length > 0) {
        latestSha = commits[0].sha;
        latestMessage = commits[0].commit?.message?.split('\n')[0];
        try {
          const diffRes = await fetch(
            `https://api.github.com/repos/${repoName}/commits/${latestSha}`,
            { headers: buildGithubHeaders(accessToken, 'application/vnd.github.v3.diff') }
          );
          if (diffRes.ok) {
            diffText = (await diffRes.text()).slice(0, 12000);
          }
        } catch {
          // Non-fatal
        }
      }
    }
  }

  // Deterministic objective quality score (0-100)
  let qualityScore = 20;
  if (hasReadme) qualityScore += 20;
  if (readmeText.length > 400) qualityScore += 10;
  if (hasTests) qualityScore += 18;
  if (hasCI) qualityScore += 12;
  if (meta.hasLicense) qualityScore += 5;
  if (typescriptRatio >= 30) qualityScore += 5;
  if (commitCount >= 5) qualityScore += 5;
  if (commitCount >= 10) qualityScore += 5;
  qualityScore = Math.min(100, qualityScore);

  return {
    signals: {
      hasReadme,
      hasTests,
      hasCI,
      hasLicense: meta.hasLicense,
      typescriptRatio,
      commitCount,
      fileCount,
      primaryLanguage: meta.language,
      stars: meta.stars,
      forks: meta.forks,
      qualityScore,
    },
    readmeText,
    commitMessages,
    latestSha,
    latestMessage,
    diffText,
  };
}

function clamp(n: unknown) {
  return Math.max(0, Math.min(100, Math.round(Number(n) || 0)));
}

async function evaluateSession(
  activeSession: IGameSession,
  problemOverride?: any,
  accessToken?: string
) {
  const repoName = activeSession.githubRepoName!;
  if (!activeSession.webhookToken) {
    activeSession.webhookToken = crypto.randomBytes(16).toString('hex');
  }

  const metaResult = await fetchGithubRepoMeta(repoName, accessToken);
  const meta = metaResult.ok
    ? metaResult.repo
    : {
        language: 'Unknown',
        stars: 0,
        forks: 0,
        defaultBranch: 'main',
        hasLicense: false,
        description: 'No description provided.',
      };

  const { signals, readmeText, commitMessages, latestSha, latestMessage, diffText } =
    await collectRepoSignals(repoName, meta, accessToken);

  const problemToJudge =
    problemOverride ||
    activeSession.problem || {
      title: `Open Hackathon Build (${repoName})`,
      description: 'Evaluate this repository for hackathon quality and engineering rigor.',
    };

  const twist = activeSession.twistEvent;

  let score = {
    innovation: 80,
    execution: Math.round(signals.qualityScore * 0.65 + 25),
    design: 82,
    pitch: signals.hasReadme ? 84 : 58,
    bonus: (signals.hasTests ? 25 : 0) + (signals.hasCI ? 20 : 0) + (twist ? 15 : 0),
  };

  let feedback = process.env.GEMINI_API_KEY
    ? `Evaluated ${repoName} using objective GitHub signals (quality ${signals.qualityScore}/100, ${signals.commitCount} recent commits).`
    : `Evaluated ${repoName} using objective GitHub signals (quality ${signals.qualityScore}/100, ${signals.commitCount} recent commits). Add GEMINI_API_KEY for full 3-judge AI critiques.`;
  let twistCompleted = twist ? twist.completed : false;

  let judges = [
    {
      id: 'judge-architect',
      name: 'Elena Vance',
      role: 'Principal Architect',
      persona: 'architect' as const,
      score: clamp(score.execution),
      verdict: signals.hasTests
        ? `Solid engineering hygiene on ${repoName} with ${signals.primaryLanguage} and automated tests present.`
        : `Structure looks promising, though adding tests and CI checks would raise production confidence.`,
      highlight: signals.hasCI ? 'CI workflow detected' : 'Needs CI workflow',
    },
    {
      id: 'judge-vc',
      name: 'Marcus Sterling',
      role: 'VC & Product Judge',
      persona: 'vc' as const,
      score: clamp(score.innovation),
      verdict: signals.hasReadme
        ? `Clear pitch framing for ${problemToJudge.title}. Focus the README hero section on real user impact and metrics.`
        : `Strong build effort, but without a README investors can’t grasp the value prop in 10 seconds.`,
      highlight: signals.hasReadme ? 'README ready' : 'Missing README',
    },
    {
      id: 'judge-reviewer',
      name: 'Nova Chen',
      role: 'Senior Code Reviewer',
      persona: 'reviewer' as const,
      score: clamp(score.design),
      verdict:
        signals.typescriptRatio > 40
          ? `Nice ${signals.typescriptRatio}% TypeScript coverage—ship fewer "misc fix" commits and your git log will read like poetry.`
          : `Works well enough to demo, now tighten type safety and split large modules before the judges zoom in.`,
      highlight: `${signals.commitCount} recent commits`,
    },
  ];

  let pitchDraft = {
    elevatorPitch: `${problemToJudge.title} tackles a real developer bottleneck using ${signals.primaryLanguage}. Built inside ${repoName} with ${signals.fileCount || 'modular'} files and rapid iterative commits, it delivers a crisp, demo-ready workflow.`,
    readmeCritique: signals.hasReadme
      ? 'README exists! Make it unstoppable by adding a 1-line tagline, architecture diagram, live demo link, and quickstart commands.'
      : 'No README detected. Adding a clear README with screenshots and setup steps is the fastest +25 pitch points you can earn.',
    devpostBullets: [
      `Built ${problemToJudge.title} powered by ${signals.primaryLanguage} (${signals.commitCount} tracked commits).`,
      `Verified repository quality score: ${signals.qualityScore}/100${signals.hasTests ? ' with automated test coverage' : ''}.`,
      `Next milestone: expand end-to-end polish and share live deployment link.`,
    ],
  };

  if (process.env.GEMINI_API_KEY) {
    try {
      const codeContext = [
        `Repository: ${repoName}`,
        `Description: ${'description' in meta ? meta.description : ''}`,
        `Objective Signals: ${JSON.stringify(signals)}`,
        `Recent Commits:\n${commitMessages.map((m) => `- ${m}`).join('\n') || '- none'}`,
        readmeText ? `README Excerpt:\n${readmeText.slice(0, 3500)}` : 'README: missing',
        diffText ? `Latest Commit Diff:\n\`\`\`diff\n${diffText}\n\`\`\`` : '',
      ]
        .filter(Boolean)
        .join('\n\n');

      const twistSection = twist
        ? `\nACTIVE HACKATHON TWIST EVENT (evaluate if completed):\n${JSON.stringify({
            title: twist.title,
            description: twist.description,
            bonusPoints: twist.bonusPoints,
          })}\n`
        : '';

      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const prompt = `
You are running a 3-judge AI Hackathon Panel evaluating a real GitHub repository.
Problem Statement:
${JSON.stringify(problemToJudge, null, 2)}
${twistSection}
Repository Context:
${codeContext}

Score fairly based on BOTH the objective repo signals AND the actual code/README/commits.
Return ONLY valid JSON matching this exact structure:
{
  "score": {
    "innovation": 0-100,
    "execution": 0-100,
    "design": 0-100,
    "pitch": 0-100,
    "bonus": 0-100
  },
  "feedback": "A crisp 2 sentence overall summary addressing the developer.",
  "twistCompleted": false,
  "judges": [
    {
      "id": "judge-architect",
      "name": "Elena Vance",
      "role": "Principal Architect",
      "persona": "architect",
      "score": 0-100,
      "verdict": "2 sentences focused on architecture, tests, scalability, and edge cases.",
      "highlight": "Short 2-4 word badge"
    },
    {
      "id": "judge-vc",
      "name": "Marcus Sterling",
      "role": "VC & Product Judge",
      "persona": "vc",
      "score": 0-100,
      "verdict": "2 sentences focused on originality, user value, and pitch clarity.",
      "highlight": "Short 2-4 word badge"
    },
    {
      "id": "judge-reviewer",
      "name": "Nova Chen",
      "role": "Senior Code Reviewer",
      "persona": "reviewer",
      "score": 0-100,
      "verdict": "2 witty but constructive sentences roasting flaws and praising real craft.",
      "highlight": "Short 2-4 word badge"
    }
  ],
  "pitchDraft": {
    "elevatorPitch": "A punchy 30-second spoken pitch tailored to this exact repo.",
    "readmeCritique": "2 concise sentences critiquing the README storytelling.",
    "devpostBullets": ["3 crisp copy-pasteable Devpost bullet points"]
  }
}
`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: { responseMimeType: 'application/json' },
      });

      const text = response.text;
      if (text) {
        const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
        const parsed = JSON.parse(cleaned);
        if (parsed?.score) score = parsed.score;
        if (parsed?.feedback) feedback = String(parsed.feedback);
        if (typeof parsed?.twistCompleted === 'boolean') twistCompleted = parsed.twistCompleted;
        if (Array.isArray(parsed?.judges) && parsed.judges.length === 3) {
          judges = parsed.judges.map((j: any) => ({
            id: String(j.id || `judge-${j.persona}`),
            name: String(j.name || 'AI Judge'),
            role: String(j.role || 'Judge'),
            persona: j.persona === 'vc' || j.persona === 'reviewer' ? j.persona : 'architect',
            score: clamp(j.score),
            verdict: String(j.verdict || ''),
            highlight: String(j.highlight || ''),
          }));
        }
        if (parsed?.pitchDraft) {
          pitchDraft = {
            elevatorPitch: String(parsed.pitchDraft.elevatorPitch || pitchDraft.elevatorPitch),
            readmeCritique: String(parsed.pitchDraft.readmeCritique || pitchDraft.readmeCritique),
            devpostBullets: Array.isArray(parsed.pitchDraft.devpostBullets)
              ? parsed.pitchDraft.devpostBullets.map(String)
              : pitchDraft.devpostBullets,
          };
        }
      }
    } catch (aiErr: any) {
      console.warn('Gemini evaluation fallback used:', aiErr?.message || aiErr);
    }
  }

  const normalizedScore = {
    innovation: clamp(score.innovation),
    execution: clamp(score.execution),
    design: clamp(score.design),
    pitch: clamp(score.pitch),
    bonus: clamp(score.bonus),
  };

  if (twist && twistCompleted && !twist.completed) {
    activeSession.twistEvent = {
      ...twist,
      completed: true,
    };
    normalizedScore.bonus = clamp(normalizedScore.bonus + (twist.bonusPoints || 0));
  }

  const totalScore =
    normalizedScore.innovation +
    normalizedScore.execution +
    normalizedScore.design +
    normalizedScore.pitch +
    normalizedScore.bonus;

  activeSession.currentScore = totalScore;
  activeSession.lastScoreBreakdown = normalizedScore;
  activeSession.analysisResult = feedback;
  activeSession.judges = judges;
  activeSession.pitchDraft = pitchDraft;
  activeSession.repoSignals = signals;

  const history = Array.isArray(activeSession.scoreHistory)
    ? [...activeSession.scoreHistory]
    : [];
  history.push({
    commitSha: latestSha ? latestSha.slice(0, 7) : undefined,
    commitMessage: latestMessage || 'Manual sync',
    totalScore,
    breakdown: normalizedScore,
    scoredAt: new Date(),
  });
  activeSession.scoreHistory = history.slice(-20);

  await activeSession.save();

  // Upsert Leaderboard (keep highest score)
  const existingEntry = await Leaderboard.findOne({ userId: activeSession.userId });
  if (!existingEntry) {
    await Leaderboard.create({
      userId: activeSession.userId,
      score: totalScore,
    });
  } else if (totalScore > existingEntry.score) {
    existingEntry.score = totalScore;
    await existingEntry.save();
  }

  return {
    score: normalizedScore,
    totalScore,
    feedback,
    judges,
    pitchDraft,
    repoSignals: signals,
    scoreHistory: activeSession.scoreHistory,
    twistEvent: activeSession.twistEvent || null,
    webhookToken: activeSession.webhookToken,
  };
}

export const verifyRepo = async (req: any, res: any) => {
  try {
    const rawInput = req.body?.repoUrl || req.body?.repoName || '';
    const parsed = parseGithubRepoInput(String(rawInput));

    if (!parsed) {
      return res.status(400).json({
        error: 'Enter a valid GitHub URL (e.g. https://github.com/owner/repo) or shorthand (owner/repo).',
      });
    }

    const result = await fetchGithubRepoMeta(parsed.repoName, req.headers['x-access-token']);
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }

    return res.json({ success: true, repo: result.repo });
  } catch (error) {
    console.error('Error verifying repo:', error);
    return res.status(500).json({ error: 'Unable to reach GitHub right now. Please try again.' });
  }
};

export const getActiveSession = async (req: any, res: any) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.userId)) {
      return res.status(400).json({ error: 'Invalid user ID format.' });
    }

    await connectToDatabase();

    const activeSession = await GameSession.findOne({
      userId: req.userId,
      status: 'IN_PROGRESS',
    }).sort({ updatedAt: -1, createdAt: -1 });

    if (activeSession && !activeSession.webhookToken) {
      activeSession.webhookToken = crypto.randomBytes(16).toString('hex');
      await activeSession.save();
    }

    return res.json({ session: activeSession || null });
  } catch (error) {
    console.error('Error fetching active session:', error);
    return res.status(500).json({ error: 'Failed to load game session.' });
  }
};

export const linkRepo = async (req: any, res: any) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.userId)) {
      return res.status(400).json({ error: 'Invalid user ID. Please sign out and sign back in.' });
    }

    const rawInput = req.body?.repoUrl || req.body?.repoName || '';
    const parsed = parseGithubRepoInput(String(rawInput));
    if (!parsed) {
      return res.status(400).json({
        error: 'Invalid GitHub repository URL. Use https://github.com/owner/repo or owner/repo.',
      });
    }

    const verifyResult = await fetchGithubRepoMeta(parsed.repoName, req.accessToken);
    if (!verifyResult.ok) {
      return res.status(verifyResult.status).json({ error: verifyResult.error });
    }

    const { stack, pace } = req.body || {};
    const stackValue = Array.isArray(stack)
      ? stack.filter(Boolean).join(', ').trim()
      : typeof stack === 'string'
      ? stack.trim()
      : '';
    const paceValue = typeof pace === 'string' && pace.trim() ? pace.trim() : '';

    await connectToDatabase();

    let activeSession = await GameSession.findOne({
      userId: req.userId,
      status: 'IN_PROGRESS',
    }).sort({ updatedAt: -1, createdAt: -1 });

    if (!activeSession) {
      activeSession = await GameSession.create({
        userId: req.userId,
        stack: stackValue || 'General',
        pace: paceValue || 'MEDIUM',
        githubRepoUrl: verifyResult.repo.repoUrl,
        githubRepoName: verifyResult.repo.repoName,
        webhookToken: crypto.randomBytes(16).toString('hex'),
      });
    } else {
      activeSession.githubRepoUrl = verifyResult.repo.repoUrl;
      activeSession.githubRepoName = verifyResult.repo.repoName;
      if (!activeSession.webhookToken) {
        activeSession.webhookToken = crypto.randomBytes(16).toString('hex');
      }
      if (stackValue) activeSession.stack = stackValue;
      else if (!activeSession.stack) activeSession.stack = 'General';
      if (paceValue) activeSession.pace = paceValue;
      else if (!activeSession.pace) activeSession.pace = 'MEDIUM';
      await activeSession.save();
    }

    return res.json({
      success: true,
      session: activeSession,
      repo: verifyResult.repo,
    });
  } catch (error: any) {
    console.error('Error linking repo:', error);
    return res.status(500).json({
      error: error?.message || 'Internal server error while linking repository.',
    });
  }
};

export const triggerTwist = async (req: any, res: any) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.userId)) {
      return res.status(400).json({ error: 'Invalid user ID.' });
    }

    await connectToDatabase();

    const activeSession = await GameSession.findOne({
      userId: req.userId,
      status: 'IN_PROGRESS',
    }).sort({ updatedAt: -1, createdAt: -1 });

    if (!activeSession) {
      return res.status(400).json({ error: 'Start a challenge or link a repo first.' });
    }

    const candidates = TWIST_POOL.filter((t) => t.id !== activeSession.twistEvent?.id);
    const chosen = candidates[Math.floor(Math.random() * candidates.length)] || TWIST_POOL[0];

    activeSession.twistEvent = {
      ...chosen,
      completed: false,
      triggeredAt: new Date(),
    };
    await activeSession.save();

    return res.json({ success: true, twistEvent: activeSession.twistEvent });
  } catch (error: any) {
    console.error('Error triggering twist:', error);
    return res.status(500).json({ error: error?.message || 'Failed to trigger twist event.' });
  }
};

export const scoreGame = async (req: any, res: any) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.userId)) {
      return res.status(400).json({ error: 'Invalid user ID. Please sign out and sign back in.' });
    }

    const { problem } = req.body || {};
    await connectToDatabase();

    const activeSession = await GameSession.findOne({
      userId: req.userId,
      status: 'IN_PROGRESS',
    }).sort({ updatedAt: -1, createdAt: -1 });

    if (!activeSession || !activeSession.githubRepoName) {
      return res.status(400).json({
        error: 'No linked repository found. Please import a GitHub repo first.',
      });
    }

    const evaluation = await evaluateSession(activeSession, problem, req.accessToken);
    return res.json(evaluation);
  } catch (error: any) {
    console.error('Error scoring code:', error);
    return res.status(500).json({ error: error?.message || 'Internal server error during scoring.' });
  }
};

export const handleGithubWebhook = async (req: any, res: any) => {
  try {
    const token = String(req.params.token || '').trim();
    if (!token) {
      return res.status(400).json({ error: 'Missing webhook token.' });
    }

    const eventType = String(req.headers['x-github-event'] || 'push');
    if (eventType === 'ping') {
      return res.json({ ok: true, message: 'HACKATHON GAME webhook connected!' });
    }

    await connectToDatabase();
    const activeSession = await GameSession.findOne({ webhookToken: token });
    if (!activeSession || !activeSession.githubRepoName) {
      return res.status(404).json({ error: 'Webhook token not found or no repo linked.' });
    }

    const evaluation = await evaluateSession(activeSession);
    return res.json({
      ok: true,
      event: eventType,
      repo: activeSession.githubRepoName,
      totalScore: evaluation.totalScore,
    });
  } catch (error: any) {
    console.error('Webhook scoring error:', error);
    return res.status(500).json({ error: error?.message || 'Webhook processing failed.' });
  }
};
