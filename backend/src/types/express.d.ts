import type { AdminRole } from '../db/schema';

declare global {
  namespace Express {
    interface Request {
      admin?: { id: string; name: string; username: string; role: AdminRole };
      customer?: { id: string; mobile: string; name: string | null };
    }
  }
}
export {};
