import 'dotenv/config';
import { z } from 'zod';

const bool = z.enum(['true', 'false', '1', '0']).default('false').transform((v) => v === 'true' || v === '1');

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  CORS_ORIGINS: z.string().default('http://localhost:5173,http://localhost:5174'),
  TRUST_PROXY: bool,
  PUBLIC_BASE_URL: z.string().default(''),
  DATABASE_URL: z.string().min(1),
  ADMIN_JWT_SECRET: z.string().min(32, 'ADMIN_JWT_SECRET must be at least 32 characters'),
  CUSTOMER_JWT_SECRET: z.string().min(32, 'CUSTOMER_JWT_SECRET must be at least 32 characters'),
  OTP_HASH_SECRET: z.string().min(32, 'OTP_HASH_SECRET must be at least 32 characters'),
  ADMIN_SESSION_HOURS: z.coerce.number().default(8),
  CUSTOMER_SESSION_DAYS: z.coerce.number().default(7),
  COOKIE_SECURE: bool,
  SMS_PROVIDER: z.enum(['console', 'msg91', 'fast2sms']).default('console'),
  OTP_LENGTH: z.coerce.number().min(4).max(8).default(6),
  OTP_EXPIRY_SECONDS: z.coerce.number().default(300),
  OTP_MAX_ATTEMPTS: z.coerce.number().default(5),
  OTP_RESEND_COOLDOWN_SECONDS: z.coerce.number().default(60),
  OTP_MAX_PER_HOUR: z.coerce.number().default(5),
  OTP_DEV_ECHO: bool,
  MSG91_AUTH_KEY: z.string().default(''),
  MSG91_TEMPLATE_ID: z.string().default(''),
  FAST2SMS_API_KEY: z.string().default(''),
  FAST2SMS_SENDER_ID: z.string().default(''),
  FAST2SMS_TEMPLATE_ID: z.string().default(''),
  UPLOAD_DIR: z.string().default('./uploads'),
  MAX_UPLOAD_MB: z.coerce.number().default(5),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  // eslint-disable-next-line no-console
  console.error('❌ Invalid environment configuration:\n', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export const isProd = env.NODE_ENV === 'production';
if (isProd && env.SMS_PROVIDER === 'console') {
  // eslint-disable-next-line no-console
  console.warn('⚠️  SMS_PROVIDER=console in production – customers will not receive OTPs.');
}
