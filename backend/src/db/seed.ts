/**
 * Sample seed data. Safe to run multiple times:
 *  - settings/content are inserted only when missing (never overwrite admin edits)
 *  - sample customers/enquiries are created only when the enquiries table is empty
 *
 * All rates below are SAMPLE values – the business must review and update them from the admin panel.
 */
import bcrypt from 'bcryptjs';
import { count, eq } from 'drizzle-orm';
import { db, pool } from './index';
import {
  adminUsers, autoFinanceSettings, banners, branches, enquiries, enquiryEvents, goldLoanSettings, metalRates, siteSettings,
} from './schema';
import { CONTENT_KEYS, defaultContent } from '../config/content';
import { env } from '../config/env';
import { createEnquiry } from '../services/enquiry';

async function seedAdmins() {
  const users = [
    { name: 'Super Admin', username: (process.env.SEED_SUPERADMIN_USERNAME || 'admin').toLowerCase(), mobile: process.env.SEED_SUPERADMIN_MOBILE || '9000000001', role: 'SUPER_ADMIN' as const, password: process.env.SEED_SUPERADMIN_PASSWORD || 'Admin@12345' },
    { name: 'Branch Manager', username: 'manager', mobile: '9000000002', role: 'ADMIN' as const, password: 'Manager@12345' },
    { name: 'Front Office Staff', username: 'staff', mobile: '9000000003', role: 'STAFF' as const, password: 'Staff@12345' },
  ];
  const created: Record<string, string> = {};
  for (const u of users) {
    const [existing] = await db.select().from(adminUsers).where(eq(adminUsers.username, u.username)).limit(1);
    if (existing) { created[u.role] = existing.id; continue; }
    const [row] = await db.insert(adminUsers).values({ name: u.name, username: u.username, mobile: u.mobile, role: u.role, passwordHash: await bcrypt.hash(u.password, 12) }).returning();
    created[u.role] = row.id;
    console.log(`  + admin user ${u.username} (${u.role}) password: ${u.password}`);
  }
  return created;
}

async function seedAuto() {
  const rows = [
    {
      category: 'TWO_WHEELER' as const, displayName: 'Two Wheeler Finance', tagline: 'Ride home your dream bike today',
      description: 'Finance for new and pre-owned motorcycles, scooters and electric two-wheelers with quick approval and minimal documentation.',
      interestRate: '12.000', usedInterestRate: '24.000', calculationMethod: 'FLAT' as const, minLoanAmount: '20000', maxLoanAmount: '300000',
      minTenureMonths: 6, maxTenureMonths: 36, maxFinancePercent: '90', processingFeeType: 'PERCENT' as const, processingFeeValue: '2',
      otherFees: [{ label: 'Documentation charges', amount: 500 }],
      features: ['Up to 90% on-road finance', 'Approval in 24 hours', 'New & used bikes', 'Electric vehicles welcome'],
    },
    {
      category: 'FOUR_WHEELER' as const, displayName: 'Four Wheeler Finance', tagline: 'Cars for families and businesses',
      description: 'Affordable loans for new and used cars, taxis and light commercial vehicles with flexible tenure up to 7 years.',
      interestRate: '12.000', usedInterestRate: '24.000', calculationMethod: 'REDUCING' as const, minLoanAmount: '100000', maxLoanAmount: '2500000',
      minTenureMonths: 12, maxTenureMonths: 84, maxFinancePercent: '85', processingFeeType: 'PERCENT' as const, processingFeeValue: '1',
      otherFees: [{ label: 'Documentation charges', amount: 1500 }],
      features: ['Up to 85% finance', 'Tenure up to 84 months', 'Used car finance', 'Taxi & LCV finance'],
    },
    {
      category: 'HEAVY_VEHICLE' as const, displayName: 'Heavy Vehicle Finance', tagline: 'Power your transport business',
      description: 'Finance for trucks, tippers, buses, tractors and construction equipment, designed for fleet owners and first-time operators.',
      interestRate: '12.000', usedInterestRate: '24.000', calculationMethod: 'REDUCING' as const, minLoanAmount: '500000', maxLoanAmount: '7500000',
      minTenureMonths: 12, maxTenureMonths: 60, maxFinancePercent: '80', processingFeeType: 'PERCENT' as const, processingFeeValue: '1.5',
      otherFees: [{ label: 'Documentation charges', amount: 3000 }, { label: 'Valuation charges', amount: 2000 }],
      features: ['Trucks, buses & tippers', 'Tractors & equipment', 'Refinance available', 'First-time operators'],
    },
  ];
  for (const r of rows) await db.insert(autoFinanceSettings).values(r).onConflictDoNothing({ target: autoFinanceSettings.category });
}

