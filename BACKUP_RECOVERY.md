# SIDZIL BACKUP & DISASTER RECOVERY PROCEDURES

**System:** SIDZIL Luxury Streetwear E-Commerce Platform  
**Target Environments:** Local SQLite Dev & Managed Cloud PostgreSQL (Production)  
**Classification:** Mission Critical

---

## 1. Overview & RPO / RTO Objectives

- **Recovery Point Objective (RPO):** < 15 minutes (Max allowable transactional data loss)
- **Recovery Time Objective (RTO):** < 30 minutes (Max acceptable system downtime)

All transactional tables (`Order`, `OrderItem`, `Payment`, `User`, `CouponUsage`, `InventoryTransaction`, `AuditLog`, `WebhookEvent`) must be backed up with Point-in-Time Recovery (PITR) in production.

---

## 2. Production Database: PostgreSQL Automated Backups

When deployed to production (AWS RDS / Neon / Supabase / Railway PostgreSQL):

### Automated Daily Snapshots & Point-in-Time Recovery
1. Enable continuous WAL (Write-Ahead Logging) archiving with 30-day retention.
2. Automated daily full physical snapshots taken at 02:00 UTC.

### Automated Logical Backup Script (`pg_dump`)
Run via cron or a secure backup worker container:

```bash
#!/usr/bin/env bash
set -euo pipefail

TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_DIR="/var/backups/sidzil"
BACKUP_FILE="${BACKUP_DIR}/sidzil_backup_${TIMESTAMP}.sql.gz"
ENC_BACKUP_FILE="${BACKUP_FILE}.enc"

mkdir -p "${BACKUP_DIR}"

# 1. Export PostgreSQL schema and data
echo "Starting PostgreSQL backup..."
pg_dump "${DATABASE_URL}" --format=custom --no-owner --no-privileges | gzip > "${BACKUP_FILE}"

# 2. Encrypt backup at rest using AES-256-CBC
openssl enc -aes-256-cbc -salt -pbkdf2 -iter 100000 \
  -in "${BACKUP_FILE}" \
  -out "${ENC_BACKUP_FILE}" \
  -pass "pass:${BACKUP_ENCRYPTION_KEY}"

rm -f "${BACKUP_FILE}"

# 3. Offload to immutable S3 bucket with Object Lock (WORM)
aws s3 cp "${ENC_BACKUP_FILE}" "s3://${BACKUP_S3_BUCKET}/db-backups/${ENC_BACKUP_FILE##*/}" \
  --storage-class GLACIER_IR

echo "Backup completed successfully: ${ENC_BACKUP_FILE}"
```

### PostgreSQL Restoration Procedure
To restore from an encrypted archive:

```bash
# 1. Decrypt archive
openssl enc -d -aes-256-cbc -pbkdf2 -iter 100000 \
  -in sidzil_backup_YYYYMMDD_HHMMSS.sql.gz.enc \
  -out sidzil_backup.sql.gz \
  -pass "pass:${BACKUP_ENCRYPTION_KEY}"

# 2. Decompress
gunzip sidzil_backup.sql.gz

# 3. Restore to target database
pg_restore --clean --if-exists --no-owner --no-privileges \
  -d "${TARGET_DATABASE_URL}" sidzil_backup.sql
```

---

## 3. Local / SQLite Development Backup Procedure

For SQLite development databases (`prisma/dev.db`):

### Safe Backup using SQLite Vacuum / Online Backup
Never copy `dev.db` while write transactions are active. Use SQLite's online backup command:

```bash
# Windows PowerShell
sqlite3 prisma/dev.db ".backup 'prisma/backups/dev_backup_$(Get-Date -Format yyyyMMdd_HHmmss).db'"

# Bash
sqlite3 prisma/dev.db ".backup 'prisma/backups/dev_backup_$(date +%Y%m%d_%H%M%S).db'"
```

### SQLite Restore
```bash
# Stop the application server
# Replace the database file with the verified backup
Copy-Item "prisma/backups/dev_backup_xyz.db" "prisma/dev.db" -Force
npx prisma generate
```

---

## 4. Media & Uploaded Assets Backup

All product photography and store assets stored in `public/uploads/`:
- Sync automatically to S3 / Cloudflare R2 bucket with versioning enabled:
  ```bash
  aws s3 sync public/uploads/ s3://${ASSETS_BUCKET}/uploads/ --delete
  ```

---

## 5. Routine Disaster Recovery Drill Schedule

1. **Monthly Restore Test:** Automated restoration of the latest backup to a staging database environment.
2. **Checksum Verification:** SHA-256 digests validated before and after restoration.
3. **Integrity Validation:** Run test query verifying latest `Order`, `Payment`, and `InventoryTransaction` rows.
