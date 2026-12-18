import type { CookieOptions, NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { eq } from 'drizzle-orm';
import { env } from '../config/env';
import { db } from '../db';
import { adminUsers, customers } from '../db/schema';
import { forbidden, unauthorized } from '../lib/errors';
import { can, type Permission } from '../config/permissions';

export const ADMIN_COOKIE = 'svf_admin_session';
export const CUSTOMER_COOKIE = 'svf_customer_session';
export const CALCULATOR_COOKIE = 'svf_calculator_login';

const baseCookie = (): CookieOptions => ({ httpOnly: true, secure: env.COOKIE_SECURE, sameSite: 'lax' });

// Admin and customer sessions use different secrets, cookie names, paths and audiences – fully separate.
export function issueAdminSession(res: Response, admin: { id: string; tokenVersion: number }) {
  const token = jwt.sign({ sub: admin.id, tv: admin.tokenVersion }, env.ADMIN_JWT_SECRET, {
    expiresIn: `${env.ADMIN_SESSION_HOURS}h`, audience: 'svf-admin', issuer: 'svf-api',
  });
  res.cookie(ADMIN_COOKIE, token, { ...baseCookie(), path: '/api/admin', maxAge: env.ADMIN_SESSION_HOURS * 3600_000 });
}
export const clearAdminSession = (res: Response) => res.clearCookie(ADMIN_COOKIE, { ...baseCookie(), path: '/api/admin' });

export function issueCustomerSession(res: Response, c: { id: string; tokenVersion: number }) {
  const token = jwt.sign({ sub: c.id, tv: c.tokenVersion }, env.CUSTOMER_JWT_SECRET, {
    expiresIn: `${env.CUSTOMER_SESSION_DAYS}d`, audience: 'svf-customer', issuer: 'svf-api',
  });
  res.cookie(CUSTOMER_COOKIE, token, { ...baseCookie(), path: '/api', maxAge: env.CUSTOMER_SESSION_DAYS * 86400_000 });
}
export const clearCustomerSession = (res: Response) => res.clearCookie(CUSTOMER_COOKIE, { ...baseCookie(), path: '/api' });

/** Opens the EMI calculator only. Its audience differs from the customer session, so it can never be used to read an account. */
export function issueCalculatorLogin(res: Response, sessionId: string) {
  const token = jwt.sign({ sub: sessionId }, env.CUSTOMER_JWT_SECRET, {
    expiresIn: `${env.CUSTOMER_SESSION_DAYS}d`, audience: 'svf-calculator', issuer: 'svf-api',
  });
  res.cookie(CALCULATOR_COOKIE, token, { ...baseCookie(), path: '/api/public', maxAge: env.CUSTOMER_SESSION_DAYS * 86400_000 });
}
export const clearCalculatorLogin = (res: Response) => res.clearCookie(CALCULATOR_COOKIE, { ...baseCookie(), path: '/api/public' });
export const calculatorSessionId = (req: Request) => {
  const token = req.cookies?.[CALCULATOR_COOKIE];
  return (token && verify(token, env.CUSTOMER_JWT_SECRET, 'svf-calculator')?.sub) || null;
};

type Claims = { sub: string; tv: number };
const verify = (token: string, secret: string, audience: string): Claims | null => {
  try { return jwt.verify(token, secret, { audience, issuer: 'svf-api' }) as Claims; } catch { return null; }
};

export async function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.[ADMIN_COOKIE];
    const claims = token && verify(token, env.ADMIN_JWT_SECRET, 'svf-admin');
    if (!claims) throw unauthorized('Your session has expired. Please sign in again.');
    const [a] = await db.select().from(adminUsers).where(eq(adminUsers.id, claims.sub)).limit(1);
    if (!a || !a.isActive || a.tokenVersion !== claims.tv) throw unauthorized('Your session is no longer valid. Please sign in again.');
    req.admin = { id: a.id, name: a.name, username: a.username, role: a.role };
    next();
  } catch (e) { next(e); }
}

export const requirePermission = (p: Permission) => (req: Request, _res: Response, next: NextFunction) => {
  if (!req.admin) return next(unauthorized());
  if (!can(req.admin.role, p)) return next(forbidden());
  next();
};

async function loadCustomer(req: Request) {
  const token = req.cookies?.[CUSTOMER_COOKIE];
  const claims = token && verify(token, env.CUSTOMER_JWT_SECRET, 'svf-customer');
  if (!claims) return null;
  const [c] = await db.select().from(customers).where(eq(customers.id, claims.sub)).limit(1);
  if (!c || !c.isActive || c.tokenVersion !== claims.tv) return null;
  return c;
}

export async function requireCustomer(req: Request, _res: Response, next: NextFunction) {
  try {
    const c = await loadCustomer(req);
    if (!c) throw unauthorized('Please login with your mobile number to continue.');
    req.customer = { id: c.id, mobile: c.mobile, name: c.name };
    next();
  } catch (e) { next(e); }
}

export async function optionalCustomer(req: Request, _res: Response, next: NextFunction) {
  try {
    const c = await loadCustomer(req);
    if (c) req.customer = { id: c.id, mobile: c.mobile, name: c.name };
    next();
  } catch (e) { next(e); }
}
