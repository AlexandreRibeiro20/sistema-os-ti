# Manual do Administrador — OS-TI Prefeitura Municipal

Este manual descreve as responsabilidades e operações disponíveis para o perfil **Administrador** no Sistema OS TI.

---

## 1. Acesso ao Sistema

1. Acesse a URL do sistema (ex: `https://os.prefeitura.gov.br`)
2. Insira seu e-mail e senha de administrador
3. Após login, você será direcionado ao **Dashboard**

> O Administrador tem acesso irrestrito a todas as funcionalidades do sistema.

---

## 2. Aprovação de Usuários

Quando servidores se cadastram via auto cadastro público (`/cadastro`), eles ficam com status **Pendente** e aguardam aprovação.

**Caminho:** Menu lateral → **Administração** → **Aprovação de Usuários**

### Filtros disponíveis
| Filtro | Descrição |
|---|---|
| Pendentes | Cadastros aguardando aprovação |
| Aprovados | Usuários ativos no sistema |
| Bloqueados | Usuários com acesso suspenso |
| Todos | Visão completa de todos os usuários |

### Ações disponíveis

#### Aprovar cadastro
1. Localize o usuário com status **Pendente**
2. Clique em **Aprovar**
3. Confirme a ação no modal
4. O usuário recebe status **Aprovado** e pode fazer login

#### Rejeitar cadastro
1. Localize o usuário com status **Pendente**
2. Clique em **Rejeitar**
3. Informe o **motivo da rejeição** (obrigatório)
4. Confirme — o usuário fica com status **Inativo/Rejeitado**

#### Bloquear usuário ativo
1. Localize o usuário com status **Aprovado**
2. Clique em **Bloquear**
3. Informe o **motivo do bloqueio** (obrigatório)
4. O usuário não conseguirá mais fazer login

#### Desbloquear usuário
1. Localize o usuário com status **Bloqueado**
2. Clique em **Desbloquear**
3. Confirme — o usuário volta ao status **Aprovado**

---

## 3. Gerenciamento de Usuários

**Caminho:** Menu lateral → **Configurações** → Aba **Usuários**

### Criar usuário manualmente
1. Clique em **Novo Usuário**
2. Preencha: Nome, E-mail, Matrícula, Cargo, Departamento, Role e Senha
3. Salve — o usuário criado pelo Admin já inicia como **Ativo**

### Editar usuário
1. Localize o usuário na lista
2. Clique no ícone de edição
3. Atualize os campos desejados e salve

### Ativar / Desativar usuário
- Clique no toggle de **Ativo/Inativo** na linha do usuário

### Resetar senha
1. Localize o usuário
2. Clique em **Resetar Senha**
3. Informe a nova senha (mínimo 8 caracteres, maiúscula, número, especial)

---

## 4. Gerenciamento de Roles (Perfis)

**Caminho:** Configurações → Aba **Roles**

O sistema possui 4 roles padrão:

| Role | Slug | Descrição |
|---|---|---|
| Administrador | `administrador` | Acesso total |
| Gestor | `gestor` | Gestão de chamados e relatórios |
| Técnico | `tecnico` | Atendimento de chamados |
| Usuário | `usuario` | Abertura de chamados |

- É possível criar roles personalizadas e atribuir permissões individuais
- Cada role pode ter qualquer combinação das permissões disponíveis

### Permissões do sistema
| Permissão | Descrição |
|---|---|
| `chamados:read` | Visualizar chamados |
| `chamados:create` | Abrir chamados |
| `chamados:update` | Editar chamados |
| `chamados:delete` | Excluir chamados |
| `chamados:assign` | Atribuir técnicos |
| `users:read` | Visualizar usuários |
| `users:manage` | Gerenciar usuários |
| `equipamentos:read` | Visualizar equipamentos |
| `equipamentos:manage` | Gerenciar equipamentos |
| `relatorios:read` | Acessar relatórios |
| `tecnicos:read` | Visualizar técnicos |

---

## 5. Gerenciamento de Departamentos

**Caminho:** Configurações → Aba **Departamentos**

- Criar, editar e desativar departamentos/secretarias
- Cada departamento pode ter uma **sigla** para identificação rápida
- Usuários são associados a um departamento durante o cadastro

---

## 6. Relatórios

**Caminho:** Menu lateral → **Relatórios**

Relatórios disponíveis:
- Chamados por período (diário, semanal, mensal)
- Chamados por status e prioridade
- Desempenho por técnico
- Chamados por departamento

Exportação disponível em **PDF** e **Excel**.

---

## 7. Limpeza do Banco (Preparação para Produção)

Para remover todos os dados de teste mantendo apenas o Admin, roles e departamentos:

```bash
cd "Sistema OS/BackEnd"
npx ts-node prisma/clean-production.ts
```

O script exibirá um relatório do que será removido e solicitará confirmação digitando `LIMPAR AMBIENTE`.

> ⚠️ Esta operação é **irreversível**. Faça um backup antes de executar.

---

## 8. Monitoramento

O sistema registra em **Audit Log** todas as ações administrativas:
- Aprovações, rejeições, bloqueios
- Criação e edição de usuários
- Mudanças de senha
- Login e logout

Os logs são acessíveis via endpoint `/api/v1/logs` (somente administrador).
