# Sri Velavan Finance – Web Platform

Customer website + admin management panel + REST API for **Sri Velavan Finance** (vehicle finance and gold / silver loans).

| App | Tech | Dev URL |
|---|---|---|
| `customer-web/` – public website & customer dashboard | React 18, Vite, TypeScript, Tailwind CSS, Framer Motion, React Three Fiber, Leaflet | http://localhost:5173 |
| `admin-panel/` – business owner's admin panel | React 18, Vite, TypeScript, Tailwind CSS | http://localhost:5174/admin/ |
| `backend/` – REST API | Node.js 22, Express, TypeScript, Drizzle ORM, PostgreSQL 16, Zod | http://localhost:4000/api |

Screenshots of every screen are in [`docs/screenshots/`](docs/screenshots).

---

## Quick start (local development)

Requirements: **Node.js 20+** and **Docker** (or a local PostgreSQL 14+).

```bash
# 1. Database – PostgreSQL 16 in Docker on localhost:5433 (creates sri_velavan + sri_velavan_test)
npm run db:up                      # = docker compose -f docker-compose.dev.yml up -d
#    (without Docker: createuser svf --pwprompt; createdb sri_velavan -O svf; and use port 5432 in DATABASE_URL)

# 2. Install everything
npm run install:all

# 3. Configure the API
cp backend/.env.example backend/.env      # edit DATABASE_URL + secrets if needed

# 4. Create tables and sample data
npm run db:migrate
npm run db:seed

# 5. Run (three terminals)
npm run dev:api      # http://localhost:4000
npm run dev:web      # http://localhost:5173
npm run dev:admin    # http://localhost:5174/admin/
```

### Sample logins (created by the seed – change them immediately)

| Role | Username / mobile | Password | Can do |
|---|---|---|---|
| Super Admin | `admin` / 9000000001 | `Admin@12345` | Everything, incl. admin users |
| Admin | `manager` / 9000000002 | `Manager@12345` | Approve/reject, rates, settings, branches, content |
| Staff | `staff` / 9000000003 | `Staff@12345` | View & review enquiries, add notes (cannot approve) |

**Customer login:** any Indian mobile number. With `SMS_PROVIDER=console` (development) the OTP is printed in the API log and shown on the login screen. Set an SMS provider for production (see `docs/DEPLOYMENT.md`).

---

## Project structure

```
sri-velavan-finance/
├── backend/                     REST API
│   ├── drizzle/                 SQL migrations (generated, committed)
│   ├── src/
│   │   ├── app.ts               Express app (security middleware, routes)
│   │   ├── index.ts             Server entry
│   │   ├── config/              env validation, RBAC permissions, website content schema
│   │   ├── db/                  schema.ts (all tables), migrate.ts, seed.ts
│   │   ├── lib/                 errors, money rounding, validators, logger
│   │   ├── middleware/          auth (admin/customer), CSRF, rate limit, uploads, errors
│   │   ├── services/            calculation engine, OTP, SMS, enquiries, audit log
│   │   └── routes/
│   │       ├── public/          site content, rates, branches, calculators, enquiry submit
│   │       ├── customer/        OTP login, profile, my enquiries
│   │       └── admin/           auth, dashboard, enquiries, settings & rates, branches,
│   │                            customers, content & banners, users, audit log
│   └── tests/                   calculation unit tests + full API integration tests
├── customer-web/                Public website
│   └── src/
│       ├── pages/               Home, AutoFinance, GoldLoan, Calculator, Branches, About,
│       │                        Contact, Login, Dashboard, EnquirySuccess, Policy
│       ├── components/          layout, calculators, 3D hero scene, illustrations, map, UI
│       ├── context/             site content + customer session
│       └── lib/                 API client (CSRF), formatting, types
├── admin-panel/                 Admin application
│   └── src/pages/               Dashboard, Enquiries, EnquiryDetail, Rates, AutoSettings,
│                                GoldSettings, Branches, Customers, Content, Users, Audit, Account
├── deploy/                      Nginx config + Dockerfile for both front-ends
├── docker-compose.yml           PostgreSQL + API + Nginx
├── scripts/backup-db.sh         Daily database backup
└── docs/                        DEPLOYMENT.md, API.md, PROJECT-EXPLANATION.md, screenshots
```

## Tests

```bash
# sri_velavan_test is created automatically by the Docker dev database
cd backend
DATABASE_URL=postgresql://svf:svf_dev_pass@localhost:5433/sri_velavan_test npm run db:migrate
DATABASE_URL=postgresql://svf:svf_dev_pass@localhost:5433/sri_velavan_test npm run db:seed
TEST_DATABASE_URL=postgresql://svf:svf_dev_pass@localhost:5433/sri_velavan_test npm test
```

44 tests (`tests/regressions.test.ts` holds the bug-fix regressions) cover: flat & reducing EMI maths, gold valuation (stone weight, purity, LTV, deductions, caps, rounding), admin limit validation, CSRF, tampered browser calculations, OTP (wrong/expired/reuse/cooldown), customer data isolation, admin RBAC (staff cannot approve or change rates), approval audit trail, separate loan-processing status, rate history & frozen snapshots, disabled categories.

## Brand

Colours: Red `#D71920`, Yellow `#FFD000`, Gold `#E5AE19`, White `#FFFFFF`, Text `#252525` (+ deep maroon `#4A070B` for depth).
Fonts: Bricolage Grotesque (headings) + Manrope (body), self-hosted via `@fontsource`.
Logo: the official SVF logo is `customer-web/public/logo.jpg` and `admin-panel/public/logo.jpg` (also used as the browser-tab icon). Replace both files to change it.
