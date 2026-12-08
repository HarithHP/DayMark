import express from 'express';
import cors from 'cors';
import { setupRouter } from './routes/setup.js';
import { authRouter } from './routes/auth.js';
import { collectionsRouter } from './routes/collections.js';
import { vaultRouter } from './routes/vault.js';
import { profileRouter } from './routes/profile.js';

const PORT = Number(process.env.PORT || 4747);
const HOST = '127.0.0.1';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: [
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://localhost:4173',
        'http://127.0.0.1:4173',
      ],
      credentials: true,
    })
  );

  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'daymark-companion' });
  });

  app.use('/api/setup', setupRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/collections', collectionsRouter);
  app.use('/api/vault', vaultRouter);
  app.use('/api/profile', profileRouter);

  return app;
}

if (process.env.NODE_ENV !== 'test') {
  const app = createApp();
  app.listen(PORT, HOST, () => {
    console.log(`DayMark Companion Server running at http://${HOST}:${PORT}`);
  });
}
