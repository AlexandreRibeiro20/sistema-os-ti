#!/bin/bash
#
# restore-db.sh — Restaura backup do banco MySQL
# Uso: ./scripts/restore-db.sh <arquivo.sql.gz> [--no-uploads]
#
# Configuração via environment:
#   DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME
#   (mesmas defaults do backup-db.sh)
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
UPLOADS_DIR="${UPLOADS_DIR:-$PROJECT_DIR/uploads}"

log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*"; }

if [ $# -lt 1 ]; then
  echo "Uso: $0 <arquivo.sql.gz> [--no-uploads]"
  echo ""
  echo "Exemplos:"
  echo "  $0 backups/backup_20260619_120000.sql.gz"
  echo "  $0 backups/backup_20260619_120000.sql.gz --no-uploads"
  exit 1
fi

SQL_FILE="$1"
RESTORE_UPLOADS=true
if [ "${2:-}" = "--no-uploads" ]; then
  RESTORE_UPLOADS=false
fi

if [ ! -f "$SQL_FILE" ]; then
  log "ERRO: Arquivo não encontrado: $SQL_FILE"
  exit 1
fi

# ─── Confirmação ───────────────────────────────────────────────
echo ""
log "⚠⚠⚠ ATENÇÃO ⚠⚠⚠"
log "Isso irá SUBSTITUIR o banco de dados '$DB_NAME' em $DB_HOST:$DB_PORT"
log "Arquivo de backup: $SQL_FILE"
if $RESTORE_UPLOADS; then
  UPLOADS_BACKUP="${SQL_FILE%.sql.gz}_uploads.tar.gz"
  UPLOADS_BACKUP="${SQL_FILE/backup_/uploads_}"
  UPLOADS_BACKUP="${UPLOADS_BACKUP%.sql.gz}.tar.gz"
  if [ -f "$UPLOADS_BACKUP" ]; then
    log "Backup de uploads encontrado: $UPLOADS_BACKUP"
  else
    log "Nenhum backup de uploads correspondente encontrado"
    RESTORE_UPLOADS=false
  fi
fi
echo ""
read -rp "Continuar? (s/N): " CONFIRM
if [ "$CONFIRM" != "s" ] && [ "$CONFIRM" != "S" ]; then
  log "Restauração cancelada."
  exit 0
fi

# ─── Restaura MySQL ────────────────────────────────────────────
log "Iniciando restauração do banco..."
log "Deletando banco existente..."
mysql \
  --host="$DB_HOST" \
  --port="$DB_PORT" \
  --user="$DB_USER" \
  --password="$DB_PASSWORD" \
  -e "DROP DATABASE IF EXISTS \`$DB_NAME\`; CREATE DATABASE \`$DB_NAME\`;" 2>/dev/null

log "Importando backup..."
if gunzip -c "$SQL_FILE" | mysql \
  --host="$DB_HOST" \
  --port="$DB_PORT" \
  --user="$DB_USER" \
  --password="$DB_PASSWORD" \
  "$DB_NAME" 2>/dev/null; then
  log "Banco restaurado com sucesso!"
else
  log "ERRO: Falha na importação do banco!"
  exit 1
fi

# ─── Restaura Uploads ──────────────────────────────────────────
if $RESTORE_UPLOADS && [ -f "$UPLOADS_BACKUP" ]; then
  log "Restaurando uploads de: $UPLOADS_BACKUP"
  if tar -xzf "$UPLOADS_BACKUP" -C "$PROJECT_DIR" 2>/dev/null; then
    log "Uploads restaurados com sucesso!"
  else
    log "ERRO: Falha na restauração de uploads!"
  fi
fi

log "=== Restauração concluída ==="
echo ""
log "Próximo passo: reinicie a aplicação para aplicar as migrations:"
log "  npx prisma migrate deploy"
log "  npm run start:prod"
