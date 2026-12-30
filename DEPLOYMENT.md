# SIDZIL — Production Deployment & Preflight Runbook

## 1. Prerequisites & Environment Configuration

Before promoting SIDZIL to production, ensure the following environment variables are set with cryptographically secure, genuine production values:

```env
# Database (PostgreSQL via Neon / Supabase)
DATABASE_URL="postgresql://user:password@host:5432/sidzil?sslmode=require"

# JWT Authentication (32+ character random secret)
AUTH_SECRET="<generate with: openssl rand -base64 32>"
NEXTAUTH_URL="https://sidzil.com"
NEXT_PUBLIC_SITE_URL="https://sidzil.com"

# Razorpay Production Keys
RAZORPAY_KEY_ID="rzp_live_xxxxxxxxxxxxxxxx"
RAZORPAY_KEY_SECRET="xxxxxxxxxxxxxxxxxxxxxxxx"
RAZORPAY_WEBHOOK_SECRET="xxxxxxxxxxxxxxxxxxxxxxxx"
NEXT_PUBLIC_RAZORPAY_KEY_ID="rzp_live_xxxxxxxxxxxxxxxx"

# Transactional Email (Resend)
RESEND_API_KEY="re_xxxxxxxxxxxxxxxxxxxxxxxx"
EMAIL_FROM="SIDZIL Orders <orders@sidzil.com>"

# Redis / Upstash Rate Limiting
UPSTASH_REDIS_REST_URL="https://xxxx.upstash.io"
UPSTASH_REDIS_REST_TOKEN="xxxxxxxx"

# Object Storage (Cloudinary)
CLOUDINARY_CLOUD_NAME="sidzil"
CLOUDINARY_API_KEY="xxxxxxxx"
CLOUDINARY_API_SECRET="xxxxxxxx"
```

---

## 2. Pre-Deployment Verification Checklist

1. **Database Migration Safety**:
   ```bash
   # Verify migration status without destructive pushes
   npx prisma migrate status
   npx prisma migrate deploy
   ```

2. **Run Automated Test Suite**:
   ```bash
   npm test
   ```

3. **Validate Production Build**:
   ```bash
   npm run build
   ```

4. **Verify Health Endpoints**:
   - `GET /api/health` -> HTTP 200 `{"status":"ok"}`
   - `GET /api/health/ready` -> HTTP 200 `{"status":"ready","checks":{"database":"connected"}}`

---

## 3. Post-Deployment Monitoring & Health Probes

- Connect uptime monitors (Datadog, BetterStack, UptimeRobot) to `/api/health` and `/api/health/ready`.
- Configure Razorpay Webhook URL to: `https://sidzil.com/api/payments/razorpay/webhook`.
- Verify webhook events: `payment.captured`, `order.paid`, `payment.failed`.
