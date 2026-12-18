# API reference

Base path `/api`. JSON in/out. Errors: `{ "error": { "code", "message", "fields"?: [{ field, message }] } }`.

**Security:** every non-GET request must send header `X-CSRF-Token` (get it from `GET /api/csrf-token`). Sessions are httpOnly cookies – `svf_customer_session` (path `/api`) and `svf_admin_session` (path `/api/admin`) – signed with different secrets.

## Public
| Method | Path | Notes |
|---|---|---|
| GET | `/health` | DB health |
| GET | `/csrf-token` | Sets CSRF cookie, returns token |
| GET | `/public/site` | Website content, banners, service availability, current rates |
| GET | `/public/auto-finance` | Enabled auto categories with limits & fees (interest rates are not exposed) |
| GET | `/public/gold-loan` | Enabled gold/silver loan types + current published rates |
| GET | `/public/rates/current` | Latest published gold 22K & silver rate |
| GET | `/public/branches` · `/public/branches/:slug` | Published, active branches only |
| GET / POST / DELETE | `/public/calculator-login` | POST `{ name, mobile, inputs? }` → saves the visitor + loan details, returns the EMI and opens the EMI calculator (no OTP; not a customer account, but listed under admin Customers) |
| POST | `/public/calculate/auto` | `{ category, vehicleCondition?, vehiclePrice, downPayment, tenureMonths, save? }` – needs the calculator login (401 otherwise); `save: true` updates the saved figures |
| POST | `/public/calculate/gold` | `{ metal, grossWeight, stoneWeight?, purityCode, items? }` |
| POST | `/public/enquiries` | `{ type: AUTO\|GOLD\|GENERAL, inputs, customerCalculation?, name, mobile, email?, branchId, message?, requestedAmount? (gold), consent: true }` → `{ referenceNo, calculation }`. Backend recalculates; browser numbers stored only for comparison. |

## Customer (mobile + OTP)
| Method | Path | Notes |
|---|---|---|
| POST | `/customer/auth/request-otp` | `{ mobile }` |
| POST | `/customer/auth/verify-otp` | `{ mobile, otp, name? }` → sets session |
| POST | `/customer/auth/logout` | |
| GET / PATCH | `/customer/me` | Profile, preferred branch |
| GET | `/customer/enquiries` · `/customer/enquiries/:referenceNo` | Own enquiries only |

## Admin (session + role permission)
| Method | Path | Permission |
|---|---|---|
| POST | `/admin/auth/login` · `/logout` · GET `/me` · POST `/change-password` | – |
| GET | `/admin/dashboard` | dashboard.view |
| GET | `/admin/enquiries` (filters: status, type, category, branchId, q, from, to, sort, page) · `/export.csv`. Status SUBMITTED (New) also finds UNDER_REVIEW, CONTACT_CUSTOMER (Called) also finds MORE_INFO_REQUESTED | enquiry.view |
| GET | `/admin/enquiries/:id` – includes customer vs system vs snapshot vs current-rate recalculation | enquiry.view |
| POST | `/admin/enquiries/:id/review` `{ action, adminVerifiedAmount?, adminResponse?, note? }` – START_REVIEW, REQUEST_INFO, CONTACT_CUSTOMER (enquiry.review); APPROVE, REJECT, COMPLETE, REOPEN (enquiry.approve) | see action |
| PATCH | `/admin/enquiries/:id/verified-amount` | enquiry.review |
| POST | `/admin/enquiries/:id/notes` | enquiry.note |
| PATCH | `/admin/enquiries/:id/processing` – loan processing status, only after approval | enquiry.processing |
| GET / PUT | `/admin/settings/auto` · `/admin/settings/auto/:category` | settings.manage |
| GET / PUT | `/admin/settings/gold` · `/admin/settings/gold/:metal` | settings.manage |
| POST | `/admin/settings/image` (multipart `image`) | settings.manage |
| GET / POST | `/admin/settings/rates` – history & new rate `{ metal, ratePerGram, effectiveDate, effectiveTime (IST), status, notes }` | rates.manage |
| PATCH | `/admin/settings/rates/:id/status` – publish / unpublish | rates.manage |
| GET / POST / PUT / DELETE | `/admin/branches[/:id]`, PATCH `/:id/status`, POST `/:id/photos`, DELETE `/:id/photos/:photoId` | branch.view / branch.manage |
| GET | `/admin/customers` (filters: q, kind = ENQUIRY / EMI / SIGNIN, followUp, page) · `/admin/customers/:id` with the EMI calculations and enquiries of that mobile | customer.view |
| PATCH | `/admin/customers/:id/follow-up` `{ followUp: TO_CALL / INTERESTED / NOT_INTERESTED }` · `/:id/status` | enquiry.note / customer.manage |
| GET / PUT | `/admin/content` · `/admin/content/:key`; banners CRUD `/admin/content/banners`; uploads | content.manage |
| GET / POST / PUT | `/admin/users[/:id]` | users.manage (Super Admin) |
| GET | `/admin/audit-logs` | audit.view |

Roles → permissions are defined in `backend/src/config/permissions.ts`.
