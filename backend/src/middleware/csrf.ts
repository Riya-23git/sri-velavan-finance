import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { forbidden } from '../lib/errors';

export const CSRF_COOKIE = 'svf_csrf';
const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Double-submit cookie: the SPA reads the token from /api/csrf-token and echoes it in X-CSRF-Token. */
export function issueCsrf(req: Request, res: Response) {
  let token = req.cookies?.[CSRF_COOKIE];
  if (!token || typeof token !== 'string' || token.length !== 64) {
    token = crypto.randomBytes(32).toString('hex');
    res.cookie(CSRF_COOKIE, token, { httpOnly: false, secure: env.COOKIE_SECURE, sameSite: 'lax', path: '/' });
  }
  res.json({ csrfToken: token });
}

export function csrfProtection(req: Request, _res: Response, next: NextFunction) {
  if (SAFE.has(req.method)) return next();
  const cookie = req.cookies?.[CSRF_COOKIE];
  const header = req.get('x-csrf-token');
  // Compare byte lengths (not string lengths): timingSafeEqual throws on unequal buffers, e.g. non-ASCII input.
  const a = typeof cookie === 'string' ? Buffer.from(cookie) : null;
  const b = header ? Buffer.from(header) : null;
  if (!a || !b || a.length === 0 || a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return next(forbidden('Security token missing or invalid. Please refresh the page and try again.'));
  }
  next();
}
