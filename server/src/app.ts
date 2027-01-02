import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import { getAuthConfig } from './config/env.ts';
import { getDatabaseHealth } from './db/mongo.ts';
import adminRoutes from './routes/admin.routes.ts';
import adminCandidateRoutes from './routes/adminCandidate.routes.ts';
import adminReferralRoutes from './routes/adminReferral.routes.ts';
import adminRewardRoutes from './routes/adminReward.routes.ts';
import applicationRoutes from './routes/application.routes.ts';
import authRoutes from './routes/auth.routes.ts';
import candidateRoutes from './routes/candidate.routes.ts';
import hrRoutes from './routes/hr.routes.ts';
import jobsRoutes from './routes/jobs.routes.ts';
import referralRoutes from './routes/referral.routes.ts';
import rewardRoutes from './routes/reward.routes.ts';
import userRoutes from './routes/user.routes.ts';

export function createApp() {
  const app = express();
  const allowedOrigin = (() => {
    try {
      return getAuthConfig().frontendOrigin;
    } catch {
      return process.env.FRONTEND_ORIGIN || 'http://localhost:5173';
    }
  })();

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin: allowedOrigin,
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.get('/api/health', async (_req, res) => {
    const database = await getDatabaseHealth();
    const healthy = database.connected && database.pingOk;
    res.status(healthy ? 200 : 503).json({
      ok: healthy,
      service: 'madhuram-jobs-api',
      database: {
        state: database.state,
        connected: database.connected,
        pingOk: database.pingOk,
        name: database.database,
      },
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/candidates', candidateRoutes);
  app.use('/api/jobs', jobsRoutes);
  app.use('/api/applications', applicationRoutes);
  app.use('/api/referrals', referralRoutes);
  app.use('/api/rewards', rewardRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/admin', adminCandidateRoutes);
  app.use('/api/admin', adminReferralRoutes);
  app.use('/api/admin', hrRoutes);
  app.use('/api/admin', adminRewardRoutes);

  app.use((_req, res) => {
    res.status(404).json({ ok: false, code: 'NOT_FOUND', message: 'Endpoint not found.' });
  });

  // Safe error handler — never leaks stack traces or sensitive secrets in responses
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    if (process.env.NODE_ENV !== 'production') {
      console.error('[API Error]', message);
    }
    res.status(500).json({
      ok: false,
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong processing your request.',
    });
  });

  return app;
}