async function seedGold() {
  await db.insert(goldLoanSettings).values([
    {
      metal: 'GOLD_22K', displayName: 'Gold Loan – 22K', enabled: true,
      description: 'Instant loans against your 22 carat gold jewellery. Your ornaments are safe in our secure vaults.',
      ltvPercent: '75', weightDeductionPercent: '2', deductionPerItem: '0', processingFeeType: 'PERCENT', processingFeeValue: '0.5',
      minLoanAmount: '1000', maxLoanAmount: '2500000', minWeightGrams: '1', maxWeightGrams: '1000', roundDownTo: 100,
      interestRateMonthly: '1.25', maxTenureMonths: 12,
      purityOptions: [
        { code: '22K', label: '22K (916 hallmark)', percent: 100 },
        { code: '21K', label: '21K (875)', percent: 95.45 },
        { code: '20K', label: '20K (833)', percent: 90.91 },
        { code: '18K', label: '18K (750)', percent: 81.82 },
      ],
      additionalDeductions: [],
      features: ['Loan in 30 minutes', 'Highest per-gram value', 'Secure insured vaults', 'Part payment anytime'],
      valuationNotes: 'Final value is determined after physical purity testing and net weight measurement at the branch. Stones, wax and non-gold parts are excluded.',
    },
    {
      metal: 'SILVER', displayName: 'Silver Loan', enabled: true,
      description: 'Quick loans against silver articles and ornaments with simple valuation.',
      ltvPercent: '65', weightDeductionPercent: '5', deductionPerItem: '0', processingFeeType: 'FIXED', processingFeeValue: '50',
      minLoanAmount: '500', maxLoanAmount: '500000', minWeightGrams: '10', maxWeightGrams: '20000', roundDownTo: 50,
      interestRateMonthly: '1.5', maxTenureMonths: 6,
      purityOptions: [
        { code: '999', label: 'Fine silver (999)', percent: 100 },
        { code: '925', label: 'Sterling (925)', percent: 92.5 },
        { code: '800', label: 'Standard (800)', percent: 80 },
      ],
      additionalDeductions: [],
      features: ['Articles & ornaments', 'Simple valuation', 'Same-day loan'],
      valuationNotes: 'Silver articles are tested at the branch. Hollow or mixed-metal articles are valued on net silver content only.',
    },
  ]).onConflictDoNothing({ target: goldLoanSettings.metal });
}

async function seedRates(adminId: string) {
  const [{ c }] = await db.select({ c: count() }).from(metalRates);
  if (Number(c) > 0) return;
  const gold = [11640, 11700, 11685, 11760, 11810, 11795, 11850];
  const silver = [166, 168, 167, 170, 171, 170, 172];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400_000);
    const day = new Date(d.getTime() + 330 * 60_000).toISOString().slice(0, 10);
    const eff = new Date(`${day}T09:30:00+05:30`);
    const effectiveAt = eff > now ? new Date(now.getTime() - 60_000) : eff;
    await db.insert(metalRates).values([
      { metal: 'GOLD_22K', ratePerGram: String(gold[6 - i]), effectiveAt, status: 'PUBLISHED', notes: 'Sample rate', createdById: adminId, publishedById: adminId, publishedAt: effectiveAt },
      { metal: 'SILVER', ratePerGram: String(silver[6 - i]), effectiveAt, status: 'PUBLISHED', notes: 'Sample rate', createdById: adminId, publishedById: adminId, publishedAt: effectiveAt },
    ]);
  }
}

