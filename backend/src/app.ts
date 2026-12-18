import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import pinoHttp from 'pino-http';
import { sql } from 'drizzle-orm';
import { env } from './config/env';
import { logger } from './lib/logger';
import { db } from './db';
import { apiLimiter } from './middleware/rateLimit';
import { csrfProtection, issueCsrf } from './middleware/csrf';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { uploadRoot } from './middleware/upload';
import { publicRouter } from './routes/public';
import { customerRouter } from './routes/customer';
import { adminRouter } from './routes/admin';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  if (env.TRUST_PROXY) app.set('trust proxy', 1);

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  const origins = env.CORS_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean);
  app.use(cors({ origin: (o, cb) => cb(null, !o || origins.includes(o)), credentials: true }));
  app.use(express.json({ limit: '200kb' }));
  app.use(cookieParser());
  if (env.NODE_ENV !== 'test') app.use(pinoHttp({ logger, autoLogging: { ignore: (req) => req.url === '/api/health' } }));

  // Uploaded images – served read-only with strict headers
  app.use('/uploads', express.static(uploadRoot, {
    maxAge: '7d', index: false, dotfiles: 'deny',
    setHeaders: (res) => { res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Content-Security-Policy', "default-src 'none'"); },
  }));

  app.get('/api/health', async (_req, res) => {
    try { await db.execute(sql`select 1`); res.json({ status: 'ok', db: 'ok', time: new Date().toISOString() }); }
    catch { res.status(503).json({ status: 'degraded', db: 'down' }); }
  });

  app.use('/api', apiLimiter);
  app.get('/api/csrf-token', issueCsrf);
  app.use('/api', csrfProtection);
  app.use('/api/public', publicRouter);
  app.use('/api/customer', customerRouter);
  app.use('/api/admin', adminRouter);

  app.use('/api', notFoundHandler);
  app.use(errorHandler);
  return app;
}
