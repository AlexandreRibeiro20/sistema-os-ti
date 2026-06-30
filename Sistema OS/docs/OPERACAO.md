# Operação — Sistema OS-TI Prefeitura

## Monitoramento

### Healthcheck

```bash
curl https://seudominio/api/v1/health
```

Resposta esperada:
```json
{
  "status": "ok",
  "checks": {
    "database": { "status": "ok", "latency": "2ms" },
    "storage": { "status": "ok", "freeGB": 45.2, "usedPct": 32.5 },
    "uploads": { "status": "ok", "totalDirs": 4, "freeGB": 45.2 },
    "memory": { "status": "ok", "usedPct": 45.3, "process": { "heapUsedMB": 120 } }
  }
}
```

### Métricas

```bash
curl https://seudominio/api/v1/monitoring/metrics
```

Retorna CPU (cores + load), RAM (total + heap), status do banco, usuários online (últimos 5 min), total de chamados/equipamentos, tamanho dos uploads.

### Logs do sistema

Os logs são armazenados em `BackEnd/logs/` com rotação de 30 dias:

| Arquivo | Conteúdo |
|---------|----------|
| `app-YYYY-MM-DD.log` | Todos os eventos (info+) |
| `error-YYYY-MM-DD.log` | Apenas erros |
| `access-YYYY-MM-DD.log` | Requisições HTTP |

Formato:
```
2026-06-19 10:30:15.123 INFO [HTTP] POST /api/v1/auth/login 200 45ms 192.168.1.1 "Mozilla/5.0" user=admin@prefeitura.gov.br
```

### Logs do frontend

Erros no navegador são capturados e enviados a cada 30s para `POST /api/v1/logs/client`, sendo registrados nos arquivos de log do backend.

## Alertas automáticos

O sistema executa verificações periódicas (cron) e registra alertas nos logs:

| Verificação | Frequência | Gatilho |
|-------------|-----------|---------|
| Espaço em disco | 30 min | < 1 GB → crítico, < 5 GB → aviso |
| Latência do banco | 5 min | > 1000ms |
| Memória heap | 1 h | > 512 MB |
| RAM livre | 1 h | < 256 MB |

## Backup

Ver [BACKUP.md](BACKUP.md) para instruções completas.

Agendamento recomendado (crontab):
```cron
0 2 * * * /opt/sistema-os/BackEnd/scripts/backup-db.sh >> /var/log/os-ti-backup.log 2>&1
```

## Troubleshooting

### Backend não inicia

```bash
# Ver logs
docker compose -f docker-compose.prod.yml logs backend

# Verificar migrations
docker compose -f docker-compose.prod.yml run --rm backend npx prisma migrate deploy

# Verificar conectividade com banco
docker compose -f docker-compose.prod.yml exec backend npx prisma db push --accept-data-loss
```

### Certificado SSL vencendo

```bash
docker compose -f docker-compose.prod.yml exec proxy certbot renew
docker compose -f docker-compose.prod.yml exec proxy nginx -s reload
```

### Upload não funciona

```bash
# Verificar permissões do diretório
docker compose -f docker-compose.prod.yml exec backend ls -la /app/uploads

# Verificar espaço em disco
docker compose -f docker-compose.prod.yml exec backend df -h
```

### 502 Bad Gateway

```bash
# Verificar se backend está rodando
docker compose -f docker-compose.prod.yml ps backend

# Verificar logs do proxy
docker compose -f docker-compose.prod.yml logs proxy
```

### Performance lenta

```bash
# Verificar métricas
curl https://seudominio/api/v1/monitoring/metrics

# Verificar logs de lentidão
docker compose -f docker-compose.prod.yml logs backend | grep "ALERTA" | tail -20
```

## Manutenção

### Atualizar para nova versão

```bash
cd /opt/sistema-os/Sistema\ OS
git pull
cd BackEnd
./deploy.sh
```

### Resetar banco (apenas desenvolvimento)

```bash
docker compose -f docker-compose.prod.yml run --rm backend npx prisma migrate reset --force
```

### Acessar adminer

Adminer disponível em `http://<ip-do-servidor>:8080` (apenas rede interna, sem HTTPS).

### Segurança

Todas as senhas devem ser alteradas antes de colocar em produção:
- JWT_SECRET e JWT_REFRESH_SECRET
- DB_PASSWORD e MYSQL_ROOT_PASSWORD
- E-mail SMTP credentials
- Usuários padrão do seed
