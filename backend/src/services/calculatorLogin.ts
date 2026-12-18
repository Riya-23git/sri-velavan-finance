import { randomUUID } from 'node:crypto';
import { and, eq, isNull, sql } from 'drizzle-orm';
import type { Request } from 'express';
import { db } from '../db';
import { calculatorLogins, customers } from '../db/schema';
import { calculatorSessionId } from '../middleware/auth';
import type { AutoInput, AutoResult, VehicleCondition } from './calculation';

type Who = { sessionId: string; name: string; mobile: string };
type Inputs = AutoInput & { category: NonNullable<(typeof calculatorLogins.$inferInsert)['category']> };

export const newCalculatorSession = () => randomUUID();

/** The visitor who logged in to the calculator from this browser, or null */
export async function findCalculatorLogin(req: Request): Promise<Who | null> {
  const sessionId = calculatorSessionId(req);
  if (!sessionId) return null;
  const [r] = await db.select({ sessionId: calculatorLogins.sessionId, name: calculatorLogins.name, mobile: calculatorLogins.mobile })
    .from(calculatorLogins).where(eq(calculatorLogins.sessionId, sessionId)).limit(1);
  return r ?? null;
}

/** Everyone who signs in is listed under Customers, one row per mobile. An existing customer's name is never replaced. */
export async function rememberCustomer({ name, mobile }: Pick<Who, 'name' | 'mobile'>) {
  await db.insert(customers).values({ name, mobile })
    .onConflictDoUpdate({ target: customers.mobile, set: { name: sql`coalesce(${customers.name}, excluded.name)` } });
}

/** Signed in without a calculation yet */
export async function saveSignIn(who: Who) { await db.insert(calculatorLogins).values(who); }

/** Keeps the latest figures of each vehicle type the visitor worked out */
export async function saveCalculation(who: Who, inputs: Inputs, result: AutoResult & { vehicleCondition?: VehicleCondition | null }) {
  const figures = {
    vehicleCondition: result.vehicleCondition ?? null,
    vehiclePrice: String(inputs.vehiclePrice), downPayment: String(inputs.downPayment), financeAmount: String(result.financeAmount),
    tenureMonths: inputs.tenureMonths, monthlyEmi: String(result.monthlyEmi),
  };
  // First calculation after signing in: complete that row instead of adding a second one
  const filled = await db.update(calculatorLogins).set({ category: inputs.category, ...figures, updatedAt: new Date() })
    .where(and(eq(calculatorLogins.sessionId, who.sessionId), isNull(calculatorLogins.category))).returning({ id: calculatorLogins.id });
  if (filled.length) return;
  await db.insert(calculatorLogins).values({ ...who, category: inputs.category, ...figures })
    .onConflictDoUpdate({ target: [calculatorLogins.sessionId, calculatorLogins.category], set: { ...figures, updatedAt: new Date() } });
}
