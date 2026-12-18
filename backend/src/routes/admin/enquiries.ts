import { Router } from 'express';
import { and, asc, count, desc, eq, gte, ilike, inArray, lte, or, sql, type SQL } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db';
import { enquiries, enquiryEvents, enquiryNotes, type EnquiryStatus } from '../../db/schema';
import { ah } from '../../lib/asyncHandler';
import { num, round2 } from '../../lib/money';
import { badRequest, conflict, forbidden, notFound } from '../../lib/errors';
import { pagination, uuidParam } from '../../lib/validators';
import { validate } from '../../middleware/validate';
import { requirePermission } from '../../middleware/auth';
import { can } from '../../config/permissions';
import { audit } from '../../services/audit';
import { STATUS_GROUP, STATUS_LABEL } from '../../config/enquiryStatus';
import { compareCalculations, loanInfo, primaryAmount, recalcFromSnapshot, runAuto, runGold } from '../../services/enquiry';

export const enquiriesRouter = Router();

const STATUSES = ['SUBMITTED', 'UNDER_REVIEW', 'MORE_INFO_REQUESTED', 'CONTACT_CUSTOMER', 'APPROVED', 'REJECTED', 'COMPLETED'] as const;
const PROCESSING = ['NOT_STARTED', 'DOCUMENTS_PENDING', 'IN_PROCESS', 'SANCTIONED', 'DISBURSED', 'CLOSED', 'CANCELLED'] as const;

const listQuery = pagination.extend({
  status: z.enum(STATUSES).optional(),
  type: z.enum(['AUTO', 'GOLD', 'GENERAL']).optional(),
  category: z.string().max(30).optional(),
  branchId: z.string().uuid().optional(),
  q: z.string().trim().max(60).optional(),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  sort: z.enum(['newest', 'oldest', 'amount']).default('newest'),
});

function buildWhere(q: z.infer<typeof listQuery>) {
  const w: SQL[] = [];
  if (q.status) w.push(inArray(enquiries.status, STATUS_GROUP[q.status] ?? [q.status]));
  if (q.type) w.push(eq(enquiries.type, q.type));
  if (q.category) w.push(eq(enquiries.category, q.category));
  if (q.branchId) w.push(eq(enquiries.branchId, q.branchId));
  if (q.from) w.push(gte(enquiries.createdAt, new Date(`${q.from}T00:00:00+05:30`)));
  if (q.to) w.push(lte(enquiries.createdAt, new Date(`${q.to}T23:59:59.999+05:30`)));
  if (q.q) {
    const like = `%${q.q.replace(/[%_\\]/g, (m) => '\\' + m)}%`;
    w.push(or(ilike(enquiries.referenceNo, like), ilike(enquiries.customerName, like), ilike(enquiries.mobile, like))!);
  }
  return w.length ? and(...w) : undefined;
}

const listItem = (e: typeof enquiries.$inferSelect & { branch?: { name: string } | null }) => ({
  id: e.id, referenceNo: e.referenceNo, type: e.type, category: e.category, customerName: e.customerName, mobile: e.mobile,
  requestedAmount: e.requestedAmount !== null ? num(e.requestedAmount) : null,
  systemAmount: e.systemAmount !== null ? num(e.systemAmount) : null,
  adminVerifiedAmount: e.adminVerifiedAmount !== null ? num(e.adminVerifiedAmount) : null,
  calculationDifference: e.calculationDifference !== null ? num(e.calculationDifference) : null,
  status: e.status, processingStatus: e.processingStatus, branch: e.branch?.name ?? null, createdAt: e.createdAt, ...loanInfo(e),
});

enquiriesRouter.get('/', requirePermission('enquiry.view'), validate(listQuery, 'query'), ah(async (req, res) => {
  const q = req.query as unknown as z.infer<typeof listQuery>;
  const where = buildWhere(q);
  // PostgreSQL sorts NULLs first in DESC order – keep enquiries without an amount (general enquiries) at the end
  const orderBy = q.sort === 'oldest' ? [asc(enquiries.createdAt)]
    : q.sort === 'amount' ? [sql`${enquiries.requestedAmount} desc nulls last`, desc(enquiries.createdAt)]
      : [desc(enquiries.createdAt)];
  const [rows, [{ total }]] = await Promise.all([
    db.query.enquiries.findMany({
      where, orderBy, limit: q.pageSize, offset: (q.page - 1) * q.pageSize,
      with: { branch: { columns: { name: true } } },
    }),
    db.select({ total: count() }).from(enquiries).where(where),
  ]);
  res.json({ items: rows.map(listItem), page: q.page, pageSize: q.pageSize, total: Number(total) });
}));

