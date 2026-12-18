import rateLimit from 'express-rate-limit';
import { env } from '../config/env';

const isTest = env.NODE_ENV === 'test';
const make = (windowMs: number, limit: number, message: string) => rateLimit({
  windowMs, limit: isTest ? 10_000 : limit, standardHeaders: 'draft-7', legacyHeaders: false,
  message: { error: { code: 'TOO_MANY_REQUESTS', message } },
});

export const apiLimiter = make(15 * 60_000, 600, 'Too many requests. Please slow down.');
export const otpLimiter = make(15 * 60_000, 10, 'Too many OTP requests from this network. Try again later.');
export const loginLimiter = make(15 * 60_000, 10, 'Too many login attempts. Try again in 15 minutes.');
export const enquiryLimiter = make(60 * 60_000, 20, 'Too many enquiries submitted. Please try again later.');
export const calcLoginLimiter = make(15 * 60_000, 30, 'Too many attempts from this network. Please try again in a few minutes.');
export const calcLimiter = make(60_000, 120, 'Too many calculations. Please wait a moment.');
