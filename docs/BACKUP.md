# Backup e Restore — OS-TI Prefeitura Municipal

Este documento descreve as rotinas de backup e procedimentos de restauração para o Sistema OS TI.

---

## 1. O que fazer backup

| Componente | Criticidade | Frequência recomendada |
|---|---|---|
| Banco de dados MySQL | 🔴 Crítica | Diário + Semanal |
| Pasta `/uploads` | 🟡 Alta | Diário |
| Arquivo `.env` | 🔴 Crítica | A cada alteração |
| `docker-compose.yml` e configs | 🟡 Alta | A cada alteração |

---

## 2. Backup do Banco de Dados

### Manual

```bash
# Exportar banco completo
mysqldump -u os_user -p os_ti_prefeitura > backup_$(date +%Y%m%d_%H%M%S).sql

# Com Docker (produção)
docker compose exec mysql mysqldump -u os_user -p os_ti_prefeitura > backup_$(date +%Y%m%d_%H%M%S).sql
```

### Comprimido (recomendado para armazenamento)

```bash
mysqldump -u os_user -p os_ti_prefeitura | gzip > backup_$(date +%Y%m%d_%H%M%S).sql.gz
```

### Via Docker em produção

```bash
docker compose exec mysql sh -c \
  "mysqldump -u os_user -p\$MYSQL_USER_PASSWORD os_ti_prefeitura" \
  > /opt/backups/db_$(date +%Y%m%d_%H%M%S).sql
```

---

## 3. Backup dos Uploads

```bash
# Copiar a pasta de uploads
tar -czf uploads_$(date +%Y%m%d_%H%M%S).tar.gz /opt/os-ti/uploads

# Via Docker volume
docker run --rm \
  -v os-ti_uploads_data:/uploads \
  -v /opt/backups:/backup \
  alpine tar czf /backup/uploads_$(date +%Y%m%d_%H%M%S).tar.gz /uploads
```

---

## 4. Script de Backup Automatizado

Crie o arquivo `/opt/scripts/backup-os-ti.sh`:

```bash
#!/bin/bash
set -euo pipefail

BACKUP_DIR="/opt/backups/os-ti"
RETENTION_DAYS=30
DATE=$(date +%Y%m%d_%H%M%S)

mkdir -p "$BACKUP_DIR"

echo "=== Backup OS-TI: $DATE ==="

# 1. Banco de dados
echo "Fazendo backup do banco..."
docker compose -f /opt/os-ti/docker-compose.yml exec -T mysql \
  sh -c 'mysqldump -u os_user -p$MYSQL_USER_PASSWORD os_ti_prefeitura' \
  | gzip > "$BACKUP_DIR/db_$DATE.sql.gz"

# 2. Uploads
echo "Fazendo backup dos uploads..."
docker run --rm \
  -v os-ti_uploads_data:/uploads \
  -v "$BACKUP_DIR":/backup \
  alpine tar czf "/backup/uploads_$DATE.tar.gz" /uploads

# 3. Remover backups antigos
echo "Removendo backups com mais de $RETENTION_DAYS dias..."
find "$BACKUP_DIR" -name "*.sql.gz" -mtime +$RETENTION_DAYS -delete
find "$BACKUP_DIR" -name "*.tar.gz" -mtime +$RETENTION_DAYS -delete

echo "=== Backup concluído: $(du -sh $BACKUP_DIR) ==="
```

**Tornar executável e agendar:**
```bash
chmod +x /opt/scripts/backup-os-ti.sh

# Adicionar ao crontab (backup diário às 2h da manhã)
0 2 * * * /opt/scripts/backup-os-ti.sh >> /var/log/backup-os-ti.log 2>&1
```

---

## 5. Restore do Banco de Dados

### A partir de um arquivo `.sql`

```bash
# Local
mysql -u os_user -p os_ti_prefeitura < backup_20240101_020000.sql

# Via Docker
docker compose exec -T mysql \
  mysql -u os_user -p os_ti_prefeitura \
  < /opt/backups/os-ti/db_20240101_020000.sql
```

### A partir de um arquivo comprimido `.sql.gz`

```bash
gunzip -c backup_20240101_020000.sql.gz | \
  docker compose exec -T mysql \
  mysql -u os_user -p os_ti_prefeitura
```

---

## 6. Restore dos Uploads

```bash
# Parar o backend antes do restore
docker compose stop backend

# Restaurar no volume Docker
docker run --rm \
  -v os-ti_uploads_data:/uploads \
  -v /opt/backups/os-ti:/backup \
  alpine sh -c "rm -rf /uploads/* && tar xzf /backup/uploads_20240101_020000.tar.gz -C /"

# Reiniciar o backend
docker compose start backend
```

---

## 7. Restore Completo (Disaster Recovery)

Em caso de perda total do servidor:

```bash
# 1. Provisionar novo servidor e instalar Docker
apt update && apt install -y docker.io docker-compose-plugin

# 2. Clonar o projeto
git clone <repo> /opt/os-ti
cd /opt/os-ti

# 3. Restaurar o .env de backup seguro
cp /caminho/do/backup/.env backend/.env

# 4. Subir containers (sem o backend inicialmente)
docker compose up -d mysql nginx

# 5. Aguardar MySQL estar pronto
sleep 30

# 6. Restaurar banco
gunzip -c /caminho/backup/db_20240101_020000.sql.gz | \
  docker compose exec -T mysql mysql -u os_user -p os_ti_prefeitura

# 7. Subir backend e frontend
docker compose up -d backend frontend

# 8. Restaurar uploads
docker run --rm \
  -v os-ti_uploads_data:/uploads \
  -v /caminho/backup:/backup \
  alpine tar xzf /backup/uploads_20240101_020000.tar.gz -C /

# 9. Verificar saúde
curl https://os.prefeitura.gov.br/api/v1/health
```

---

## 8. Verificação de Integridade dos Backups

Execute mensalmente para garantir que os backups são válidos:

```bash
#!/bin/bash
# Testar restore em banco temporário
BACKUP_FILE=$(ls -t /opt/backups/os-ti/db_*.sql.gz | head -1)

docker compose exec mysql mysql -u root -p \
  -e "CREATE DATABASE IF NOT EXISTS os_ti_test;"

gunzip -c "$BACKUP_FILE" | \
  docker compose exec -T mysql mysql -u root -p os_ti_test

# Verificar tabelas
docker compose exec mysql mysql -u root -p os_ti_test \
  -e "SHOW TABLES;" | wc -l

docker compose exec mysql mysql -u root -p \
  -e "DROP DATABASE os_ti_test;"

echo "Verificação concluída. Backup íntegro."
```

---

## 9. Boas Práticas

- ✅ Armazene backups em **local diferente do servidor** (S3, Google Drive, NAS externo)
- ✅ Mantenha ao menos **30 dias** de backups diários
- ✅ Mantenha ao menos **12 meses** de backups mensais
- ✅ **Teste o restore** mensalmente
- ✅ **Nunca armazene credenciais** junto com os arquivos de backup
- ✅ Monitore o **espaço em disco** usado pelos backups
- ⚠️ O arquivo `.env` contém segredos — armazene em cofre seguro (ex: Bitwarden, Vault)
