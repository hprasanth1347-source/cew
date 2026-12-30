# SIDZIL — Disaster Recovery & Incident Response Plan

## 1. Incident Response Protocol

In the event of a security anomaly, data breach, compromised secret, or critical outage, execute the following containment phases:

```
DETECT ──> CONTAIN ──> ROTATE SECRETS ──> INVESTIGATE ──> RECOVER ──> POST-MORTEM
```

---

## 2. Emergency Procedures

### Scenario A: Compromised `AUTH_SECRET` (JWT Signing Key)
1. Rotate `AUTH_SECRET` in environment variables immediately.
2. Invalidate all active user sessions by incrementing database `tokenVersion`:
   ```sql
   UPDATE "User" SET "tokenVersion" = "tokenVersion" + 1;
   ```
3. Restart application servers to load the new signing secret.

### Scenario B: Payment Gateway Secret Exposure
1. Regenerate `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` in the Razorpay Dashboard.
2. Update production environment variables and deploy.
3. Review `WebhookEvent` and `Payment` tables for any unauthorized signatures during the compromise window.

### Scenario C: Database Restoration
1. Locate latest automated backup (stored in isolated S3 / Cloud backup vault).
2. Restore to a staging replica first to verify integrity:
   ```bash
   pg_restore -h <replica-host> -U <user> -d sidzil_staging <backup-file>.dump
   ```
3. Verify table counts (`User`, `Product`, `Order`, `Payment`).
4. Execute failover by updating `DATABASE_URL` in connection poolers.

---

## 3. RPO / RTO Objectives

- **Recovery Point Objective (RPO)**: < 1 hour (Continuous WAL archiving with hourly snapshots).
- **Recovery Time Objective (RTO)**: < 15 minutes (Automated connection failover).
