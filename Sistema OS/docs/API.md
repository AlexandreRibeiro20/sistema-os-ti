# API — Sistema OS-TI Prefeitura

## Base URL

```
https://seudominio.gov.br/api/v1
```

## Autenticação

### Login

```bash
curl -X POST https://seudominio.gov.br/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@prefeitura.gov.br","senha":"Admin@123"}'
```

Resposta:
```json
{
  "accessToken": "eyJhbGci...",
  "refreshToken": "dGhpcyBpcy...",
  "expiresIn": 900,
  "user": { "id": 1, "nome": "Administrador", "email": "admin@prefeitura.gov.br", "role": { "slug": "administrador" }, "permissions": ["*"] }
}
```

### Usar token

```
Authorization: Bearer eyJhbGci...
```

## Endpoints públicos

| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/auth/login` | Login |
| POST | `/auth/refresh` | Renovar token |
| POST | `/auth/forgot-password` | Solicitar reset |
| POST | `/auth/reset-password` | Resetar senha |
| GET | `/health` | Healthcheck do sistema |
| GET | `/monitoring/metrics` | Métricas operacionais |
| POST | `/logs/client` | Recebe logs do frontend |

## Endpoints protegidos

### Usuários
| Método | Rota | Permissão |
|--------|------|-----------|
| GET | `/users` | users:read |
| POST | `/users` | users:create |
| PATCH | `/users/:id` | users:update |
| DELETE | `/users/:id` | users:delete |

### Chamados
| Método | Rota | Permissão |
|--------|------|-----------|
| GET | `/chamados` | chamados:read |
| POST | `/chamados` | chamados:create |
| PATCH | `/chamados/:id` | chamados:update |
| DELETE | `/chamados/:id` | chamados:delete |
| GET | `/chamados/:id/historico` | chamados:read |
| GET | `/chamados/:id/anexos` | chamados:read |

### Equipamentos
| Método | Rota | Permissão |
|--------|------|-----------|
| GET | `/equipamentos` | equipamentos:read |
| POST | `/equipamentos` | equipamentos:create |
| PATCH | `/equipamentos/:id` | equipamentos:update |
| DELETE | `/equipamentos/:id` | equipamentos:delete |

### Relatórios
| Método | Rota | Permissão |
|--------|------|-----------|
| GET | `/relatorios` | relatorios:read |

### Dashboard
| Método | Rota | Permissão |
|--------|------|-----------|
| GET | `/dashboard/resumo` | dashboard:view |
| GET | `/dashboard/graficos` | dashboard:view |

### Uploads
| Método | Rota | Permissão |
|--------|------|-----------|
| POST | `/uploads/chamados` | chamados:create |
| POST | `/uploads/equipamentos` | equipamentos:manage |
| POST | `/uploads/avatar` | — |
| POST | `/uploads/chamado/:id` | chamados:update |
| DELETE | `/uploads/anexo/:id` | chamados:update |

### Logs de auditoria
| Método | Rota | Role |
|--------|------|------|
| GET | `/logs` | administrador |
| GET | `/logs/modulo/:modulo` | administrador, gestor |

### Perfil
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/auth/me` | Dados do usuário logado |
| POST | `/auth/logout` | Invalidar sessão |

## Paginação

Endpoints que retornam listas suportam:

```
?page=1&limit=20&search=termo&sortBy=createdAt&sortOrder=desc
```

Resposta paginada:
```json
{
  "data": [...],
  "meta": { "page": 1, "limit": 20, "total": 150, "totalPages": 8 }
}
```

## Códigos de erro

| Status | Significado |
|--------|-------------|
| 200 | Sucesso |
| 201 | Criado |
| 400 | Erro de validação |
| 401 | Não autenticado |
| 403 | Sem permissão |
| 404 | Não encontrado |
| 409 | Conflito (duplicado) |
| 429 | Rate limit excedido |
| 500 | Erro interno |
