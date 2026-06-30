# Changelog

## [v1.0.0] — 2026-06-22

### Funcionalidades

#### Autenticação e Controle de Acesso
- Login com JWT + refresh token
- Logout com revogação de tokens
- Recuperação de senha (token UUID, 2h de validade)
- RBAC completo com 4 perfis: administrador, gestor, técnico, usuário
- Permissões granulares por endpoint

#### Gestão de Usuários
- CRUD completo de usuários
- Ativação/desativação de conta (toggle-active)
- Alteração de senha
- Upload de avatar
- Listagem de técnicos

#### Gestão de Chamados
- CRUD completo de chamados
- Atribuição de técnico responsável
- Prioridades (baixa, média, alta, urgente)
- Categorias (hardware, software, rede, infraestrutura, segurança, outros)
- Histórico de alterações
- Anexos por chamado
- Avaliação de atendimento
- Kanban para gerenciamento visual

#### Gestão de Equipamentos
- CRUD completo de equipamentos
- Patrimônio, número de série, tipo, marca, modelo
- Status (ativo, inativo, em manutenção, descartado, emprestado)
- Upload de fotos e documentos
- Alocação por departamento

#### Dashboard e Relatórios
- Dashboard com métricas (resumo, chamados por status/prioridade/categoria/técnico/período)
- Tempo médio de atendimento
- Top departamentos
- Relatórios por período, setor e técnico

#### Infraestrutura
- Docker multi-stage (Node 20 → Nginx Alpine)
- Docker Compose para dev e produção
- Nginx como reverse proxy com HTTPS (TLS 1.2/1.3, HSTS, OCSP)
- Let's Encrypt com renovação automática
- Health check (database, storage, memória)
- Monitoramento (CPU, RAM, DB, métricas com alerts)
- Logs centralizados (Winston + Daily Rotate File)
- Rotação de logs (30 dias)
- Backup de banco MySQL + uploads
- Rate limiting (ThrottlerModule)
- CORS configurável
- Helmet para headers de segurança
- Graceful shutdown

#### Frontend
- TanStack React Start (SSR + SPA)
- TanStack Router com lazy loading
- Interface responsiva com Tailwind CSS + shadcn/ui
- Componentes: tabelas, cards, formulários, modais, kanban
- Auto-scroll e scroll restoration
- Error capture no cliente com flush periódico
- Loading states e skeletons
- Tratamento de 401/403 com expulsão automática
- Toasts (sonner) para feedback
- Demonstração com "acesso direto"

#### Backend
- NestJS modular
- Prisma ORM com MySQL
- Validação global (class-validator)
- Transform interceptor (resposta padronizada)
- Websockets (Socket.IO) para notificações em tempo real
- Swagger completo
- Versionamento de API (URI)
- Soft delete

### Correções

- `globalThis.addEventListener` quebrando SSR Node.js — substituído por `typeof addEventListener !== 'undefined'`
- `WinstonLoggerService` com escopo TRANSIENT impedindo inicialização — alterado para singleton
- Botão "Esqueci minha senha" sem onClick — implementado
- Rota de forgot-password e reset-password inexistentes — criadas
- Link "Acesso direto" quebrado (rota protegida sem auth) — substituído por auto-login
- Métodos `forgotPassword` e `resetPassword` ausentes no frontend — adicionados
- Status "DISPONIVEL" inválido em equipamentos — corrigido para "ATIVO"
- Campos enviados na criação de equipamentos (nome → marca/modelo, numeroSerie → serial)
- Email duplicado em testes — adicionado randomização

### Testes

#### Backend (63 testes)
- Auth service: login, refresh, logout, forgot/reset password, getProfile
- Users service: CRUD, soft delete, toggleActive, changePassword, findTecnicos
- Chamados service: CRUD, atribuirTecnico, avaliar, getHistorico, getAnexos
- Equipamentos service: CRUD, duplicidade
- RolesGuard: admin bypass, role check, permission check, inativo, não autenticado
- JwtAuthGuard: token válido/inválido/expirado, público
- TransformInterceptor: resposta padrão, paginação, null
- HealthController: ok, erro DB
- MonitoringService: latência normal/alta, DB indisponível

#### Frontend (22 testes)
- usePermission hook: todas roles, hasRole, hasPermission, can()
- cn utils: merge, conflitos, falsy
- error-capture: addLog, getClientLogs, limite 100, clear, flush
- api: getBaseUrl relativa/absoluta/default

### Comportamentos Conhecidos

- TanStack React Start SSR requer `addEventListener` polyfill em Node.js (corrigido)
- E-mail de recuperação de senha não é enviado — devToken retornado em development
- Deploy Docker requer servidor-alvo com Docker Engine
- HTTPS requer domínio configurado e portas 80/443

---

## Histórico de Versões

| Versão | Data | Descrição |
|---|---|---|
| v1.0.0 | 2026-06-22 | Primeira versão homologada |
