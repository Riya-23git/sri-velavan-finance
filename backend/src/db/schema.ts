/**
 * Sri Velavan Finance – database schema (PostgreSQL, Drizzle ORM)
 *
 * Conventions
 *  - UUID primary keys (no guessable sequential ids exposed to customers)
 *  - Money stored as NUMERIC(14,2); rates as NUMERIC(8,3)
 *  - Every business setting lives in the database – nothing is hard-coded
 */
import {
  pgTable, pgEnum, uuid, text, varchar, boolean, integer, numeric, timestamp, jsonb, index, uniqueIndex,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// ─── Enums ────────────────────────────────────────────────────────────
export const adminRoleEnum = pgEnum('admin_role', ['SUPER_ADMIN', 'ADMIN', 'STAFF']);
export const autoCategoryEnum = pgEnum('auto_category', ['TWO_WHEELER', 'FOUR_WHEELER', 'HEAVY_VEHICLE']);
export const metalTypeEnum = pgEnum('metal_type', ['GOLD_22K', 'SILVER']);
export const interestMethodEnum = pgEnum('interest_method', ['FLAT', 'REDUCING']);
export const feeTypeEnum = pgEnum('fee_type', ['PERCENT', 'FIXED']);
export const rateStatusEnum = pgEnum('rate_status', ['DRAFT', 'PUBLISHED', 'UNPUBLISHED']);
export const enquiryTypeEnum = pgEnum('enquiry_type', ['AUTO', 'GOLD', 'GENERAL']);
export const enquiryStatusEnum = pgEnum('enquiry_status', [
  'SUBMITTED', 'UNDER_REVIEW', 'MORE_INFO_REQUESTED', 'CONTACT_CUSTOMER', 'APPROVED', 'REJECTED', 'COMPLETED',
]);
/** Separate from enquiry review – approval of an enquiry is NOT a disbursement. */
export const processingStatusEnum = pgEnum('loan_processing_status', [
  'NOT_STARTED', 'DOCUMENTS_PENDING', 'IN_PROCESS', 'SANCTIONED', 'DISBURSED', 'CLOSED', 'CANCELLED',
]);
/** Where the team stands with a customer after phoning them */
export const followUpEnum = pgEnum('follow_up', ['TO_CALL', 'INTERESTED', 'NOT_INTERESTED']);
export const actorTypeEnum = pgEnum('actor_type', ['ADMIN', 'CUSTOMER', 'SYSTEM']);

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
};

// ─── Admin users ──────────────────────────────────────────────────────
export const adminUsers = pgTable('admin_users', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 120 }).notNull(),
  username: varchar('username', { length: 60 }).notNull().unique(),
  mobile: varchar('mobile', { length: 10 }).unique(),
  passwordHash: text('password_hash').notNull(),
  role: adminRoleEnum('role').notNull().default('STAFF'),
  isActive: boolean('is_active').notNull().default(true),
  tokenVersion: integer('token_version').notNull().default(0),
  failedLogins: integer('failed_logins').notNull().default(0),
  lockedUntil: timestamp('locked_until', { withTimezone: true }),
  lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
  ...timestamps,
});

// ─── Branches ─────────────────────────────────────────────────────────
export const branches = pgTable('branches', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 150 }).notNull(),
  slug: varchar('slug', { length: 160 }).notNull().unique(),
  address: text('address').notNull(),
  district: varchar('district', { length: 100 }).notNull(),
  state: varchar('state', { length: 100 }).notNull().default('Tamil Nadu'),
  pincode: varchar('pincode', { length: 6 }).notNull(),
  phone: varchar('phone', { length: 15 }).notNull(),
  email: varchar('email', { length: 150 }),
  mapUrl: text('map_url'),
  latitude: numeric('latitude', { precision: 10, scale: 7 }),
  longitude: numeric('longitude', { precision: 10, scale: 7 }),
  workingHours: text('working_hours'),
  isPublished: boolean('is_published').notNull().default(false),
  isActive: boolean('is_active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  ...timestamps,
});

