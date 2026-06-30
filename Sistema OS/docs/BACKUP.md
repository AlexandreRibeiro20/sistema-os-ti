# Backup e Restauração — Sistema OS-TI

## Scripts

Os scripts de backup estão em `BackEnd/scripts/`:

| Script | Finalidade |
|--------|-----------|
| `backup-db.sh` | Backup MySQL + uploads |
| `restore-db.sh` | Restauração MySQL + uploads |

## Backup

### Execução manual

```bash
cd BackEnd
./scripts/backup-db.sh
```

Gera em `BackEnd/backups/`:
- `backup_YYYYMMDD_HHMMSS.sql.gz` — dump do banco
- `uploads_YYYYMMDD_HHMMSS.tar.gz` — uploads compactados

### Opções

```bash
# Apenas banco
./scripts/backup-db.sh --db-only

# Apenas uploads
./scripts/backup-db.sh --uploads-only
```

### Agendamento automático (crontab)

Adicione ao crontab do servidor (executa diariamente às 2h):

```cron
0 2 * * * /caminho/para/BackEnd/scripts/backup-db.sh >> /var/log/os-ti-backup.log 2>&1
```

### Retenção

Por padrão, backups com mais de **15 dias** são removidos automaticamente.
Para alterar: edite `RETENTION=15` no início do script.

## Restauração

⚠ **Atenção**: a restauração SUBSTITUI o banco de dados atual.

```bash
cd BackEnd
./scripts/restore-db.sh backups/backup_20260619_120000.sql.gz
```

Se existir um arquivo `uploads_20260619_120000.tar.gz` correspondente, os uploads também serão restaurados.

Para restaurar apenas o banco:
```bash
./scripts/restore-db.sh backups/backup_20260619_120000.sql.gz --no-uploads
```

Após restaurar, reinicie a aplicação:
```bash
docker compose -f docker-compose.prod.yml restart backend
```

## Verificação

```bash
# Listar backups disponíveis
ls -lh BackEnd/backups/

# Verificar integridade do último backup
gunzip -c BackEnd/backups/backup_$(date +%Y%m)*.sql.gz | head -50

# Verificar health da aplicação
curl https://seudominio/api/v1/health
```