enquiriesRouter.get('/export.csv', requirePermission('enquiry.view'), validate(listQuery, 'query'), ah(async (req, res) => {
  const q = req.query as unknown as z.infer<typeof listQuery>;
  const rows = await db.query.enquiries.findMany({
    where: buildWhere(q), orderBy: [desc(enquiries.createdAt)], limit: 5000, with: { branch: { columns: { name: true } } },
  });
  const esc = (v: unknown) => {
    let s = v === null || v === undefined ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // CSV/Excel formula-injection guard
    return `"${s.replace(/"/g, '""')}"`;
  };
  const header = ['Reference', 'Date', 'Customer', 'Mobile', 'Type', 'Category', 'Loan asked for', 'Vehicle', 'Requested', 'EMI', 'Months', 'System', 'Admin verified', 'Status', 'Processing', 'Branch'];
  const lines = rows.map((e) => {
    const l = loanInfo(e);
    return [e.referenceNo, e.createdAt.toISOString(), e.customerName, e.mobile, e.type, e.category, l.subject, l.vehicleCondition && (l.vehicleCondition === 'USED' ? 'Old' : 'New'),
      e.requestedAmount, l.monthlyEmi, l.tenureMonths, e.systemAmount, e.adminVerifiedAmount, STATUS_LABEL[e.status], e.processingStatus, e.branch?.name].map(esc).join(',');
  });
  await audit(req, { action: 'ENQUIRIES_EXPORTED', entity: 'enquiry', details: { count: rows.length, filters: q } });
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="enquiries-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.send('﻿' + [header.map(esc).join(','), ...lines].join('\n'));
}));

enquiriesRouter.get('/:id', requirePermission('enquiry.view'), validate(z.object({ id: uuidParam }), 'params'), ah(async (req, res) => {
  const e = await db.query.enquiries.findFirst({
    where: eq(enquiries.id, req.params.id),
    with: {
      branch: { columns: { id: true, name: true, phone: true } },
      customer: { columns: { id: true, name: true, mobile: true, isVerified: true, createdAt: true } },
      reviewedBy: { columns: { id: true, name: true, username: true } },
      approvedBy: { columns: { id: true, name: true, username: true } },
      notes: { orderBy: [desc(enquiryNotes.createdAt)], with: { admin: { columns: { name: true } } } },
      events: { orderBy: [asc(enquiryEvents.createdAt)] },
    },
  });
  if (!e) throw notFound('Enquiry not found');

  // 1) customer submitted  2) system at submission  3) independent recalculation from frozen snapshot  4) with today's rates
  let snapshotRecalc: unknown = null; let snapshotError: string | null = null;
  try { snapshotRecalc = recalcFromSnapshot(e as never); } catch (err) { snapshotError = (err as Error).message; }
  let currentRecalc: unknown = null; let currentError: string | null = null;
  try {
    if (e.type === 'AUTO') currentRecalc = (await runAuto(e.inputs as never)).result;
    if (e.type === 'GOLD') currentRecalc = (await runGold(e.inputs as never)).result;
  } catch (err) { currentError = (err as Error).message; }

  const systemAmt = primaryAmount(e.systemCalculation);
  const snapAmt = primaryAmount(snapshotRecalc as never);
  res.json({
    enquiry: {
      ...listItem(e),
      email: e.email, message: e.message, inputs: e.inputs, adminResponse: e.adminResponse,
      branch: e.branch, customer: e.customer, reviewedBy: e.reviewedBy, reviewedAt: e.reviewedAt,
      approvedBy: e.approvedBy, approvedAt: e.approvedAt, updatedAt: e.updatedAt,
      notes: e.notes.map((n) => ({ id: n.id, note: n.note, admin: n.admin?.name ?? 'Deleted user', createdAt: n.createdAt })),
      events: e.events,
    },
    verification: {
      customerCalculation: e.customerCalculation,
      systemCalculation: e.systemCalculation,
      snapshotRecalculation: snapshotRecalc,
      snapshotRecalculationError: snapshotError,
      snapshotIntegrityOk: systemAmt !== null && snapAmt !== null ? Math.abs(systemAmt - snapAmt) < 0.01 : null,
      currentRateRecalculation: currentRecalc,
      currentRateRecalculationError: currentError,
      rateSnapshot: e.rateSnapshot,
      comparison: compareCalculations(e.type, e.customerCalculation, e.systemCalculation),
      summary: {
        customerSubmittedAmount: primaryAmount(e.customerCalculation),
        systemRecalculatedAmount: systemAmt,
        adminVerifiedAmount: e.adminVerifiedAmount !== null ? num(e.adminVerifiedAmount) : null,
        requestedAmount: e.requestedAmount !== null ? num(e.requestedAmount) : null,
        differenceCustomerVsSystem: e.calculationDifference !== null ? num(e.calculationDifference) : null,
        differenceAdminVsSystem: e.adminVerifiedAmount !== null && systemAmt !== null ? round2(num(e.adminVerifiedAmount) - systemAmt) : null,
      },
    },
  });
}));

