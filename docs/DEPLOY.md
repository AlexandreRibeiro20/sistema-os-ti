# Guia de Deploy — OS-TI Prefeitura Municipal

Este guia cobre o deploy do sistema em ambiente de produção usando **Docker Compose** + **Nginx** com SSL/TLS.

---

## 1. Requisitos do Servidor

| Requisito | Mínimo | Recomendado |
|---|---|---|
| CPU | 2 vCPUs | 4 vCPUs |
| RAM | 4 GB | 8 GB |
| Disco | 40 GB SSD | 80 GB SSD |
| OS | Ubuntu 22.04 LTS | Ubuntu 22.04 LTS |
| Docker | 24+ | Última versão |
| Docker Compose | 2.20+ | Última versão |

---

## 2. Estrutura de Deploy

```
servidor/
├── docker-compose.yml
├── nginx/
│   ├── nginx.conf
│   └── certs/          # Certificados SSL
└── backend/
    └── .env            # Variáveis de produção
```

---

## 3. Variáveis de Ambiente — Backend (`.env`)

```env
# ─── BANCO DE DADOS ───────────────────────────────────
DATABASE_URL="mysql://os_user:SENHA_FORTE@mysql:3306/os_ti_prefeitura"

# ─── JWT ──────────────────────────────────────────────
JWT_SECRET="gere-com-openssl-rand-hex-64"
JWT_EXPIRES_IN="15m"
JWT_REFRESH_SECRET="outro-segredo-openssl-rand-hex-64"
JWT_REFRESH_EXPIRES_IN="7d"

# ─── SERVIDOR ─────────────────────────────────────────
PORT=3000
NODE_ENV=production
API_PREFIX=api/v1

# ─── CORS (URL exata do frontend em produção) ─────────
CORS_ORIGIN=https://os.prefeitura.gov.br

# ─── UPLOADS ──────────────────────────────────────────
MAX_FILE_SIZE=10485760   # 10MB em bytes

# ─── EMAIL ────────────────────────────────────────────
MAIL_HOST=smtp.prefeitura.gov.br
MAIL_PORT=587
MAIL_USER=noreply@prefeitura.gov.br
MAIL_PASS=senha-do-email
MAIL_FROM="OS-TI Prefeitura <noreply@prefeitura.gov.br>"

# ─── AUTO CADASTRO ────────────────────────────────────
ALLOWED_EMAIL_DOMAINS=prefeitura.gov.br
ADMIN_EMAIL=admin@prefeitura.gov.br
```

> Gere os segredos JWT com: `openssl rand -hex 64`

---

## 4. Docker Compose

```yaml
# docker-compose.yml
version: "3.9"

services:
  mysql:
    image: mysql:8.0
    restart: always
    environment:
      MYSQL_ROOT_PASSWORD: ${MYSQL_ROOT_PASSWORD}
      MYSQL_DATABASE: os_ti_prefeitura
      MYSQL_USER: os_user
      MYSQL_PASSWORD: ${MYSQL_USER_PASSWORD}
    volumes:
      - mysql_data:/var/lib/mysql
    networks:
      - os_network
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost"]
      interval: 10s
      timeout: 5s
      retries: 5

  backend:
    build:
      context: ./Sistema OS/BackEnd
      dockerfile: Dockerfile
    restart: always
    env_file: ./backend/.env
    depends_on:
      mysql:
        condition: service_healthy
    volumes:
      - uploads_data:/app/uploads
    networks:
      - os_network
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/api/v1/health"]
      interval: 30s
      timeout: 10s
      retries: 3

  frontend:
    build:
      context: ./Sistema OS/FrontEnd
      dockerfile: Dockerfile
      args:
        VITE_API_URL: https://os.prefeitura.gov.br/api/v1
    restart: always
    networks:
      - os_network

  nginx:
    image: nginx:alpine
    restart: always
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf:ro
      - ./nginx/certs:/etc/nginx/certs:ro
    depends_on:
      - backend
      - frontend
    networks:
      - os_network

volumes:
  mysql_data:
  uploads_data:

networks:
  os_network:
    driver: bridge
```

