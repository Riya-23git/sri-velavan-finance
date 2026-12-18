# Sri Velavan Finance – Project Explanation

Indha document-la project-la enna enna pannirukom, eppadi work aagudhu, neenga eppadi use pannanum nu simple-ah explain panniruken.

## 1. Project-la enna irukku (overview)

Moonu thaniya applications irukku, ellam onna serndhu work aagum:

| Part | Enna velai | Technology |
|---|---|---|
| **Customer Website** | Public website – Home, Auto Finance, Gold Loan, Calculator, Branches, About, Contact, Customer Login, Dashboard | React + Vite + TypeScript + Tailwind + Framer Motion + Three.js (3D) |
| **Admin Panel** | Business owner use panra management panel – rates update, enquiry approve, branches, content | React + Vite + TypeScript + Tailwind |
| **Backend API** | Ella data, calculation, security, login – idhu dhaan "brain" | Node.js + Express + TypeScript + PostgreSQL + Drizzle ORM |

Ella rates, settings, content um **database-la dhaan irukku** – code-la hardcode panna onnum illa. Owner admin panel-la maathina udane website-la maarum.

## 2. Design – style, layout, color

**Brand colors:** Red `#D71920`, Bright Yellow `#FFD000`, Gold `#E5AE19`, White, Dark text `#252525`. Depth-ku deep maroon `#4A070B` add panniruken.

**Fonts:** Headings-ku *Bricolage Grotesque* (bold, modern), body-ku *Manrope* (clean, readable). Rendum project-kulle self-host pannirukom – Google Fonts-a depend panna vendam.

**Logo:** "Vel" (Murugan-in vel / spear) shape-la oru mark – "Velavan" peyar-ku match aagura maadhiri. Ungaloda official logo file irundha `customer-web/public/logo.png`-la vechu `Logo.tsx`-la `USE_IMAGE_LOGO = true` pannunga.

**Customer website layout:**
- **Hero section** – full red gradient background, "Your Financial Needs, Our Trusted Support." headline (yellow highlight), rendu CTA buttons, stats. Right side-la **live 3D scene** – red car, 22K gold coins stack, ruby ring – mella float aagum. (Old phone-la 3D support illana automatic-ah SVG illustration kaattum.)
- **Yellow rate strip** – Today's Gold Rate, Today's Silver Rate, last updated time – hero-ku keela overlap aagi nikkum.
- **Service panels** – Auto Finance (light blush, red car illustration) and Gold Loan (dark gold, jewellery illustration) – rendum contrast-ah.
- Promotional banners, Why Choose Us (dark section), How It Works (4 steps), Branches preview, Call-back enquiry form, maroon footer.
- **Calculators** – left side inputs (sliders + number box), right side red/dark result panel with big gold EMI number, donut chart, full breakdown table, year-wise schedule.
- Mobile, tablet, desktop – ellathulayum responsive. WhatsApp floating button irukku.

**Admin panel:** white background, clean left sidebar, red primary buttons, yellow highlights, simple tables, colored status badges. Business owner-ku easy-ah irukka maadhiri simple-ah vechirukken.

Screenshots ellam `docs/screenshots/` folder-la irukku.

## 3. Customer website – features

1. **Home** – mela sonna ella sections; content ellam admin-la edit pannalam.
2. **Auto Finance** – Two Wheeler / Four Wheeler / Heavy Vehicle – ovvonnukkum illustration (admin photo upload pannalam), processing fee, tenure, loan range, features, "Calculate EMI" button.
3. **Auto Loan Calculator** – Vehicle category, price, down payment, loan amount (edit panna down payment auto adjust aagum), tenure month buttons. Moonu category-kum **New / Old vehicle** option – ovvonnukkum thani interest rate (admin set panradhu). Interest rate / amount customer-ku **kaattaadhu** (API-layum anuppaadhu). Processing fee lock. Output: Vehicle price, Down payment, Finance amount, Monthly EMI, Total repayment, Processing charges, Other fees + complete breakdown + year-wise table. Flat / Reducing balance rendum support.
4. **Gold Loan** – 22K Gold & Silver; today's rate + last updated time; calculator: weight, stone weight, purity, items → assessed weight, metal value, LTV %, deductions, eligible loan, amount in hand. **Full market value loan amount illa** – LTV % apply aagum.
5. **Disclaimer** ovvoru calculator keezhayum: "Estimated loan calculation only…"
6. **Submit Loan Enquiry** → name, mobile, branch, email, message, consent → **reference number** generate aagum (e.g. `SVF-GL-261214-NHK92`), confirmation page kaattum.
7. **Branches** – search, district filter, interactive map (pin click → focus), Get Directions (Google Maps), Contact Branch, branch photos.
8. **About, Contact, Privacy, Terms** – ellam admin-la edit pannalam.
9. **Customer Login** – mobile number → OTP → login. Password illa. Indian number validation (6–9-la start, 10 digits, +91 support).
10. **Customer Dashboard** – profile (name, preferred branch edit), verified mobile, ella enquiries (All / Auto / Gold tabs), reference no, status + progress bar, admin message, approved amount, branch, full calculation history.