async function seedBranches() {
  const [{ c }] = await db.select({ c: count() }).from(branches);
  if (Number(c) > 0) return db.select().from(branches);
  const list = [
    { name: 'Thanjavur Main Branch', slug: 'thanjavur-main', address: 'No. 12, Main Road, Gandhi Nagar', district: 'Thanjavur', pincode: '613001', phone: '+91 4362 123456', latitude: '10.7869994', longitude: '79.1378274', sortOrder: 1 },
    { name: 'Kumbakonam Branch', slug: 'kumbakonam', address: '45, Big Bazaar Street', district: 'Thanjavur', pincode: '612001', phone: '+91 435 2401234', latitude: '10.9601', longitude: '79.3845', sortOrder: 2 },
    { name: 'Tiruchirappalli Branch', slug: 'tiruchirappalli', address: '88, Salai Road, Thillai Nagar', district: 'Tiruchirappalli', pincode: '620018', phone: '+91 431 2765432', latitude: '10.8155', longitude: '78.6965', sortOrder: 3 },
    { name: 'Madurai Branch', slug: 'madurai', address: '21, West Masi Street', district: 'Madurai', pincode: '625001', phone: '+91 452 2345678', latitude: '9.9252', longitude: '78.1198', sortOrder: 4 },
    { name: 'Pudukkottai Branch', slug: 'pudukkottai', address: '7, East Main Street', district: 'Pudukkottai', pincode: '622001', phone: '+91 4322 221234', latitude: '10.3833', longitude: '78.8001', sortOrder: 5 },
    { name: 'Chennai – T. Nagar Branch', slug: 'chennai-t-nagar', address: '102, Usman Road, T. Nagar', district: 'Chennai', pincode: '600017', phone: '+91 44 24345678', latitude: '13.0418', longitude: '80.2341', sortOrder: 6, isPublished: false },
  ];
  return db.insert(branches).values(list.map((b) => ({
    isPublished: true, ...b, state: 'Tamil Nadu', workingHours: 'Mon – Sat: 9:30 AM – 6:30 PM · Sun: Closed',
    mapUrl: `https://www.google.com/maps/search/?api=1&query=${b.latitude},${b.longitude}`,
  }))).returning();
}

async function seedContent() {
  for (const k of CONTENT_KEYS) {
    await db.insert(siteSettings).values({ key: k, value: defaultContent[k] as Record<string, unknown> }).onConflictDoNothing({ target: siteSettings.key });
  }
  const [{ c }] = await db.select({ c: count() }).from(banners);
  if (Number(c) === 0) {
    await db.insert(banners).values([
      { title: 'Festive Two-Wheeler Offer', subtitle: 'Low down payment and reduced processing charges on new two-wheelers this season.', ctaLabel: 'Check EMI', ctaLink: '/auto-finance#calculator', placement: 'HOME_PROMO', sortOrder: 1 },
      { title: 'Gold Loan in 30 Minutes', subtitle: 'Walk in with your jewellery, walk out with cash – at today\'s published rate.', ctaLabel: 'Check eligibility', ctaLink: '/gold-loan#calculator', placement: 'HOME_PROMO', sortOrder: 2 },
    ]);
  }
}

