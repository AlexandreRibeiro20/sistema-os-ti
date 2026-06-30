# Deploy — Sistema OS-TI Prefeitura

## Arquitetura de produção

```
                           ┌────────────┐
                           │  Usuários   │
                           └─────┬──────┘
                                 │ HTTPS (443)
                                 ▼
┌──────────────────────────────────────────────────┐
│              NGINX PROXY (proxy)                  │
│  · HTTPS termination (Let's Encrypt)             │
│  · HTTP → HTTPS redirect                         │
│  · TLS 1.2/1.3 modern                            │
│  · Security headers (HSTS, CSP, X-Frame, etc.)   │
│  · Rate limiting (via backend)                   │
└────┬──────────────┬──────────────────┬───────────┘
     │              │                  │
     ▼              ▼                  ▼
┌──────────┐ ┌────────────┐ ┌──────────────┐
│ Frontend │ │   Backend  │ │  WebSocket   │
│ :80      │ │ :3000      │ │  /ws         │
│ Nginx    │ │ NestJS API │ │ Socket.IO    │
│ SPA      │ │ Prisma     │ │              │
└──────────┘ └─────┬──────┘ └──────────────┘
                    │
                    ▼
            ┌──────────────┐
            │    MySQL     │
            │  :3306       │
            │  os_ti_db    │
            └──────────────┘
```

## Comandos

### Subir produção

```bash
cd BackEnd
./deploy.sh
```

### Subir manualmente

```bash
cd BackEnd
docker compose -f docker-compose.prod.yml build --parallel
docker compose -f docker-compose.prod.yml up -d
```

### Parar

```bash
docker compose -f docker-compose.prod.yml down
```

### Reiniciar serviço específico

```bash
docker compose -f docker-compose.prod.yml restart backend
docker compose -f docker-compose.prod.yml restart frontend
```

### Logs

```bash
# Todos os serviços
docker compose -f docker-compose.prod.yml logs -f

# Apenas backend
docker compose -f docker-compose.prod.yml logs -f backend

# Últimas 50 linhas
docker compose -f docker-compose.prod.yml logs --tail=50 backend
```

### Atualizar (zero downtime)

```bash
cd BackEnd
git pull
./deploy.sh
```

### Certificado SSL manual

```bash
# Renovar manualmente (renovação automática ocorre às 3h diárias)
docker compose -f docker-compose.prod.yml exec proxy certbot renew
docker compose -f docker-compose.prod.yml exec proxy nginx -s reload
```

## Volumes

| Volume | Container | Descrição |
|--------|-----------|-----------|
| `mysql_data` | mysql | Dados do banco |
| `uploads` | backend | Arquivos enviados |
| `logs` | backend | Logs do sistema |
| `backups` | backend | Backups automáticos |
| `certbot_data` | proxy | Certificados SSL |
| `certbot_www` | proxy | ACME challenges |
