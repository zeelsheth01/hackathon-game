import '../models/User';
import Leaderboard from '../models/Leaderboard';
import GameSession from '../models/GameSession';

async function buildUnifiedLeaderboard() {
  const [lbRows, scoredSessions] = await Promise.all([
    Leaderboard.find()
      .sort({ score: -1 })
      .populate('userId', 'name hackerId')
      .lean(),
    GameSession.find({ currentScore: { $gt: 0 } })
      .sort({ currentScore: -1, updatedAt: -1 })
      .populate('userId', 'name hackerId')
      .lean(),
  ]);

  const byUser = new Map<
    string,
    {
      id: string;
      score: number;
      repoName?: string;
      updatedAt: string;
      userId: { _id?: string; name?: string; hackerId?: string };
    }
  >();

  for (const row of lbRows as any[]) {
    const uid = row.userId?._id?.toString() || row.userId?.toString() || row._id.toString();
    const existing = byUser.get(uid);
    if (!existing || row.score > existing.score) {
      byUser.set(uid, {
        id: row._id.toString(),
        score: Number(row.score || 0),
        updatedAt: (row.updatedAt || row.createdAt || new Date()).toISOString(),
        userId:
          row.userId && typeof row.userId === 'object'
            ? {
                _id: uid,
                name: row.userId.name,
                hackerId: row.userId.hackerId,
              }
            : { _id: uid },
      });
    }
  }

  for (const session of scoredSessions as any[]) {
    const uid =
      session.userId?._id?.toString() ||
      session.userId?.toString() ||
      session._id.toString();
    const existing = byUser.get(uid);
    const sessionScore = Number(session.currentScore || 0);

    if (!existing) {
      byUser.set(uid, {
        id: session._id.toString(),
        score: sessionScore,
        repoName: session.githubRepoName || undefined,
        updatedAt: (session.updatedAt || session.createdAt || new Date()).toISOString(),
        userId:
          session.userId && typeof session.userId === 'object'
            ? {
                _id: uid,
                name: session.userId.name,
                hackerId: session.userId.hackerId,
              }
            : { _id: uid },
      });
    } else if (sessionScore >= existing.score) {
      existing.score = sessionScore;
      existing.repoName = session.githubRepoName || existing.repoName;
      existing.updatedAt = (
        session.updatedAt ||
        session.createdAt ||
        existing.updatedAt
      ).toString();
    } else if (!existing.repoName && session.githubRepoName) {
      existing.repoName = session.githubRepoName;
    }
  }

  return Array.from(byUser.values()).sort((a, b) => b.score - a.score);
}

export const getRecentRuns = async (_req: any, res: any) => {
  try {
    const all = await buildUnifiedLeaderboard();
    const recent = [...all]
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      )
      .slice(0, 10);

    res.json(recent);
  } catch (error) {
    console.error('Failed to fetch recent runs:', error);
    res.status(500).json({ error: 'Failed to fetch recent runs' });
  }
};

export const getTopScores = async (_req: any, res: any) => {
  try {
    const scores = await buildUnifiedLeaderboard();
    res.json(scores.slice(0, 50));
  } catch (error) {
    console.error('Failed to fetch top scores:', error);
    res.status(500).json({ error: 'Failed to fetch top scores' });
  }
};