async function seedSampleEnquiries(adminIds: Record<string, string>, branchRows: { id: string; isPublished: boolean }[]) {
  const [{ c }] = await db.select({ c: count() }).from(enquiries);
  if (Number(c) > 0) return;
  const pub = branchRows.filter((b) => b.isPublished);
  const samples = [
    { type: 'AUTO' as const, inputs: { category: 'TWO_WHEELER' as const, vehiclePrice: 120000, downPayment: 20000, tenureMonths: 24 }, name: 'Karthik Raja', mobile: '9876500001' },
    { type: 'AUTO' as const, inputs: { category: 'FOUR_WHEELER' as const, vehiclePrice: 850000, downPayment: 200000, tenureMonths: 60 }, name: 'Priya Lakshmi', mobile: '9876500002' },
    { type: 'GOLD' as const, inputs: { metal: 'GOLD_22K' as const, grossWeight: 24, stoneWeight: 0.5, purityCode: '22K', items: 3 }, name: 'Murugan S', mobile: '9876500003' },
    { type: 'AUTO' as const, inputs: { category: 'HEAVY_VEHICLE' as const, vehiclePrice: 3200000, downPayment: 700000, tenureMonths: 48 }, name: 'Senthil Transports', mobile: '9876500004' },
    { type: 'GOLD' as const, inputs: { metal: 'SILVER' as const, grossWeight: 500, stoneWeight: 0, purityCode: '925', items: 2 }, name: 'Meena Kumari', mobile: '9876500005' },
    { type: 'GOLD' as const, inputs: { metal: 'GOLD_22K' as const, grossWeight: 40, stoneWeight: 0, purityCode: '22K', items: 2 }, name: 'Karthik Raja', mobile: '9876500001' },
  ];
  const ids: string[] = [];
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    const { enquiry, system } = await createEnquiry(({
      ...(s as object), email: undefined, branchId: pub[i % pub.length]?.id ?? null, message: 'Sample enquiry created by seed', consent: true, customerCalculation: null,
    }) as never, { ip: '127.0.0.1' });
    // simulate the browser having shown the same numbers
    await db.update(enquiries).set({ customerCalculation: system as never, calculationDifference: '0.00' }).where(eq(enquiries.id, enquiry.id));
    ids.push(enquiry.id);
  }
  const admin = adminIds.ADMIN;
  const setStatus = async (id: string, status: 'UNDER_REVIEW' | 'APPROVED' | 'CONTACT_CUSTOMER', amount?: string, response?: string) => {
    await db.update(enquiries).set({
      status, reviewedById: admin, reviewedAt: new Date(), adminResponse: response ?? null,
      ...(amount ? { adminVerifiedAmount: amount } : {}),
      ...(status === 'APPROVED' ? { approvedById: admin, approvedAt: new Date() } : {}),
    }).where(eq(enquiries.id, id));
    await db.insert(enquiryEvents).values({ enquiryId: id, actorType: 'ADMIN', actorId: admin, actorName: 'Branch Manager', action: status === 'APPROVED' ? 'APPROVE' : status, fromStatus: 'SUBMITTED', toStatus: status });
  };
  await setStatus(ids[0], 'APPROVED', '100000.00', 'Your enquiry is approved. Please visit the branch with your KYC documents.');
  await setStatus(ids[2], 'UNDER_REVIEW');
  await setStatus(ids[3], 'CONTACT_CUSTOMER', undefined, 'Our executive will call you to discuss the vehicle details.');
}

async function main() {
  console.log(`Seeding database (${env.NODE_ENV}) …`);
  const adminIds = await seedAdmins();
  await seedAuto();
  await seedGold();
  await seedRates(adminIds.SUPER_ADMIN);
  const branchRows = await seedBranches();
  await seedContent();
  if (process.env.SEED_SAMPLE_DATA !== 'false') await seedSampleEnquiries(adminIds, branchRows);
  else console.log('  (SEED_SAMPLE_DATA=false – sample customers/enquiries skipped)');
  console.log('✅ Seed complete');
  await pool.end();
}

main().catch(async (e) => { console.error(e); await pool.end(); process.exit(1); });
