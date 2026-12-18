import type { Request } from 'express';
import { db } from '../db';
import { auditLogs } from '../db/schema';
import { logger } from '../lib/logger';

type AuditInput = { action: string; entity: string; entityId?: string | null; details?: Record<string, unknown> };

/** Records an admin/customer action. Never throws – auditing must not break the request. */
export async function audit(req: Request, input: AuditInput, executor: Pick<typeof db, 'insert'> = db) {
  try {
    const actor = req.admin
      ? { actorType: 'ADMIN' as const, actorId: req.admin.id, actorName: req.admin.name }
      : req.customer
        ? { actorType: 'CUSTOMER' as const, actorId: req.customer.id, actorName: req.customer.mobile }
        : { actorType: 'SYSTEM' as const, actorId: null, actorName: null };
    await executor.insert(auditLogs).values({
      ...actor,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId ?? null,
      details: input.details ?? null,
      ip: (req.ip || '').slice(0, 64),
      userAgent: (req.get('user-agent') || '').slice(0, 500),
    });
  } catch (e) {
    logger.error({ err: e }, 'Failed to write audit log');
  }
}
