#!/usr/bin/env bash
# Daily PostgreSQL backup with 30-day retention.
# Cron (2:30 AM daily):  30 2 * * * /opt/sri-velavan-finance/scripts/backup-db.sh >> /var/log/svf-backup.log 2>&1
set -euo pipefail
BACKUP_DIR="${BACKUP_DIR:-/var/backups/sri-velavan}"
DATABASE_URL="${DATABASE_URL:?DATABASE_URL is required}"
KEEP_DAYS="${KEEP_DAYS:-30}"
mkdir -p "$BACKUP_DIR"
FILE="$BACKUP_DIR/sri_velavan_$(date +%Y%m%d_%H%M%S).sql.gz"
pg_dump --no-owner --no-privileges "$DATABASE_URL" | gzip -9 > "$FILE"
find "$BACKUP_DIR" -name 'sri_velavan_*.sql.gz' -mtime "+$KEEP_DAYS" -delete
echo "$(date -Is) backup written: $FILE ($(du -h "$FILE" | cut -f1))"
# Also back up uploaded images:
# tar -czf "$BACKUP_DIR/uploads_$(date +%Y%m%d).tar.gz" -C /opt/sri-velavan-finance/backend uploads
