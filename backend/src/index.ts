import { createApp } from './app';
import { env } from './config/env';
import { logger } from './lib/logger';
import { pool } from './db';

const app = createApp();
const server = app.listen(env.PORT, () => logger.info(`🚀 Sri Velavan Finance API running on http://localhost:${env.PORT}`));

const shutdown = (signal: string) => {
  logger.info(`${signal} received – shutting down`);
  server.close(async () => { await pool.end(); process.exit(0); });
  setTimeout(() => process.exit(1), 10_000).unref();
};
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('unhandledRejection', (e) => logger.error({ err: e }, 'Unhandled rejection'));