export const branchPhotos = pgTable('branch_photos', {
  id: uuid('id').primaryKey().defaultRandom(),
  branchId: uuid('branch_id').notNull().references(() => branches.id, { onDelete: 'cascade' }),
  url: text('url').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// ─── Customers (mobile + OTP only) ────────────────────────────────────
export const customers = pgTable('customers', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 120 }),
  mobile: varchar('mobile', { length: 10 }).notNull().unique(),
  email: varchar('email', { length: 150 }),
  preferredBranchId: uuid('preferred_branch_id').references(() => branches.id, { onDelete: 'set null' }),
  isVerified: boolean('is_verified').notNull().default(false),
  isActive: boolean('is_active').notNull().default(true),
  tokenVersion: integer('token_version').notNull().default(0),
  lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
  followUp: followUpEnum('follow_up').notNull().default('TO_CALL'),
  ...timestamps,
});

export const otpRequests = pgTable('otp_requests', {
  id: uuid('id').primaryKey().defaultRandom(),
  mobile: varchar('mobile', { length: 10 }).notNull(),
  codeHash: text('code_hash').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  attempts: integer('attempts').notNull().default(0),
  consumedAt: timestamp('consumed_at', { withTimezone: true }),
  ip: varchar('ip', { length: 64 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('otp_mobile_created_idx').on(t.mobile, t.createdAt)]);

// ─── EMI calculator logins ────────────────────────────────────────────
/**
 * Name + mobile a visitor gives to see the EMI, with the loan they worked out (latest figures per vehicle type).
 * The number is NOT checked by OTP, so this never creates or opens a customer account.
 */
export const calculatorLogins = pgTable('calculator_logins', {
  id: uuid('id').primaryKey().defaultRandom(),
  sessionId: uuid('session_id').notNull(),
  name: varchar('name', { length: 120 }).notNull(),
  mobile: varchar('mobile', { length: 10 }).notNull(),
  /** Loan figures stay empty until the visitor calculates an EMI */
  category: autoCategoryEnum('category'),
  /** NEW / USED; null when the category has a single rate */
  vehicleCondition: varchar('vehicle_condition', { length: 4 }),
  vehiclePrice: numeric('vehicle_price', { precision: 14, scale: 2 }),
  downPayment: numeric('down_payment', { precision: 14, scale: 2 }),
  financeAmount: numeric('finance_amount', { precision: 14, scale: 2 }),
  tenureMonths: integer('tenure_months'),
  monthlyEmi: numeric('monthly_emi', { precision: 14, scale: 2 }),
  ...timestamps,
}, (t) => [
  uniqueIndex('calculator_logins_session_category_idx').on(t.sessionId, t.category),
  index('calculator_logins_updated_idx').on(t.updatedAt),
  index('calculator_logins_mobile_idx').on(t.mobile),
]);

// ─── Auto finance configuration (one row per category) ───────────────
export const autoFinanceSettings = pgTable('auto_finance_settings', {
  id: uuid('id').primaryKey().defaultRandom(),
  category: autoCategoryEnum('category').notNull().unique(),
  displayName: varchar('display_name', { length: 100 }).notNull(),
  tagline: varchar('tagline', { length: 200 }),
  description: text('description'),
  enabled: boolean('enabled').notNull().default(true),
  /** Annual interest rate in % */
  interestRate: numeric('interest_rate', { precision: 8, scale: 3 }).notNull(),
  /** Annual rate for old (used) vehicles. When set, the customer picks New / Old and interestRate applies to new vehicles only. */
  usedInterestRate: numeric('used_interest_rate', { precision: 8, scale: 3 }),
  calculationMethod: interestMethodEnum('calculation_method').notNull().default('REDUCING'),
  minLoanAmount: numeric('min_loan_amount', { precision: 14, scale: 2 }).notNull(),
  maxLoanAmount: numeric('max_loan_amount', { precision: 14, scale: 2 }).notNull(),
  minTenureMonths: integer('min_tenure_months').notNull(),
  maxTenureMonths: integer('max_tenure_months').notNull(),
  /** Maximum % of vehicle price that can be financed (min down payment = 100 - this) */
  maxFinancePercent: numeric('max_finance_percent', { precision: 6, scale: 2 }).notNull().default('90'),
  processingFeeType: feeTypeEnum('processing_fee_type').notNull().default('PERCENT'),
  processingFeeValue: numeric('processing_fee_value', { precision: 12, scale: 2 }).notNull().default('0'),
  /** [{ label: string, amount: number }] – fixed other charges */
  otherFees: jsonb('other_fees').$type<{ label: string; amount: number }[]>().notNull().default([]),
  features: jsonb('features').$type<string[]>().notNull().default([]),
  imageUrl: text('image_url'),
  updatedById: uuid('updated_by_id').references(() => adminUsers.id, { onDelete: 'set null' }),
  ...timestamps,
});

// ─── Gold / silver loan configuration (one row per metal) ────────────
export type PurityOption = { code: string; label: string; percent: number };
export type Deduction = { label: string; type: 'PERCENT' | 'FIXED'; value: number };

export const goldLoanSettings = pgTable('gold_loan_settings', {
  id: uuid('id').primaryKey().defaultRandom(),
  metal: metalTypeEnum('metal').notNull().unique(),
  displayName: varchar('display_name', { length: 100 }).notNull(),
  description: text('description'),
  enabled: boolean('enabled').notNull().default(true),
  /** Loan-to-value % applied on the assessed metal value */
  ltvPercent: numeric('ltv_percent', { precision: 6, scale: 2 }).notNull(),
  /** Purity adjustment options – percent of the published rate applied */
  purityOptions: jsonb('purity_options').$type<PurityOption[]>().notNull().default([]),
  /** % of net weight deducted for wastage / impurities during valuation */
  weightDeductionPercent: numeric('weight_deduction_percent', { precision: 6, scale: 2 }).notNull().default('0'),
  /** Fixed ₹ deducted per item (e.g. hooks / clasps) */
  deductionPerItem: numeric('deduction_per_item', { precision: 12, scale: 2 }).notNull().default('0'),
  additionalDeductions: jsonb('additional_deductions').$type<Deduction[]>().notNull().default([]),
  processingFeeType: feeTypeEnum('processing_fee_type').notNull().default('PERCENT'),
  processingFeeValue: numeric('processing_fee_value', { precision: 12, scale: 2 }).notNull().default('0'),
  minLoanAmount: numeric('min_loan_amount', { precision: 14, scale: 2 }).notNull().default('0'),
  maxLoanAmount: numeric('max_loan_amount', { precision: 14, scale: 2 }).notNull(),
  minWeightGrams: numeric('min_weight_grams', { precision: 10, scale: 3 }).notNull().default('1'),
  maxWeightGrams: numeric('max_weight_grams', { precision: 10, scale: 3 }).notNull().default('5000'),
  /** Eligible amount rounded DOWN to this multiple (e.g. 100) */
  roundDownTo: integer('round_down_to').notNull().default(100),
  /** Display only – monthly interest % shown to customers */
  interestRateMonthly: numeric('interest_rate_monthly', { precision: 6, scale: 3 }),
  maxTenureMonths: integer('max_tenure_months'),
  features: jsonb('features').$type<string[]>().notNull().default([]),
  valuationNotes: text('valuation_notes'),
  imageUrl: text('image_url'),
  updatedById: uuid('updated_by_id').references(() => adminUsers.id, { onDelete: 'set null' }),
  ...timestamps,
});

/** Daily metal rates – full history kept, only PUBLISHED rows are visible publicly. */
export const metalRates = pgTable('metal_rates', {
  id: uuid('id').primaryKey().defaultRandom(),
  metal: metalTypeEnum('metal').notNull(),
  ratePerGram: numeric('rate_per_gram', { precision: 12, scale: 2 }).notNull(),
  effectiveAt: timestamp('effective_at', { withTimezone: true }).notNull(),
  status: rateStatusEnum('status').notNull().default('DRAFT'),
  notes: text('notes'),
  createdById: uuid('created_by_id').references(() => adminUsers.id, { onDelete: 'set null' }),
  publishedById: uuid('published_by_id').references(() => adminUsers.id, { onDelete: 'set null' }),
  publishedAt: timestamp('published_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('metal_rates_lookup_idx').on(t.metal, t.status, t.effectiveAt)]);

// ─── Enquiries ────────────────────────────────────────────────────────
export const enquiries = pgTable('enquiries', {
  id: uuid('id').primaryKey().defaultRandom(),
  referenceNo: varchar('reference_no', { length: 24 }).notNull().unique(),
  type: enquiryTypeEnum('type').notNull(),
  /** TWO_WHEELER | FOUR_WHEELER | HEAVY_VEHICLE | GOLD_22K | SILVER | GENERAL */
  category: varchar('category', { length: 30 }).notNull(),
  customerId: uuid('customer_id').notNull().references(() => customers.id, { onDelete: 'restrict' }),
  branchId: uuid('branch_id').references(() => branches.id, { onDelete: 'set null' }),
  customerName: varchar('customer_name', { length: 120 }).notNull(),
  mobile: varchar('mobile', { length: 10 }).notNull(),
  email: varchar('email', { length: 150 }),
  message: text('message'),
  /** Raw inputs typed by the customer */
  inputs: jsonb('inputs').$type<Record<string, unknown>>().notNull().default({}),
  /** Calculation the browser displayed (never trusted) */
  customerCalculation: jsonb('customer_calculation').$type<Record<string, unknown> | null>(),
  /** Backend calculation at submission time – source of truth */
  systemCalculation: jsonb('system_calculation').$type<Record<string, unknown> | null>(),
  /** Frozen copy of every rate/setting used – later rate changes never alter this enquiry */
  rateSnapshot: jsonb('rate_snapshot').$type<Record<string, unknown> | null>(),
  requestedAmount: numeric('requested_amount', { precision: 14, scale: 2 }),
  systemAmount: numeric('system_amount', { precision: 14, scale: 2 }),
  calculationDifference: numeric('calculation_difference', { precision: 14, scale: 2 }),
  adminVerifiedAmount: numeric('admin_verified_amount', { precision: 14, scale: 2 }),
  status: enquiryStatusEnum('status').notNull().default('SUBMITTED'),
  processingStatus: processingStatusEnum('processing_status').notNull().default('NOT_STARTED'),
  /** Message visible to the customer */
  adminResponse: text('admin_response'),
  reviewedById: uuid('reviewed_by_id').references(() => adminUsers.id, { onDelete: 'set null' }),
  reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
  approvedById: uuid('approved_by_id').references(() => adminUsers.id, { onDelete: 'set null' }),
  approvedAt: timestamp('approved_at', { withTimezone: true }),
  ...timestamps,
}, (t) => [
  index('enquiries_status_idx').on(t.status),
  index('enquiries_customer_idx').on(t.customerId),
  index('enquiries_created_idx').on(t.createdAt),
]);

/** Internal admin-only notes */
export const enquiryNotes = pgTable('enquiry_notes', {
  id: uuid('id').primaryKey().defaultRandom(),
  enquiryId: uuid('enquiry_id').notNull().references(() => enquiries.id, { onDelete: 'cascade' }),
  adminId: uuid('admin_id').references(() => adminUsers.id, { onDelete: 'set null' }),
  note: text('note').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

/** Status timeline – who did what, when */
export const enquiryEvents = pgTable('enquiry_events', {
  id: uuid('id').primaryKey().defaultRandom(),
  enquiryId: uuid('enquiry_id').notNull().references(() => enquiries.id, { onDelete: 'cascade' }),
  actorType: actorTypeEnum('actor_type').notNull(),
  actorId: uuid('actor_id'),
  actorName: varchar('actor_name', { length: 120 }),
  action: varchar('action', { length: 60 }).notNull(),
  fromStatus: varchar('from_status', { length: 40 }),
  toStatus: varchar('to_status', { length: 40 }),
  details: jsonb('details').$type<Record<string, unknown>>(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('enquiry_events_enquiry_idx').on(t.enquiryId)]);

// ─── Website content ──────────────────────────────────────────────────
export const siteSettings = pgTable('site_settings', {
  key: varchar('key', { length: 60 }).primaryKey(),
  value: jsonb('value').$type<Record<string, unknown>>().notNull(),
  updatedById: uuid('updated_by_id').references(() => adminUsers.id, { onDelete: 'set null' }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const banners = pgTable('banners', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: varchar('title', { length: 150 }).notNull(),
  subtitle: text('subtitle'),
  imageUrl: text('image_url'),
  ctaLabel: varchar('cta_label', { length: 60 }),
  ctaLink: varchar('cta_link', { length: 255 }),
  /** HOME_PROMO | AUTO | GOLD */
  placement: varchar('placement', { length: 30 }).notNull().default('HOME_PROMO'),
  isActive: boolean('is_active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  ...timestamps,
});

// ─── Audit log ────────────────────────────────────────────────────────
export const auditLogs = pgTable('audit_logs', {
  id: uuid('id').primaryKey().defaultRandom(),
  actorType: actorTypeEnum('actor_type').notNull(),
  actorId: uuid('actor_id'),
  actorName: varchar('actor_name', { length: 120 }),
  action: varchar('action', { length: 80 }).notNull(),
  entity: varchar('entity', { length: 60 }).notNull(),
  entityId: varchar('entity_id', { length: 64 }),
  details: jsonb('details').$type<Record<string, unknown>>(),
  ip: varchar('ip', { length: 64 }),
  userAgent: text('user_agent'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('audit_created_idx').on(t.createdAt), index('audit_entity_idx').on(t.entity, t.entityId)]);

// ─── Relations ────────────────────────────────────────────────────────
export const branchesRelations = relations(branches, ({ many }) => ({ photos: many(branchPhotos) }));
export const branchPhotosRelations = relations(branchPhotos, ({ one }) => ({
  branch: one(branches, { fields: [branchPhotos.branchId], references: [branches.id] }),
}));
export const customersRelations = relations(customers, ({ one, many }) => ({
  preferredBranch: one(branches, { fields: [customers.preferredBranchId], references: [branches.id] }),
  enquiries: many(enquiries),
}));
export const enquiriesRelations = relations(enquiries, ({ one, many }) => ({
  customer: one(customers, { fields: [enquiries.customerId], references: [customers.id] }),
  branch: one(branches, { fields: [enquiries.branchId], references: [branches.id] }),
  reviewedBy: one(adminUsers, { fields: [enquiries.reviewedById], references: [adminUsers.id], relationName: 'reviewer' }),
  approvedBy: one(adminUsers, { fields: [enquiries.approvedById], references: [adminUsers.id], relationName: 'approver' }),
  notes: many(enquiryNotes),
  events: many(enquiryEvents),
}));
export const enquiryNotesRelations = relations(enquiryNotes, ({ one }) => ({
  enquiry: one(enquiries, { fields: [enquiryNotes.enquiryId], references: [enquiries.id] }),
  admin: one(adminUsers, { fields: [enquiryNotes.adminId], references: [adminUsers.id] }),
}));
export const enquiryEventsRelations = relations(enquiryEvents, ({ one }) => ({
  enquiry: one(enquiries, { fields: [enquiryEvents.enquiryId], references: [enquiries.id] }),
}));
export const adminUsersRelations = relations(adminUsers, ({ many }) => ({
  reviewed: many(enquiries, { relationName: 'reviewer' }),
  approved: many(enquiries, { relationName: 'approver' }),
}));
export const metalRatesRelations = relations(metalRates, ({ one }) => ({
  createdBy: one(adminUsers, { fields: [metalRates.createdById], references: [adminUsers.id] }),
}));

export type AdminRole = (typeof adminRoleEnum.enumValues)[number];
export type AutoCategory = (typeof autoCategoryEnum.enumValues)[number];
export type MetalType = (typeof metalTypeEnum.enumValues)[number];
export type EnquiryStatus = (typeof enquiryStatusEnum.enumValues)[number];
export type ProcessingStatus = (typeof processingStatusEnum.enumValues)[number];
export type AutoFinanceSetting = typeof autoFinanceSettings.$inferSelect;
export type GoldLoanSetting = typeof goldLoanSettings.$inferSelect;
