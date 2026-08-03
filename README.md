# OS-TI Prefeitura Municipal — Sistema de Gerenciamento de Ordens de Serviço

[![Backend](https://img.shields.io/badge/Backend-NestJS%20%2B%20Prisma-red?style=flat-square)](https://nestjs.com/)
[![Frontend](https://img.shields.io/badge/Frontend-React%20%2B%20Vite-blue?style=flat-square)](https://vitejs.dev/)
[![Database](https://img.shields.io/badge/Database-MySQL-orange?style=flat-square)](https://www.mysql.com/)
[![Auth](https://img.shields.io/badge/Auth-JWT%20%2B%20RBAC-green?style=flat-square)](https://jwt.io/)

Plataforma corporativa completa para abertura, distribuição, atendimento e monitoramento de chamados de suporte técnico de TI, controle de inventário de equipamentos e dashboards gerenciais para a Prefeitura Municipal.

---

## 📁 Estrutura do Projeto

```
├── Sistema OS/
│   ├── BackEnd/      # API REST — NestJS + Prisma ORM + MySQL
│   └── FrontEnd/     # SPA — React + Vite + TypeScript
└── docs/             # Documentação completa
    ├── ADMIN.md      # Manual do Administrador
    ├── TECNICO.md    # Manual do Técnico
    ├── USUARIO.md    # Manual do Usuário
    ├── DEPLOY.md     # Guia de Deploy
    └── BACKUP.md     # Backup e Restore
```

---

## 🛠️ Tecnologias

### Backend
| Tecnologia | Uso |
|---|---|
| **NestJS** | Framework modular TypeScript |
| **Prisma ORM** | Mapeamento objeto-relacional com MySQL |
| **JWT** | Access Token + Refresh Token com rotação |
| **RBAC** | Controle de acesso baseado em roles e permissões |
| **Socket.io** | Notificações e atualizações em tempo real |
| **Swagger/OpenAPI** | Documentação interativa da API |
| **Helmet + Throttler** | Segurança HTTP + Rate limiting |
| **Winston** | Logging estruturado |
| **Class Validator** | Validação e sanitização de entrada |

### Frontend
| Tecnologia | Uso |
|---|---|
| **React 18 + TypeScript** | Interface de usuário tipada |
| **Vite** | Build e bundler |
| **TanStack Router** | Roteamento tipado em arquivos |
| **TanStack Query v5** | Cache e sincronização de dados com servidor |
| **shadcn/ui + Radix UI** | Componentes acessíveis e sem estilo |
| **Tailwind CSS** | Estilização utilitária |
| **Lucide React** | Ícones |
| **Sonner** | Toasts e feedbacks visuais |

---

## 🚀 Instalação e Execução Local

### Pré-requisitos
- **Node.js** 20 ou superior
- **MySQL** 8.0 ou superior (XAMPP, Laragon, Docker ou nativo)

### 1. Backend

```bash
cd "Sistema OS/BackEnd"
npm install
```

**Configurar variáveis de ambiente:**
```bash
cp .env.example .env
```

Edite o `.env` com as credenciais corretas:

```env
# Banco de dados
DATABASE_URL="mysql://root:sua_senha@localhost:3306/os_ti_prefeitura"

# JWT
JWT_SECRET="sua-chave-secreta-muito-longa-e-aleatoria"
JWT_EXPIRES_IN="15m"
JWT_REFRESH_SECRET="outra-chave-secreta-para-refresh"
JWT_REFRESH_EXPIRES_IN="7d"

# Servidor
PORT=3000
NODE_ENV=development
API_PREFIX=api/v1

# CORS (em produção, usar URL exata do frontend)
CORS_ORIGIN=http://localhost:5173

# E-mails institucionais permitidos para auto cadastro (separados por vírgula)
ALLOWED_EMAIL_DOMAINS=prefeitura.gov.br

# E-mail do administrador principal
ADMIN_EMAIL=admin@prefeitura.gov.br
```

**Criar banco e aplicar schema:**
```bash
# Criar banco de dados MySQL chamado: os_ti_prefeitura
npx prisma db push
npm run prisma:seed
```

**Iniciar servidor:**
```bash
npm run start:dev
# API: http://localhost:3000/api/v1
# Swagger: http://localhost:3000/docs
```

### 2. Frontend

```bash
cd "Sistema OS/FrontEnd"
npm install
cp .env.example .env
```

Edite o `.env`:
```env
VITE_API_URL=http://localhost:3000/api/v1
```

**Iniciar em desenvolvimento:**
```bash
npm run dev
# Acesse: http://localhost:5173
```

---

## 🔑 Credenciais Iniciais (criadas pelo Seed)

| Perfil | E-mail | Senha |
|---|---|---|
| **Administrador** | `admin@prefeitura.gov.br` | `Admin@123456` |
| **Técnico** | `tecnico@prefeitura.gov.br` | `Tecnico@123` |
| **Usuário** | `usuario@prefeitura.gov.br` | `Usuario@123` |

> ⚠️ **Troque as senhas imediatamente após o primeiro acesso em produção.**

---

## 🔐 Segurança

- **Helmet**: Headers HTTP de segurança
- **CORS restritivo**: Apenas origens configuradas
- **Rate Limiting (Throttler)**:
  - Login: 5 tentativas/min, 10/10min
  - Registro: 3 tentativas/min, 5/hora
  - Recuperação de senha: 3 tentativas/min, 5/hora
- **Validação de entrada**: `class-validator` com `whitelist` e `forbidNonWhitelisted`
- **Uploads seguros**: Validação de MIME type + extensão + limite de tamanho
- **JWT com Refresh Token**: Rotação automática de tokens

---

## 🔄 Fluxo de Auto Cadastro

```
Servidor acessa /cadastro → Preenche formulário
        ↓
POST /auth/register → status: PENDENTE_APROVACAO
        ↓
Administrador vê em /aprovacao-usuarios
        ↓
Aprovar → status: ATIVO (acesso liberado)
Rejeitar → status: INATIVO
Bloquear → status: BLOQUEADO (login negado)
```

---

## 📜 Scripts Disponíveis

### Backend
```bash
npm run start:dev     # Desenvolvimento com hot reload
npm run build         # Build de produção
npm run start:prod    # Iniciar build de produção
npm run prisma:seed   # Popular banco com dados iniciais
npx ts-node prisma/clean-production.ts  # Limpar banco (interativo)
```

### Frontend
```bash
npm run dev           # Desenvolvimento
npm run build         # Build de produção
npx tsc --noEmit      # Verificar tipos TypeScript
```

---

## 📚 Documentação Completa

| Documento | Descrição |
|---|---|
| [Manual do Administrador](docs/ADMIN.md) | Gestão de usuários, roles, departamentos |
| [Manual do Técnico](docs/TECNICO.md) | Atendimento de chamados, Kanban, equipamentos |
| [Manual do Usuário](docs/USUARIO.md) | Abertura de chamados, acompanhamento |
| [Guia de Deploy](docs/DEPLOY.md) | Docker, Nginx, SSL/TLS, produção |
| [Backup e Restore](docs/BACKUP.md) | Rotinas de backup do banco e uploads |

---

## 📝 Licença

Propriedade da Prefeitura Municipal. Uso interno exclusivo.
