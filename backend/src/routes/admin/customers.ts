import { Router } from 'express';
import { and, count, desc, eq, ilike, inArray, isNotNull, isNull, max, or, sql, type SQL } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db';
import { calculatorLogins, customers, enquiries, followUpEnum } from '../../db/schema';
import { ah } from '../../lib/asyncHandler';
import { num } from '../../lib/money';
import { notFound } from '../../lib/errors';
import { pagination, uuidParam } from '../../lib/validators';
import { validate } from '../../middleware/validate';
import { requirePermission } from '../../middleware/auth';
import { audit } from '../../services/audit';
import { loanInfo } from '../../services/enquiry';

export const customersRouter = Router();

const FOLLOW_UP = followUpEnum.enumValues;
const listQuery = pagination.extend({
  q: z.string().trim().max(60).optional(),
  /** ENQUIRY = sent an enquiry; EMI = worked out an EMI only; SIGNIN = neither */
  kind: z.enum(['ENQUIRY', 'EMI', 'SIGNIN']).optional(),
  followUp: z.enum(FOLLOW_UP).optional(),
});
const n = (v: string | null) => (v !== null ? num(v) : null);

const calcView = (r: typeof calculatorLogins.$inferSelect) => ({
  id: r.id, name: r.name, category: r.category, vehicleCondition: r.vehicleCondition,
  vehiclePrice: n(r.vehiclePrice), downPayment: n(r.downPayment), financeAmount: n(r.financeAmount),
  tenureMonths: r.tenureMonths, monthlyEmi: n(r.monthlyEmi), updatedAt: r.updatedAt,
});

customersRouter.get('/', requirePermission('customer.view'), validate(listQuery, 'query'), ah(async (req, res) => {
  const q = req.query as unknown as z.infer<typeof listQuery>;
  const sent = db.select({ customerId: enquiries.customerId, total: count().as('total'), latest: max(enquiries.createdAt).as('latest_enquiry') })
    .from(enquiries).groupBy(enquiries.customerId).as('sent');
  const visits = db.select({
    mobile: calculatorLogins.mobile, calcs: count(calculatorLogins.category).as('calcs'), latest: max(calculatorLogins.updatedAt).as('latest_visit'),
  }).from(calculatorLogins).groupBy(calculatorLogins.mobile).as('visits');
  const kind = sql<'ENQUIRY' | 'EMI' | 'SIGNIN'>`case when ${sent.total} > 0 then 'ENQUIRY' when ${visits.calcs} > 0 then 'EMI' else 'SIGNIN' end`;
  const lastSeen = sql`greatest(${customers.createdAt}, ${customers.lastLoginAt}, ${sent.latest}, ${visits.latest})`.mapWith(customers.createdAt);

  const w: SQL[] = [];
  if (q.q) { const like = `%${q.q.replace(/[%_\\]/g, (m) => '\\' + m)}%`; w.push(or(ilike(customers.name, like), ilike(customers.mobile, like))!); }
  if (q.kind === 'ENQUIRY') w.push(isNotNull(sent.total));
  if (q.kind === 'EMI') w.push(isNull(sent.total), sql`${visits.calcs} > 0`);
  if (q.kind === 'SIGNIN') w.push(isNull(sent.total), sql`coalesce(${visits.calcs}, 0) = 0`);
  if (q.followUp) w.push(eq(customers.followUp, q.followUp));
  const where = w.length ? and(...w) : undefined;

  const [rows, [{ total }]] = await Promise.all([
    db.select({ c: customers, total: sent.total, kind, lastSeen }).from(customers)
      .leftJoin(sent, eq(sent.customerId, customers.id)).leftJoin(visits, eq(visits.mobile, customers.mobile))
      .where(where).orderBy(desc(lastSeen), desc(customers.id)).limit(q.pageSize).offset((q.page - 1) * q.pageSize),
    db.select({ total: count() }).from(customers)
      .leftJoin(sent, eq(sent.customerId, customers.id)).leftJoin(visits, eq(visits.mobile, customers.mobile)).where(where),
  ]);

  // The last loan each listed customer looked at: their newest calculation or enquiry, whichever is later
  const [calcs, sentLoans] = rows.length ? await Promise.all([
    db.selectDistinctOn([calculatorLogins.mobile]).from(calculatorLogins)
      .where(and(inArray(calculatorLogins.mobile, rows.map((r) => r.c.mobile)), isNotNull(calculatorLogins.category)))
      .orderBy(calculatorLogins.mobile, desc(calculatorLogins.updatedAt)),
    db.selectDistinctOn([enquiries.customerId]).from(enquiries)
      .where(inArray(enquiries.customerId, rows.map((r) => r.c.id))).orderBy(enquiries.customerId, desc(enquiries.createdAt)),
  ]) : [[], []];
  const lastLoan = (id: string, mobile: string) => {
    const c = calcs.find((x) => x.mobile === mobile); const e = sentLoans.find((x) => x.customerId === id);
    if (c && (!e || c.updatedAt > e.createdAt)) {
      return { type: 'AUTO', category: c.category, subject: null, vehicleCondition: c.vehicleCondition, amount: n(c.financeAmount), monthlyEmi: n(c.monthlyEmi), tenureMonths: c.tenureMonths };
    }
    return e ? { type: e.type, category: e.category, amount: n(e.requestedAmount), ...loanInfo(e) } : null;
  };
  res.json({
    items: rows.map((r) => ({
      id: r.c.id, name: r.c.name, mobile: r.c.mobile, kind: r.kind, lastLoan: lastLoan(r.c.id, r.c.mobile),
      totalEnquiries: Number(r.total ?? 0), followUp: r.c.followUp, lastSeenAt: r.lastSeen,
    })),
    total: Number(total), page: q.page, pageSize: q.pageSize,
  });
}));

