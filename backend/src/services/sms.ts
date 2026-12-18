/** Pluggable SMS provider. Add new providers by implementing `send`. */
import { env, isProd } from '../config/env';
import { logger } from '../lib/logger';
import { AppError } from '../lib/errors';

export interface SmsProvider { name: string; sendOtp(mobile: string, otp: string): Promise<void> }

const consoleProvider: SmsProvider = {
  name: 'console',
  async sendOtp(mobile, otp) {
    logger.warn(`📱 [DEV SMS] OTP for ${mobile}: ${otp}`);
  },
};

async function postJson(url: string, body: unknown, headers: Record<string, string>) {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
  const text = await res.text();
  if (!res.ok) throw new Error(`SMS provider HTTP ${res.status}: ${text.slice(0, 200)}`);
  return text;
}

const msg91Provider: SmsProvider = {
  name: 'msg91',
  async sendOtp(mobile, otp) {
    if (!env.MSG91_AUTH_KEY || !env.MSG91_TEMPLATE_ID) throw new Error('MSG91 is not configured');
    await postJson('https://control.msg91.com/api/v5/flow', {
      template_id: env.MSG91_TEMPLATE_ID,
      recipients: [{ mobiles: `91${mobile}`, OTP: otp }],
    }, { authkey: env.MSG91_AUTH_KEY });
  },
};

const fast2smsProvider: SmsProvider = {
  name: 'fast2sms',
  async sendOtp(mobile, otp) {
    if (!env.FAST2SMS_API_KEY) throw new Error('Fast2SMS is not configured');
    await postJson('https://www.fast2sms.com/dev/bulkV2', {
      route: 'dlt',
      sender_id: env.FAST2SMS_SENDER_ID,
      message: env.FAST2SMS_TEMPLATE_ID,
      variables_values: otp,
      numbers: mobile,
      flash: 0,
    }, { authorization: env.FAST2SMS_API_KEY });
  },
};

const providers: Record<string, SmsProvider> = { console: consoleProvider, msg91: msg91Provider, fast2sms: fast2smsProvider };

export async function sendOtpSms(mobile: string, otp: string) {
  const p = providers[env.SMS_PROVIDER];
  try {
    await p.sendOtp(mobile, otp);
  } catch (e) {
    logger.error({ err: e, provider: p.name }, 'SMS sending failed');
    throw new AppError(502, 'Unable to send OTP right now. Please try again in a minute.', 'SMS_FAILED');
  }
  return { provider: p.name, devEcho: !isProd && env.OTP_DEV_ECHO && p.name === 'console' };
}
