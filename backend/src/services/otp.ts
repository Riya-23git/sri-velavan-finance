import crypto from 'crypto';
import { and, desc, eq, gte, isNull } from 'drizzle-orm';
import { db } from '../db';
import { otpRequests } from '../db/schema';
import { env } from '../config/env';
import { AppError, tooMany } from '../lib/errors';
import { sendOtpSms } from './sms';

const hash = (mobile: string, code: string) =>
  crypto.createHmac('sha256', env.OTP_HASH_SECRET).update(`${mobile}:${code}`).digest('hex');

const generateCode = () => {
  const max = 10 ** env.OTP_LENGTH;
  return crypto.randomInt(0, max).toString().padStart(env.OTP_LENGTH, '0');
};

export async function requestOtp(mobile: string, ip: string) {
  const now = Date.now();
  const hourAgo = new Date(now - 3600_000);
  const recent = await db.select().from(otpRequests)
    .where(and(eq(otpRequests.mobile, mobile), gte(otpRequests.createdAt, hourAgo)))
    .orderBy(desc(otpRequests.createdAt));

  if (recent.length >= env.OTP_MAX_PER_HOUR) throw tooMany('Too many OTP requests. Please try again after some time.');
  const last = recent[0];
  if (last) {
    const wait = Math.ceil((last.createdAt.getTime() + env.OTP_RESEND_COOLDOWN_SECONDS * 1000 - now) / 1000);
    if (wait > 0) throw new AppError(429, `Please wait ${wait} seconds before requesting a new OTP.`, 'OTP_COOLDOWN', { retryAfter: wait });
  }

  // Invalidate any previous un-used OTPs for this number
  await db.update(otpRequests).set({ consumedAt: new Date() })
    .where(and(eq(otpRequests.mobile, mobile), isNull(otpRequests.consumedAt)));

  const code = generateCode();
  const expiresAt = new Date(now + env.OTP_EXPIRY_SECONDS * 1000);
  await db.insert(otpRequests).values({ mobile, codeHash: hash(mobile, code), expiresAt, ip: ip.slice(0, 64) });
  const sent = await sendOtpSms(mobile, code);
  return {
    otpLength: env.OTP_LENGTH,
    expiresInSeconds: env.OTP_EXPIRY_SECONDS,
    resendAfterSeconds: env.OTP_RESEND_COOLDOWN_SECONDS,
    ...(sent.devEcho ? { devOtp: code } : {}),
  };
}

export async function verifyOtp(mobile: string, code: string) {
  const [otp] = await db.select().from(otpRequests)
    .where(and(eq(otpRequests.mobile, mobile), isNull(otpRequests.consumedAt)))
    .orderBy(desc(otpRequests.createdAt)).limit(1);
  if (!otp) throw new AppError(400, 'OTP not found or already used. Please request a new OTP.', 'OTP_INVALID');
  if (otp.expiresAt.getTime() < Date.now()) {
    await db.update(otpRequests).set({ consumedAt: new Date() }).where(eq(otpRequests.id, otp.id));
    throw new AppError(400, 'OTP has expired. Please request a new OTP.', 'OTP_EXPIRED');
  }
  if (otp.attempts >= env.OTP_MAX_ATTEMPTS) {
    await db.update(otpRequests).set({ consumedAt: new Date() }).where(eq(otpRequests.id, otp.id));
    throw new AppError(429, 'Too many incorrect attempts. Please request a new OTP.', 'OTP_LOCKED');
  }
  const ok = crypto.timingSafeEqual(Buffer.from(hash(mobile, code)), Buffer.from(otp.codeHash));
  if (!ok) {
    const attempts = otp.attempts + 1;
    await db.update(otpRequests).set({ attempts, ...(attempts >= env.OTP_MAX_ATTEMPTS ? { consumedAt: new Date() } : {}) })
      .where(eq(otpRequests.id, otp.id));
    const left = env.OTP_MAX_ATTEMPTS - attempts;
    throw new AppError(400, left > 0 ? `Incorrect OTP. ${left} attempt(s) left.` : 'Too many incorrect attempts. Please request a new OTP.', 'OTP_INCORRECT');
  }
  await db.update(otpRequests).set({ consumedAt: new Date() }).where(eq(otpRequests.id, otp.id));
  return true;
}
