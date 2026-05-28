import 'dotenv/config';
import express from 'express';
import { requireAuth } from './middleware/auth.js';
import metricsRouter from './routes/metrics.js';
import usersRouter from './routes/users.js';

const app = express();

app.use(express.json());

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  res.header('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/metrics', requireAuth, metricsRouter);
app.use('/api/users', requireAuth, usersRouter);

app.use((_req, res) => {
  res.status(404).json({ error: '요청한 경로를 찾을 수 없습니다.' });
});

export default app;
