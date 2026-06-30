#!/bin/bash
#
# backup-db.sh — Backup do banco MySQL + uploads
# Uso: ./scripts/backup-db.sh [--db-only|--uploads-only]
#
# Configuração via environment:
#   DB_HOST     (default: localhost)
#   DB_PORT     (default: 3306)
#   DB_USER     (default: os_user)
#   DB_PASSWORD (default: os_password)
#   DB_NAME     (default: os_ti_prefeitura)
#   BACKUP_DIR  (default: ./backups)
#   RETENTION   (default: 15 dias)
#

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

# ─── Config ────────────────────────────────────────────────────
DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-3306}"
DB_USER="${DB_USER:-os_user}"
DB_PASSWORD="${DB_PASSWORD:-os_password}"
DB_NAME="${DB_NAME:-os_ti_prefeitura}"
BACKUP_DIR="${BACKUP_DIR:-$PROJECT_DIR/backups}"
RETENTION="${RETENTION:-15}"
UPLOADS_DIR="${UPLOADS_DIR:-$PROJECT_DIR/uploads}"
MODE="${1:-all}"

DATE=$(date +%Y%m%d_%H%M%S)
mkdir -p "$BACKUP_DIR"

log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*"; }

# ─── Backup MySQL ──────────────────────────────────────────────
backup_db() {
  local file="$BACKUP_DIR/backup_${DATE}.sql"
  log "Iniciando backup do banco: $DB_NAME@$DB_HOST:$DB_PORT"
  if mysqldump \
    --host="$DB_HOST" \
    --port="$DB_PORT" \
    --user="$DB_USER" \
    --password="$DB_PASSWORD" \
    --single-transaction \
    --routines \
    --triggers \
    --events \
    --databases "$DB_NAME" > "$file" 2>/dev/null; then
    gzip "$file"
    log "Backup do banco concluído: ${file}.gz ($(du -h "${file}.gz" | cut -f1))"
  else
    log "ERRO: Falha no backup do banco!"
    return 1
  fi
}

# ─── Backup Uploads ────────────────────────────────────────────
backup_uploads() {
  if [ ! -d "$UPLOADS_DIR" ]; then
    log "Diretório de uploads não encontrado: $UPLOADS_DIR"
    return 0
  fi
  local file="$BACKUP_DIR/uploads_${DATE}.tar.gz"
  log "Compactando uploads de: $UPLOADS_DIR"
  if tar -czf "$file" -C "$(dirname "$UPLOADS_DIR")" "$(basename "$UPLOADS_DIR")" 2>/dev/null; then
    log "Backup de uploads concluído: $file ($(du -h "$file" | cut -f1))"
  else
    log "ERRO: Falha no backup de uploads!"
    return 1
  fi
}

# ─── Limpeza ───────────────────────────────────────────────────
cleanup_old() {
  log "Removendo backups com mais de $RETENTION dias..."
  find "$BACKUP_DIR" -name "backup_*.sql.gz" -mtime "+$RETENTION" -delete 2>/dev/null || true
  find "$BACKUP_DIR" -name "uploads_*.tar.gz" -mtime "+$RETENTION" -delete 2>/dev/null || true
  log "Limpeza concluída"
}

# ─── Execução ──────────────────────────────────────────────────
log "=== Iniciando rotina de backup ==="

case "$MODE" in
  --db-only)
    backup_db
    ;;
  --uploads-only)
    backup_uploads
    ;;
  *)
    backup_db
    backup_uploads
    ;;
esac

cleanup_old

log "=== Backup concluído ==="
