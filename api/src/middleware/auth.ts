import { Request, Response, NextFunction } from 'express';

const ADMIN_TOKEN = process.env.ADMIN_TOKEN ?? 'dev-token';

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: '인증 헤더가 없습니다.' });
    return;
  }
  const token = authHeader.slice(7);
  if (token !== ADMIN_TOKEN) {
    res.status(401).json({ error: '유효하지 않은 토큰입니다.' });
    return;
  }
  next();
}
