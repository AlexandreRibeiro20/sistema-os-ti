# OS-TI Prefeitura Municipal — Backend Enterprise

Backend profissional para o **Sistema de Ordem de Serviço de TI** da Prefeitura Municipal.

## 🛠 Stack

| Tecnologia | Versão | Finalidade |
|---|---|---|
| Node.js | 20+ | Runtime |
| TypeScript | 5.x | Tipagem estática |
| NestJS | 10.x | Framework principal |
| Prisma ORM | 5.x | ORM / Migrations |
| MySQL 8 | - | Banco de dados |
| JWT + Refresh Token | - | Autenticação |
| Socket.io | 4.x | WebSocket real-time |
| Swagger | 7.x | Documentação API |
| bcrypt | - | Hash de senhas |
| Multer | - | Upload de arquivos |
| Docker | - | Containerização |
| Redis | 7.x | Cache (opcional) |

---

## 🚀 Início Rápido (XAMPP / Local)

### 1. Pré-requisitos

- Node.js 20+
- XAMPP com MySQL rodando
- npm 10+

### 2. Instalar dependências

```bash
npm install
```

### 3. Configurar banco de dados

Crie o banco no XAMPP (phpMyAdmin ou MySQL Workbench):

```sql
CREATE DATABASE os_ti_prefeitura CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 4. Configurar variáveis de ambiente

```bash
copy .env.example .env
```

Edite o `.env` e ajuste a `DATABASE_URL` para seu MySQL:

```env
DATABASE_URL="mysql://root:@localhost:3306/os_ti_prefeitura"
```

### 5. Executar migrations e seed

```bash
# Criar tabelas no banco
npm run prisma:migrate

# Popular banco com dados iniciais (roles, permissões, admin)
npm run prisma:seed
```

### 6. Iniciar servidor de desenvolvimento

```bash
npm run start:dev
```

---

## 🌐 Endpoints Principais

| Serviço | URL |
|---|---|
| **API** | http://localhost:3000/api/v1 |
| **Swagger Docs** | http://localhost:3000/docs |
| **Health Check** | http://localhost:3000/api/v1/health |
| **WebSocket** | ws://localhost:3000/ws |

---

## 👥 Credenciais de Acesso (seed)

| Perfil | E-mail | Senha |
|---|---|---|
| **Administrador** | admin@prefeitura.gov.br | Admin@123456 |
| **Técnico** | tecnico@prefeitura.gov.br | Tecnico@123 |
| **Usuário** | usuario@prefeitura.gov.br | Usuario@123 |

---

## 📁 Estrutura do Projeto

```
src/
├── auth/              → Autenticação JWT + Refresh Token
├── users/             → CRUD de usuários + avatar
├── roles/             → Perfis de acesso (RBAC)
├── permissions/       → Permissões granulares
├── departamentos/     → Secretarias e setores
├── chamados/          → Ordens de Serviço (núcleo)
├── comentarios/       → Comentários e histórico
├── equipamentos/      → Patrimônio de TI
├── uploads/           → Upload de arquivos
├── dashboard/         → Analytics e KPIs
├── relatorios/        → Relatórios gerenciais
├── notifications/     → Notificações do sistema
├── websocket/         → Gateway Socket.io
├── logs/              → Auditoria de ações
├── health/            → Health check
├── prisma/            → PrismaService (global)
├── common/            → Decorators, DTOs comuns
├── config/            → Configurações por módulo
├── guards/            → JwtAuthGuard, RolesGuard
├── interceptors/      → Transform, Logging
├── filters/           → HttpExceptionFilter
└── main.ts            → Bootstrap da aplicação

prisma/
├── schema.prisma      → Esquema completo do banco
└── seed.ts            → Dados iniciais

docker/
└── mysql/init.sql     → Script de init MySQL
```

---

## 🐳 Docker (ambiente completo)

```bash
# Subir todos os serviços
docker-compose up -d

# Verificar logs
docker-compose logs -f api

# Parar serviços
docker-compose down
```

Serviços disponíveis:
- API: http://localhost:3000
- Adminer (DB GUI): http://localhost:8080
- MySQL: localhost:3306
- Redis: localhost:6379

---

## 🔒 Segurança

- Autenticação via JWT (access token: 15min + refresh token: 7 dias)
- RBAC completo (Administrador → Gestor → Técnico → Usuário)
- Permissões granulares por endpoint
- bcrypt com 10 rounds
- Rate limiting em 3 camadas (curto/médio/longo prazo)
- Helmet (headers HTTP seguros)
- CORS configurável
- Validação com class-validator (DTOs)
- Soft delete (registros nunca são apagados permanentemente)
- Auditoria completa de ações

---

## 📊 Módulo de Chamados — Status Flow

```
ABERTO → EM_ANDAMENTO → AGUARDANDO_PECA / AGUARDANDO_USUARIO
                     ↓
                FINALIZADO
ABERTO → CANCELADO
```

---

## 🔌 WebSocket Events

| Evento | Direção | Descrição |
|---|---|---|
| `connected` | Server → Client | Confirmação de conexão |
| `chamado:novo` | Server → Técnicos | Novo chamado aberto |
| `chamado:status_alterado` | Server → User | Status atualizado |
| `chamado:novo_comentario` | Server → Room | Novo comentário |
| `chamado:atualizado` | Server → Room | Chamado atualizado |
| `join:chamado` | Client → Server | Entrar na sala do chamado |

---

## 📋 Scripts Disponíveis

```bash
npm run start:dev        # Desenvolvimento com hot-reload
npm run build            # Build de produção
npm run start:prod       # Iniciar em produção
npm run prisma:migrate   # Executar migrations
npm run prisma:seed      # Popular banco com dados iniciais
npm run prisma:studio    # Abrir Prisma Studio (GUI do banco)
npm run prisma:reset     # Resetar banco (CUIDADO!)
npm run lint             # ESLint
npm run format           # Prettier
npm run test             # Testes unitários
npm run test:cov         # Testes com cobertura
```

---

## 🔄 Deploy em Produção (VPS/Railway/AWS)

1. Configure as variáveis de ambiente de produção
2. Execute `npm run build`
3. Execute `npm run prisma:migrate:prod`
4. Inicie com `npm run start:prod`

Para Railway/Render: use o `Dockerfile` de produção.

---

## 📝 Licença

Proprietário — Prefeitura Municipal. Uso interno exclusivo.
