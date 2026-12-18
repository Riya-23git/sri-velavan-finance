# Deployment guide

Two supported ways to deploy. Both serve everything from **one domain**:

```
https://www.srivelavanfinance.in/          → customer website
https://www.srivelavanfinance.in/admin/    → admin panel
https://www.srivelavanfinance.in/api/      → API
https://www.srivelavanfinance.in/uploads/  → uploaded images
```

One domain keeps cookies first-party and avoids CORS problems.

---

## Option A – Docker Compose (simplest)

Requirements: a Linux server with Docker + Docker Compose.

```bash
git clone <repo> /opt/sri-velavan-finance && cd /opt/sri-velavan-finance
cp backend/.env.example .env
nano .env        # set the values in "Production environment" below
docker compose up -d --build
docker compose exec api node dist/db/seed.js     # FIRST TIME ONLY: sample settings + admin users
```

Put HTTPS in front (Caddy, Cloudflare, or Nginx + Certbot on the host proxying to port 80).
Migrations run automatically every time the API container starts.

## Option B – Ubuntu VPS with Nginx + PM2

```bash
# Packages
sudo apt update && sudo apt install -y nginx postgresql
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash - && sudo apt install -y nodejs
sudo npm i -g pm2

# Database
sudo -u postgres psql -c "CREATE USER svf WITH PASSWORD 'STRONG_PASSWORD';"
sudo -u postgres psql -c "CREATE DATABASE sri_velavan OWNER svf;"

# Code
sudo mkdir -p /opt/sri-velavan-finance && sudo chown $USER /opt/sri-velavan-finance
git clone <repo> /opt/sri-velavan-finance && cd /opt/sri-velavan-finance
npm run install:all
cp backend/.env.example backend/.env && nano backend/.env

# Build + database
npm run build
cd backend && npm run db:migrate:prod && node dist/db/seed.js && cd ..

# Start API (keeps running, restarts on reboot)
cd backend && pm2 start dist/index.js --name svf-api && pm2 save && pm2 startup && cd ..

# Front-ends
sudo mkdir -p /var/www/svf && sudo cp -r customer-web/dist /var/www/svf/site && sudo cp -r admin-panel/dist /var/www/svf/admin
```

Nginx site (`/etc/nginx/sites-available/svf`) – adapt `deploy/nginx/default.conf`:
- change `proxy_pass http://api:4000;` → `proxy_pass http://127.0.0.1:4000;`
- change `/usr/share/nginx/html/site` → `/var/www/svf/site` and `/usr/share/nginx/html/admin/` → `/var/www/svf/admin/`

Then: `sudo ln -s /etc/nginx/sites-available/svf /etc/nginx/sites-enabled/ && sudo nginx -t && sudo systemctl reload nginx`
HTTPS: `sudo apt install certbot python3-certbot-nginx && sudo certbot --nginx -d srivelavanfinance.in -d www.srivelavanfinance.in`

**Updating:** `git pull && npm run install:all && npm run build && (cd backend && npm run db:migrate:prod) && pm2 restart svf-api` then copy the two `dist` folders again.

---

## Production environment (`backend/.env`)

| Variable | Production value |
|---|---|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | `postgresql://svf:STRONG_PASSWORD@localhost:5432/sri_velavan` |
| `ADMIN_JWT_SECRET`, `CUSTOMER_JWT_SECRET`, `OTP_HASH_SECRET` | three **different** random values: `openssl rand -hex 48` |
| `COOKIE_SECURE` | `true` (HTTPS only) |
| `TRUST_PROXY` | `true` (behind Nginx) |
| `CORS_ORIGINS` | `https://www.srivelavanfinance.in,https://srivelavanfinance.in` |
| `SMS_PROVIDER` | `msg91` or `fast2sms` (never `console` in production) |
| `OTP_DEV_ECHO` | `false` (ignored in production anyway) |
| `SEED_SUPERADMIN_PASSWORD` | a strong password before running the seed |
| `SEED_SAMPLE_DATA` | `false` – skips sample customers & enquiries |

The API refuses to start if a secret is missing or shorter than 32 characters.

## SMS / OTP provider (India – DLT)

Indian SMS requires a DLT-registered sender ID and template.

**MSG91** – create a Flow template with variable `##OTP##`, e.g. *"Your Sri Velavan Finance login OTP is ##OTP##. Valid for 5 minutes. Do not share it."* Set `SMS_PROVIDER=msg91`, `MSG91_AUTH_KEY`, `MSG91_TEMPLATE_ID`.

**Fast2SMS** – DLT route. Set `SMS_PROVIDER=fast2sms`, `FAST2SMS_API_KEY`, `FAST2SMS_SENDER_ID`, `FAST2SMS_TEMPLATE_ID` (message id).

Other providers: add an object implementing `sendOtp()` in `backend/src/services/sms.ts`.

OTP rules (configurable in `.env`): 6 digits, 5-minute expiry, 5 wrong attempts then locked, 60-second resend cooldown, max 5 OTPs per number per hour, plus per-IP rate limiting. OTPs are stored only as HMAC hashes.

## Maps

The branch map uses OpenStreetMap tiles (free, no key). "Get Directions" opens Google Maps with the branch's latitude/longitude. In the admin panel, paste a Google Maps link and click **Read coordinates**, or type latitude/longitude.

## Backups

```bash
sudo cp scripts/backup-db.sh /usr/local/bin/svf-backup && sudo chmod +x /usr/local/bin/svf-backup
sudo crontab -e
# 30 2 * * * DATABASE_URL=postgresql://svf:PASS@localhost:5432/sri_velavan /usr/local/bin/svf-backup >> /var/log/svf-backup.log 2>&1
```
Keeps 30 days of compressed dumps in `/var/backups/sri-velavan`. Also back up `backend/uploads/` (branch photos, banners). Copy backups off the server (S3, Google Drive, another VPS).
Restore: `gunzip -c file.sql.gz | psql "$DATABASE_URL"`.

## Go-live checklist

- [ ] Changed all three seeded admin passwords (or deleted the sample users) – Admin Users page
- [ ] Removed/updated sample branches, sample enquiries and sample customers (or start from a fresh DB and seed only settings)
- [ ] Reviewed every interest rate, LTV %, purity option, fee and limit – **all seeded values are samples**
- [ ] Published today's real gold & silver rates
- [ ] Updated contact details, WhatsApp number, About Us, policies (Website Content)
- [ ] Real SMS provider configured and tested
- [ ] HTTPS working; `COOKIE_SECURE=true`
- [ ] Backups scheduled and a restore tested
- [ ] Official logo added (see README → Brand)
