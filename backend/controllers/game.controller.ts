import GameSession from '../models/GameSession';
import Leaderboard from '../models/Leaderboard';
import { connectToDatabase } from '../config/mongodb';
import { GoogleGenAI } from '@google/genai';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env.local') });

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

  // Support shorthand: owner/repo
  const shorthandMatch = raw.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?\/?$/);
  if (shorthandMatch) {
    const owner = shorthandMatch[1];
    const repo = shorthandMatch[2];
    return {
      repoName: `${owner}/${repo}`,
      repoUrl: `https://github.com/${owner}/${repo}`,
    };
  }

  // Normalize URLs without protocol (e.g. github.com/owner/repo)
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
      updatedAt: data.updated_at as string,
      ownerAvatar: data.owner?.avatar_url as string | undefined,
    },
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
      });
    } else {
      activeSession.githubRepoUrl = verifyResult.repo.repoUrl;
      activeSession.githubRepoName = verifyResult.repo.repoName;
      if (stackValue) {
        activeSession.stack = stackValue;
      } else if (!activeSession.stack) {
        activeSession.stack = 'General';
      }
      if (paceValue) {
        activeSession.pace = paceValue;
      } else if (!activeSession.pace) {
        activeSession.pace = 'MEDIUM';
      }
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

    const repoName = activeSession.githubRepoName;
    const accessToken = req.accessToken;

    let codeContext = `Repository: ${repoName}\n`;

    // Fetch repo metadata & README for richer context
    const metaResult = await fetchGithubRepoMeta(repoName, accessToken);
    if (metaResult.ok) {
      codeContext += `Description: ${metaResult.repo.description}\n`;
      codeContext += `Primary Language: ${metaResult.repo.language}\n`;
      codeContext += `Stars: ${metaResult.repo.stars}, Forks: ${metaResult.repo.forks}\n\n`;
    }

    try {
      const readmeRes = await fetch(`https://api.github.com/repos/${repoName}/readme`, {
        headers: buildGithubHeaders(accessToken, 'application/vnd.github.raw+json'),
      });
      if (readmeRes.ok) {
        const readmeText = await readmeRes.text();
        codeContext += `README excerpt:\n${readmeText.slice(0, 4000)}\n\n`;
      }
    } catch (e) {
      console.warn('Could not fetch README:', e);
    }

    // Fetch recent commits & latest diff
    try {
      const commitsRes = await fetch(
        `https://api.github.com/repos/${repoName}/commits?per_page=5`,
        { headers: buildGithubHeaders(accessToken) }
      );

      if (commitsRes.ok) {
        const commits = await commitsRes.json();
        if (Array.isArray(commits) && commits.length > 0) {
          const messages = commits
            .map((c: any) => `- ${c.commit?.message?.split('\n')[0] || 'commit'}`)
            .join('\n');
          codeContext += `Recent Commits:\n${messages}\n\n`;

          const latestCommitSha = commits[0].sha;
          const diffRes = await fetch(
            `https://api.github.com/repos/${repoName}/commits/${latestCommitSha}`,
            { headers: buildGithubHeaders(accessToken, 'application/vnd.github.v3.diff') }
          );

          if (diffRes.ok) {
            const diffText = await diffRes.text();
            codeContext += `Latest Commit Diff:\n\`\`\`diff\n${diffText.slice(0, 12000)}\n\`\`\`\n`;
          }
        }
      }
    } catch (e) {
      console.warn('Error fetching commits/diff:', e);
    }

    let evaluation: {
      score: {
        innovation: number;
        execution: number;
        design: number;
        pitch: number;
        bonus: number;
      };
      feedback: string;
      totalScore?: number;
    };

    const problemToJudge =
      problem ||
      activeSession.problem || {
        title: `Open Hackathon Build (${repoName})`,
      };

    if (!process.env.GEMINI_API_KEY) {
      evaluation = {
        score: { innovation: 82, execution: 88, design: 84, pitch: 79, bonus: 42 },
        feedback: `Repository ${repoName} was successfully fetched from GitHub! Add GEMINI_API_KEY to enable live AI judging.`,
      };
    } else {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const prompt = `
You are an expert Hackathon AI judge evaluating a developer's GitHub repository.
Problem Statement:
${JSON.stringify(problemToJudge, null, 2)}

GitHub Repository Context:
${codeContext}

Evaluate their code based on quality, originality, execution, and how well they solved the problem.
Be constructive, specific, and fair.
Return ONLY a valid JSON object matching this exact structure:
{
  "score": {
    "innovation": (integer 0-100),
    "execution": (integer 0-100),
    "design": (integer 0-100),
    "pitch": (integer 0-100),
    "bonus": (integer 0-100)
  },
  "feedback": "A 2-3 sentence engaging feedback message directly addressing the developer and referencing their repo."
}
`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: { responseMimeType: 'application/json' },
      });

      const text = response.text;
      if (!text) throw new Error('No text returned from Gemini');
      evaluation = JSON.parse(text);
    }

    const clamp = (n: unknown) => Math.max(0, Math.min(100, Math.round(Number(n) || 0)));
    evaluation.score = {
      innovation: clamp(evaluation.score.innovation),
      execution: clamp(evaluation.score.execution),
      design: clamp(evaluation.score.design),
      pitch: clamp(evaluation.score.pitch),
      bonus: clamp(evaluation.score.bonus),
    };

    const totalScore =
      evaluation.score.innovation +
      evaluation.score.execution +
      evaluation.score.design +
      evaluation.score.pitch +
      evaluation.score.bonus;

    evaluation.totalScore = totalScore;
    activeSession.currentScore = totalScore;
    activeSession.analysisResult = evaluation.feedback;
    await activeSession.save();

    // Update Leaderboard (keep the user's highest score)
    const existingEntry = await Leaderboard.findOne({ userId: req.userId });
    if (!existingEntry) {
      await Leaderboard.create({
        userId: req.userId,
        score: totalScore,
      });
    } else if (totalScore > existingEntry.score) {
      existingEntry.score = totalScore;
      await existingEntry.save();
    }

    return res.json(evaluation);
  } catch (error: any) {
    console.error('Error scoring code:', error);
    return res.status(500).json({ error: error?.message || 'Internal server error during scoring.' });
  }
};