---

## 5. Nginx — Configuração SSL

```nginx
# nginx/nginx.conf
events { worker_connections 1024; }

http {
    # Redirecionar HTTP para HTTPS
    server {
        listen 80;
        server_name os.prefeitura.gov.br;
        return 301 https://$host$request_uri;
    }

    server {
        listen 443 ssl http2;
        server_name os.prefeitura.gov.br;

        ssl_certificate     /etc/nginx/certs/fullchain.pem;
        ssl_certificate_key /etc/nginx/certs/privkey.pem;
        ssl_protocols       TLSv1.2 TLSv1.3;
        ssl_ciphers         HIGH:!aNULL:!MD5;

        # Headers de segurança
        add_header X-Frame-Options "SAMEORIGIN" always;
        add_header X-Content-Type-Options "nosniff" always;
        add_header Referrer-Policy "strict-origin-when-cross-origin" always;

        # Frontend (SPA)
        location / {
            proxy_pass http://frontend:80;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
        }

        # Backend API
        location /api/ {
            proxy_pass http://backend:3000;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            client_max_body_size 15M;
        }

        # Uploads estáticos
        location /uploads/ {
            proxy_pass http://backend:3000;
            proxy_cache_valid 200 1d;
            add_header Cache-Control "public, max-age=86400";
        }

        # WebSocket
        location /socket.io/ {
            proxy_pass http://backend:3000;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection "upgrade";
        }
    }
}
```

---

## 6. Dockerfiles

### Backend — `Sistema OS/BackEnd/Dockerfile`
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS production
WORKDIR /app
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/package.json .
RUN mkdir -p uploads/avatars uploads/chamados uploads/equipamentos uploads/attachments
EXPOSE 3000
CMD ["node", "dist/main.js"]
```

### Frontend — `Sistema OS/FrontEnd/Dockerfile`
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist/client /usr/share/nginx/html
COPY nginx-spa.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
```

```nginx
# nginx-spa.conf (dentro do container do frontend)
server {
    listen 80;
    root /usr/share/nginx/html;
    index index.html;
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

---

## 7. Primeiro Deploy

```bash
# 1. Clonar o projeto no servidor
git clone <repo> /opt/os-ti
cd /opt/os-ti

# 2. Configurar variáveis de ambiente
cp backend/.env.example backend/.env
# Edite backend/.env com as configurações de produção

# 3. Subir os serviços
docker compose up -d

# 4. Aplicar schema do banco e popular dados iniciais
docker compose exec backend npx prisma db push
docker compose exec backend npm run prisma:seed

# 5. Verificar logs
docker compose logs -f backend
```

---

## 8. Atualização (Deploy contínuo)

```bash
cd /opt/os-ti
git pull
docker compose build
docker compose up -d
docker compose exec backend npx prisma db push   # aplica novas migrations se houver
```

---

## 9. Certificado SSL com Let's Encrypt

```bash
# Instalar certbot
apt install certbot

# Gerar certificado
certbot certonly --standalone -d os.prefeitura.gov.br

# Os certificados estarão em:
# /etc/letsencrypt/live/os.prefeitura.gov.br/fullchain.pem
# /etc/letsencrypt/live/os.prefeitura.gov.br/privkey.pem

# Copiar para o diretório do projeto
cp /etc/letsencrypt/live/os.prefeitura.gov.br/fullchain.pem nginx/certs/
cp /etc/letsencrypt/live/os.prefeitura.gov.br/privkey.pem nginx/certs/
```

**Renovação automática:**
```bash
# Adicionar ao crontab
0 3 * * * certbot renew --quiet && docker compose -f /opt/os-ti/docker-compose.yml restart nginx
```

---

## 10. Health Check

```bash
# Verificar saúde da API
curl https://os.prefeitura.gov.br/api/v1/health

# Verificar containers
docker compose ps

# Ver uso de recursos
docker stats
```
