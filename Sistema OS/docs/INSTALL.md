# Instalação — Sistema OS-TI Prefeitura

## Requisitos

| Recurso | Versão Mínima |
|---------|---------------|
| Docker | 24+ |
| Docker Compose | 2.20+ |
| Git | 2.30+ |
| Node.js (dev) | 20 LTS |

> O servidor deve ter portas **80** e **443** liberadas no firewall.

## Passo a passo

### 1. Clonar repositório

```bash
git clone <url-do-repositorio> sistema-os
cd sistema-os/Sistema\ OS
```

### 2. Configurar ambiente

```bash
cp .env.example BackEnd/.env.production
nano BackEnd/.env.production
```

Preencha obrigatoriamente:
- `DOMAIN` — domínio público (ex: `os-ti.prefeitura.gov.br`)
- `EMAIL` — e-mail para Let's Encrypt
- `DATABASE_URL` — string de conexão MySQL
- `JWT_SECRET` e `JWT_REFRESH_SECRET` — chaves aleatórias (mín. 32 chars)
- `CORS_ORIGIN` — domínio(s) que acessarão a API

### 3. Deploy

```bash
cd BackEnd
chmod +x deploy.sh
./deploy.sh
```

O script executa:
1. Pull de imagens base
2. Build dos serviços
3. Migrations do Prisma
4. Start dos containers
5. Healthcheck

### 4. Verificar

```bash
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs backend
curl https://seudominio/api/v1/health
```

## Acesso

| Serviço | URL | Autenticação |
|---------|-----|-------------|
| Frontend | `https://seudominio` | Login com usuário/senha |
| API | `https://seudominio/api/v1` | Bearer JWT |
| Adminer (DB) | `http://<ip-servidor>:8080` | Usuário DB |

## Usuários padrão (seed)

| Nome | Email | Senha | Role |
|------|-------|-------|------|
| Administrador | `admin@prefeitura.gov.br` | `Admin@123` | administrador |
| Gestor | `gestor@prefeitura.gov.br` | `Gestor@123` | gestor |
| Técnico | `tecnico@prefeitura.gov.br` | `Tecnico@123` | tecnico |