customersRouter.get('/:id', requirePermission('customer.view'), validate(z.object({ id: uuidParam }), 'params'), ah(async (req, res) => {
  const c = await db.query.customers.findFirst({
    where: eq(customers.id, req.params.id),
    with: { enquiries: { orderBy: [desc(enquiries.createdAt)], with: { branch: { columns: { name: true } } } } },
  });
  if (!c) throw notFound('Customer not found');
  const calcs = await db.select().from(calculatorLogins).where(eq(calculatorLogins.mobile, c.mobile)).orderBy(desc(calculatorLogins.updatedAt));
  await audit(req, { action: 'CUSTOMER_VIEWED', entity: 'customer', entityId: c.id });
  res.json({
    customer: {
      id: c.id, name: c.name, mobile: c.mobile, email: c.email, isActive: c.isActive, followUp: c.followUp, firstSeenAt: c.createdAt,
      lastSeenAt: new Date(Math.max(...[c.createdAt, c.lastLoginAt, c.enquiries[0]?.createdAt, calcs[0]?.updatedAt].map((t) => t?.getTime() ?? 0))),
      calculations: calcs.filter((r) => r.category).map(calcView),
      enquiries: c.enquiries.map((e) => ({
        id: e.id, referenceNo: e.referenceNo, type: e.type, category: e.category, status: e.status, processingStatus: e.processingStatus,
        requestedAmount: n(e.requestedAmount), branch: e.branch?.name ?? null, createdAt: e.createdAt, ...loanInfo(e),
      })),
    },
  });
}));

/** Everyone who may add notes to an enquiry may record how a phone call went */
customersRouter.patch('/:id/follow-up', requirePermission('enquiry.note'), validate(z.object({ id: uuidParam }), 'params'),
  validate(z.object({ followUp: z.enum(FOLLOW_UP) })), ah(async (req, res) => {
    const [c] = await db.update(customers).set({ followUp: req.body.followUp, updatedAt: new Date() }).where(eq(customers.id, req.params.id)).returning();
    if (!c) throw notFound('Customer not found');
    await audit(req, { action: 'CUSTOMER_FOLLOW_UP', entity: 'customer', entityId: c.id, details: { followUp: c.followUp } });
    res.json({ ok: true, followUp: c.followUp });
  }));

customersRouter.patch('/:id/status', requirePermission('customer.manage'), validate(z.object({ id: uuidParam }), 'params'),
  validate(z.object({ isActive: z.boolean() })), ah(async (req, res) => {
    const [c] = await db.update(customers).set({ isActive: req.body.isActive, tokenVersion: sql`${customers.tokenVersion} + 1`, updatedAt: new Date() })
      .where(eq(customers.id, req.params.id)).returning();
    if (!c) throw notFound('Customer not found');
    await audit(req, { action: req.body.isActive ? 'CUSTOMER_ENABLED' : 'CUSTOMER_DISABLED', entity: 'customer', entityId: c.id });
    res.json({ ok: true, isActive: c.isActive });
  }));