// ─── Review workflow ─────────────────────────────────────────────────
const ACTIONS = {
  START_REVIEW: { to: 'UNDER_REVIEW', perm: 'enquiry.review', from: ['SUBMITTED', 'MORE_INFO_REQUESTED', 'CONTACT_CUSTOMER'] },
  REQUEST_INFO: { to: 'MORE_INFO_REQUESTED', perm: 'enquiry.review', from: ['SUBMITTED', 'UNDER_REVIEW', 'CONTACT_CUSTOMER'] },
  CONTACT_CUSTOMER: { to: 'CONTACT_CUSTOMER', perm: 'enquiry.review', from: ['SUBMITTED', 'UNDER_REVIEW', 'MORE_INFO_REQUESTED'] },
  APPROVE: { to: 'APPROVED', perm: 'enquiry.approve', from: ['SUBMITTED', 'UNDER_REVIEW', 'MORE_INFO_REQUESTED', 'CONTACT_CUSTOMER'] },
  REJECT: { to: 'REJECTED', perm: 'enquiry.approve', from: ['SUBMITTED', 'UNDER_REVIEW', 'MORE_INFO_REQUESTED', 'CONTACT_CUSTOMER', 'APPROVED'] },
  COMPLETE: { to: 'COMPLETED', perm: 'enquiry.approve', from: ['APPROVED'] },
  REOPEN: { to: 'UNDER_REVIEW', perm: 'enquiry.approve', from: ['REJECTED'] },
} as const;

const reviewSchema = z.object({
  action: z.enum(Object.keys(ACTIONS) as [keyof typeof ACTIONS, ...(keyof typeof ACTIONS)[]]),
  adminVerifiedAmount: z.coerce.number().finite().min(0).max(1_000_000_000).optional(),
  adminResponse: z.string().trim().max(1000).optional(),
  note: z.string().trim().max(2000).optional(),
});

enquiriesRouter.post('/:id/review', requirePermission('enquiry.review'),
  validate(z.object({ id: uuidParam }), 'params'), validate(reviewSchema), ah(async (req, res) => {
    const { action, adminVerifiedAmount, adminResponse, note } = req.body as z.infer<typeof reviewSchema>;
    const rule = ACTIONS[action];
    if (!can(req.admin!.role, rule.perm)) throw forbidden('Only authorised administrators can approve, reject or complete enquiries.');

    const result = await db.transaction(async (tx) => {
      const [e] = await tx.select().from(enquiries).where(eq(enquiries.id, req.params.id)).for('update').limit(1);
      if (!e) throw notFound('Enquiry not found');
      if (!(rule.from as readonly string[]).includes(e.status)) throw conflict(`Cannot ${action.replace('_', ' ').toLowerCase()} an enquiry that is ${e.status.replace(/_/g, ' ').toLowerCase()}`);

      const verified = adminVerifiedAmount ?? (e.adminVerifiedAmount !== null ? num(e.adminVerifiedAmount) : undefined);
      if (action === 'APPROVE' && e.type !== 'GENERAL' && !(verified && verified > 0))
        throw badRequest('Enter the admin verified amount before approving');
      if ((action === 'REJECT' || action === 'REQUEST_INFO') && !adminResponse)
        throw badRequest(action === 'REJECT' ? 'Enter a reason for rejection' : 'Describe what information is needed');

      const now = new Date();
      const [u] = await tx.update(enquiries).set({
        status: rule.to as EnquiryStatus,
        ...(adminVerifiedAmount !== undefined ? { adminVerifiedAmount: adminVerifiedAmount.toFixed(2) } : {}),
        ...(adminResponse !== undefined ? { adminResponse } : {}),
        reviewedById: req.admin!.id, reviewedAt: now,
        ...(action === 'APPROVE' ? { approvedById: req.admin!.id, approvedAt: now } : {}),
        ...(action === 'REOPEN' || action === 'REJECT' ? { approvedById: null, approvedAt: null } : {}),
        ...(action === 'REJECT' ? { processingStatus: 'NOT_STARTED' as const } : {}),
        updatedAt: now,
      }).where(eq(enquiries.id, e.id)).returning();

      await tx.insert(enquiryEvents).values({
        enquiryId: e.id, actorType: 'ADMIN', actorId: req.admin!.id, actorName: req.admin!.name,
        action, fromStatus: e.status, toStatus: rule.to,
        details: { adminVerifiedAmount: adminVerifiedAmount ?? null, adminResponse: adminResponse ?? null },
      });
      if (note) await tx.insert(enquiryNotes).values({ enquiryId: e.id, adminId: req.admin!.id, note });
      await audit(req, {
        action: `ENQUIRY_${action}`, entity: 'enquiry', entityId: e.id,
        details: { referenceNo: e.referenceNo, from: e.status, to: rule.to, adminVerifiedAmount: adminVerifiedAmount ?? null },
      }, tx);
      return u;
    });
    res.json({ enquiry: listItem(result) });
  }));

