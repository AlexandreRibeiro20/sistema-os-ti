#!/bin/bash
#
# deploy.sh — Deploy produção do Sistema OS-TI
# Uso: ./deploy.sh [--no-build] [--no-migrate] [--env-file .env.production]
#
# Pré-requisitos:
#   - Docker + Docker Compose instalados
#   - DOMAIN e EMAIL configurados em .env.production (para HTTPS)
#   - Portas 80 e 443 livres no host
#

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# ─── Config ────────────────────────────────────────────────────
COMPOSE_FILE="docker-compose.prod.yml"
ENV_FILE="${2:-.env.production}"
NO_BUILD=false
NO_MIGRATE=false

while [[ $# -gt 0 ]]; do
  case "$1" in
    --no-build) NO_BUILD=true; shift ;;
    --no-migrate) NO_MIGRATE=true; shift ;;
    --env-file) ENV_FILE="$2"; shift 2 ;;
    *) echo "Uso: $0 [--no-build] [--no-migrate] [--env-file .env.production]"; exit 1 ;;
  esac
done

log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*"; }

# ─── Validações ────────────────────────────────────────────────
log "=== Deploy OS-TI ==="

if ! command -v docker &> /dev/null; then
  echo "ERRO: Docker não encontrado. Instale Docker primeiro."
  exit 1
fi

if [ ! -f "$ENV_FILE" ]; then
  echo "AVISO: $ENV_FILE não encontrado. Usando variáveis default."
fi

# ─── 1. Pull imagens base ──────────────────────────────────────
log "[1/5] Pull imagens base..."
docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" pull

# ─── 2. Build ──────────────────────────────────────────────────
if [ "$NO_BUILD" = false ]; then
  log "[2/5] Build dos serviços..."
  docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" build --parallel
else
  log "[2/5] Build ignorado (--no-build)"
fi

# ─── 3. Migrate ────────────────────────────────────────────────
if [ "$NO_MIGRATE" = false ]; then
  log "[3/5] Rodando migrations..."
  docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" up -d mysql
  echo "Aguardando MySQL ficar saudável..."
  sleep 15
  docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" run --rm backend npx prisma migrate deploy
else
  log "[3/5] Migrations ignoradas (--no-migrate)"
fi

# ─── 4. Start ──────────────────────────────────────────────────
log "[4/5] Subindo serviços..."
docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" up -d

# ─── 5. Healthcheck ────────────────────────────────────────────
log "[5/5] Aguardando healthcheck..."
sleep 10

FRONTEND_URL="http://localhost"
if docker compose -f "$COMPOSE_FILE" ps --status healthy 2>/dev/null | grep -q "proxy"; then
  log "Proxy saudável ✓"
else
  log "AVISO: Proxy ainda não saudável. Verifique com 'docker compose ps'"
fi

if curl -sf "$FRONTEND_URL/api/v1/health" > /dev/null 2>&1; then
  log "API saudável ✓"
else
  log "AVISO: API não respondeu. Verifique os logs com 'docker compose logs backend'"
fi

log ""
log "============================================"
log "  Deploy concluído!"
log "============================================"
log ""
log "  Frontend: https://localhost (ou seu domínio)"
log "  Adminer:  http://localhost:8080 (acesso interno)"
log ""
log "  Logs:     docker compose -f $COMPOSE_FILE logs -f"
log "  Parar:    docker compose -f $COMPOSE_FILE down"
log "  Reiniciar: docker compose -f $COMPOSE_FILE restart"
log ""
log "  Backup:   ./scripts/backup-db.sh"
log "  Restore:  ./scripts/restore-db.sh backups/backup_*.sql.gz"
log ""
log "============================================"
