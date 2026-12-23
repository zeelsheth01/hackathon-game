export const authMiddleware = (req: any, res: any, next: any) => {
  const userId =
    req.headers['x-user-id'] ||
    req.body?.userId ||
    req.query?.userId;

  if (!userId) {
    return res.status(401).json({ error: 'Unauthorized: missing user ID. Please sign in again.' });
  }

  req.userId = String(userId);
  req.accessToken = req.headers['x-access-token'];
  next();
};
