import { Router } from 'express';
import { count, desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from '../../db';
import { branches, customers, enquiries } from '../../db/schema';
import { ah } from '../../lib/asyncHandler';
import { num } from '../../lib/money';
import { requirePermission } from '../../middleware/auth';
import { STATUS_GROUP } from '../../config/enquiryStatus';
import { getCurrentRate } from '../../services/config';

export const dashboardRouter = Router();

dashboardRouter.get('/', requirePermission('dashboard.view'), ah(async (_req, res) => {
  const one = async (q: Promise<{ c: number }[]>) => Number((await q)[0]?.c ?? 0);
  const [totalCustomers, totalEnquiries, autoEnq, goldEnq, fresh, approved, totalBranches, gold, silver] = await Promise.all([
    one(db.select({ c: count() }).from(customers)),
    one(db.select({ c: count() }).from(enquiries)),
    one(db.select({ c: count() }).from(enquiries).where(eq(enquiries.type, 'AUTO'))),
    one(db.select({ c: count() }).from(enquiries).where(eq(enquiries.type, 'GOLD'))),
    one(db.select({ c: count() }).from(enquiries).where(inArray(enquiries.status, STATUS_GROUP.SUBMITTED!))),
    one(db.select({ c: count() }).from(enquiries).where(eq(enquiries.status, 'APPROVED'))),
    one(db.select({ c: count() }).from(branches).where(eq(branches.isActive, true))),
    getCurrentRate('GOLD_22K'),
    getCurrentRate('SILVER'),
  ]);
  const recent = await db.query.enquiries.findMany({
    orderBy: [desc(enquiries.createdAt)], limit: 8,
    with: { branch: { columns: { name: true } } },
  });
  const byStatus = await db.select({ status: enquiries.status, c: count() }).from(enquiries).groupBy(enquiries.status);
  const last7 = await db.select({
    day: sql<string>`to_char(date_trunc('day', ${enquiries.createdAt} AT TIME ZONE 'Asia/Kolkata'), 'YYYY-MM-DD')`,
    c: count(),
  }).from(enquiries).where(sql`${enquiries.createdAt} > now() - interval '7 days'`).groupBy(sql`1`).orderBy(sql`1`);

  res.json({
    cards: { totalCustomers, totalEnquiries, autoEnquiries: autoEnq, goldEnquiries: goldEnq, newEnquiries: fresh, approvedEnquiries: approved, totalBranches },
    rates: {
      GOLD_22K: gold && { ratePerGram: num(gold.ratePerGram), effectiveAt: gold.effectiveAt },
      SILVER: silver && { ratePerGram: num(silver.ratePerGram), effectiveAt: silver.effectiveAt },
    },
    byStatus: Object.fromEntries(byStatus.map((r) => [r.status, Number(r.c)])),
    last7Days: last7.map((r) => ({ day: r.day, count: Number(r.c) })),
    recentEnquiries: recent.map((e) => ({
      id: e.id, referenceNo: e.referenceNo, customerName: e.customerName, mobile: e.mobile, type: e.type, category: e.category,
      subject: e.type === 'GENERAL' ? (e.inputs as { subject?: string } | null)?.subject ?? null : null,
      vehicleCondition: (e.inputs as { vehicleCondition?: string } | null)?.vehicleCondition ?? null,
      requestedAmount: e.requestedAmount !== null ? num(e.requestedAmount) : null, status: e.status, branch: e.branch?.name ?? null, createdAt: e.createdAt,
    })),
  });
}));