enquiriesRouter.patch('/:id/verified-amount', requirePermission('enquiry.review'),
  validate(z.object({ id: uuidParam }), 'params'),
  validate(z.object({ adminVerifiedAmount: z.coerce.number().finite().min(0).max(1_000_000_000), note: z.string().trim().max(2000).optional() })),
  ah(async (req, res) => {
    const [e] = await db.select().from(enquiries).where(eq(enquiries.id, req.params.id)).limit(1);
    if (!e) throw notFound('Enquiry not found');
    if (['APPROVED', 'COMPLETED', 'REJECTED'].includes(e.status) && !can(req.admin!.role, 'enquiry.approve'))
      throw forbidden('Only authorised administrators can change the verified amount after a decision');
    const [u] = await db.update(enquiries).set({ adminVerifiedAmount: req.body.adminVerifiedAmount.toFixed(2), reviewedById: req.admin!.id, reviewedAt: new Date(), updatedAt: new Date() })
      .where(eq(enquiries.id, e.id)).returning();
    await db.insert(enquiryEvents).values({ enquiryId: e.id, actorType: 'ADMIN', actorId: req.admin!.id, actorName: req.admin!.name, action: 'AMOUNT_VERIFIED', details: { from: e.adminVerifiedAmount, to: req.body.adminVerifiedAmount } });
    if (req.body.note) await db.insert(enquiryNotes).values({ enquiryId: e.id, adminId: req.admin!.id, note: req.body.note });
    await audit(req, { action: 'ENQUIRY_AMOUNT_VERIFIED', entity: 'enquiry', entityId: e.id, details: { from: e.adminVerifiedAmount, to: req.body.adminVerifiedAmount } });
    res.json({ enquiry: listItem(u) });
  }));

enquiriesRouter.post('/:id/notes', requirePermission('enquiry.note'),
  validate(z.object({ id: uuidParam }), 'params'), validate(z.object({ note: z.string().trim().min(1, 'Note cannot be empty').max(2000) })),
  ah(async (req, res) => {
    const [e] = await db.select({ id: enquiries.id }).from(enquiries).where(eq(enquiries.id, req.params.id)).limit(1);
    if (!e) throw notFound('Enquiry not found');
    const [n] = await db.insert(enquiryNotes).values({ enquiryId: e.id, adminId: req.admin!.id, note: req.body.note }).returning();
    await audit(req, { action: 'ENQUIRY_NOTE_ADDED', entity: 'enquiry', entityId: e.id });
    res.status(201).json({ note: { id: n.id, note: n.note, admin: req.admin!.name, createdAt: n.createdAt } });
  }));

/** Loan processing is a separate track – it can only move once the enquiry is approved. */
enquiriesRouter.patch('/:id/processing', requirePermission('enquiry.processing'),
  validate(z.object({ id: uuidParam }), 'params'),
  validate(z.object({ processingStatus: z.enum(PROCESSING), note: z.string().trim().max(2000).optional() })),
  ah(async (req, res) => {
    const [e] = await db.select().from(enquiries).where(eq(enquiries.id, req.params.id)).limit(1);
    if (!e) throw notFound('Enquiry not found');
    if (req.body.processingStatus !== 'NOT_STARTED' && !['APPROVED', 'COMPLETED'].includes(e.status))
      throw conflict('Loan processing can start only after the enquiry is approved');
    const [u] = await db.update(enquiries).set({ processingStatus: req.body.processingStatus, updatedAt: new Date() }).where(eq(enquiries.id, e.id)).returning();
    await db.insert(enquiryEvents).values({ enquiryId: e.id, actorType: 'ADMIN', actorId: req.admin!.id, actorName: req.admin!.name, action: 'PROCESSING_UPDATED', fromStatus: e.processingStatus, toStatus: req.body.processingStatus });
    if (req.body.note) await db.insert(enquiryNotes).values({ enquiryId: e.id, adminId: req.admin!.id, note: req.body.note });
    await audit(req, { action: 'ENQUIRY_PROCESSING_UPDATED', entity: 'enquiry', entityId: e.id, details: { from: e.processingStatus, to: req.body.processingStatus } });
    res.json({ enquiry: listItem(u) });
  }));