## 4. Admin panel – features

- **Login** – username or mobile + password. 5 thadava thappa password potta 15 nimisham lock. Session 8 hours.
- **Dashboard** – Total Customers, Total Enquiries, Auto, Gold, Pending Reviews, Approved, Total Branches cards; current rates; Quick actions (Update Gold Rate, Update Silver Rate, Manage Auto Finance Rates, Add Branch, Review Enquiries); last 7 days chart; recent enquiries table.
- **Gold & Silver Rates** – daily rate update form (rate, effective date, time IST, publish/draft, notes). **Full history** maintain aagum; publish/unpublish pannalam. Typo safety: pazhaya rate-ai vida 50%-ku mela vithyasam irundha confirm kekkum.
- **Auto Finance Settings** – 3 categories: interest rate (New & Old vehicle thani thani), Flat/Reducing method, min/max loan, min/max tenure, max finance %, processing charge (% or fixed), other fees, enable/disable, display text, image.
- **Gold Loan Settings** – LTV %, purity options (22K/21K/20K/18K, 999/925/800 – add/remove pannalam), weight deduction %, per-item deduction, additional deductions, min/max loan & weight, rounding, processing fee, enable/disable.
- **Enquiry Review & Approval (most important)** – ovvoru enquiry-kum:
  1. Customer submitted calculation
  2. System recalculated amount (backend calculate pannadhu)
  3. Admin verified amount (neenga type panradhu)
  4. Difference
  + field-by-field comparison table, moonu breakdown columns (customer / system at submission / today's rates), frozen rate snapshot.
  Actions: Start review, Contact customer, Request more information, Approve, Reject, Mark completed, Reopen, Internal notes, timeline (yaar, eppo, enna pannanga).
  **Loan processing status** thaniya irukku (Not started → Documents pending → In process → Sanctioned → Disbursed → Closed). Approve pannadhu disbursement illa.
- **Branches** – add, edit, delete/deactivate (history irundha delete aagaadhu, deactivate aagum), photos upload (10 varai), Google Maps link paste panni "Read coordinates", lat/long, working hours, publish/unpublish.
- **Customers** – list (name, mobile, registered date, total enquiries, latest enquiry, branch), search, enquiry history, login enable/disable.
- **Website Content** – Homepage headline, announcement bar, contact (phone, WhatsApp, email, address), service cards, Why choose us, How it works, About Us, footer, policies & disclaimer, promotional banners (image upload). Code touch panna vendam.
- **Admin Users** (Super Admin mattum) – user add/edit, role, password reset, disable.
- **Audit Log** – login, approval, rate change, setting change – ellam yaar, eppo, IP oda record.

**Roles:**
| Role | Enna pannalam |
|---|---|
| Super Admin | Ellam + admin users manage |
| Admin | Approve/Reject, rates, settings, branches, content, audit log |
| Staff | Enquiries paakalam, review start, notes, contact customer – **approve panna mudiyaadhu** |

## 5. Calculation eppadi work aagudhu

**Flat interest:** Interest = P × Rate × (months ÷ 12); EMI = (P + Interest) ÷ months.
Example: ₹1,00,000, 12%, 24 months → Interest ₹24,000, EMI ₹5,166.67.

**Reducing balance:** EMI = P × r × (1+r)ⁿ ÷ ((1+r)ⁿ − 1), r = annual rate ÷ 12 ÷ 100.
Example: ₹1,00,000, 12%, 12 months → EMI ₹8,884.88.

**Gold loan:** Net weight = Gross − Stone → Weight deduction % → Assessed weight × Rate × Purity % = Metal value → × LTV % → − deductions → max cap → round down → − processing fee.
Example: 24 g, stone 0.5 g, 2% deduction, ₹11,850/g, 75% LTV → eligible ₹2,04,600.

**Important rules:**
- Calculation **backend-la mattum dhaan** nadakkudhu. Browser anuppura numbers-a namba maattom – compare panna mattum save aagum.
- Ovvoru enquiry-kum andha nerathu rate & settings-oda **snapshot** save aagum. Naalaikku rate maathinaalum pazhaya enquiry numbers maaradhu.

## 6. Security

- Admin & customer login **completely separate** – vera cookie, vera secret.
- Passwords bcrypt hash; OTP-um hash-ah dhaan store aagum.
- OTP: 5 nimisham expiry, 5 wrong attempts limit, 60 sec resend wait, hour-ku 5 OTP max.
- Rate limiting (login, OTP, enquiry, calculator).
- CSRF protection, input validation (Zod), SQL injection safe (parameterised queries), XSS safe headers (Helmet).
- Image upload – JPG/PNG/WEBP mattum, file-oda real content check pannum, 5 MB limit, SVG block.
- Customer avanga enquiry mattum dhaan paaka mudiyum; internal notes, reviewer details customer-ku kaattaadhu.
- Ella admin actions audit log-la.
- Daily database backup script (`scripts/backup-db.sh`).

## 7. Testing – enna test pannom

- **38 automated tests – ellam pass**: EMI maths (flat, reducing, 0%), gold valuation, admin limits, CSRF, tampered browser calculation, OTP (wrong / reuse / cooldown), customer data isolation, staff approve panna mudiyaadhu, approval audit log, processing status approval-ku munnadi start aagaadhu, rate change pazhaya enquiry-a affect pannaadhu, disabled category.
- **Real browser end-to-end test**: customer gold calculator → enquiry submit → reference number → OTP login → dashboard-la enquiry theriyudhu → staff review start (approve button illa) → manager approve → processing status → admin rate update udane website-la theriyudhu → customer dashboard-la "Approved" + message theriyudhu. Ellam pass, browser errors illa.

## 8. Oru mukkiyamaana note – ORM

Spec-la Prisma ORM recommend pannirundheenga. En build environment-la Prisma-voda engine binary download block aagiduchu, adhanaala test panna mudiyala. Adhanaala **Drizzle ORM** use panniruken – adhu same PostgreSQL, same TypeScript type safety, SQL migrations kodukum, native binary thevai illa, server-la deploy panna innum easy. Database design-la endha maatramum illa.

## 9. Run panradhu eppadi (short)

```bash
npm run install:all
cp backend/.env.example backend/.env
npm run db:migrate && npm run db:seed
npm run dev:api     # localhost:4000
npm run dev:web     # localhost:5173
npm run dev:admin   # localhost:5174/admin/
```
Sample admin login: `admin` / `Admin@12345` (Super Admin), `manager` / `Manager@12345` (Admin), `staff` / `Staff@12345` (Staff).
Development-la OTP login screen-laye kaattum. Production-ku MSG91 or Fast2SMS set pannanum.

Full deployment steps (Docker or Ubuntu VPS + Nginx + PM2, HTTPS, SMS, backups, go-live checklist) – `docs/DEPLOYMENT.md`.

## 10. Live-ku poradhukku munnadi neenga pannanum

1. Sample admin passwords maathunga.
2. Ella interest rate, LTV %, fees, limits check pannunga – seed values ellam **sample** dhaan.
3. Indraiku real gold & silver rate publish pannunga.
4. Contact details, WhatsApp number, branches, About Us, policies update pannunga.
5. SMS provider (DLT template) set pannunga.
6. Official logo add pannunga.
7. HTTPS + daily backup setup.

## 11. Future-ku ready

Loan repayment tracking, EMI payments, KYC documents, WhatsApp/SMS notifications, payment gateway, collections, branch-wise reports, staff permissions – ivangala add panna structure ready-ah irukku (separate loan processing status, role-permission system, pluggable SMS provider, modular routes). Ippo active-ah implement pannala, spec sonna maadhiri.
