# OS-TI Prefeitura Municipal — Sistema de Gerenciamento de Ordens de Serviço

Este é um monorepositório contendo o **Sistema de Ordem de Serviço de TI (OS-TI)** para a Prefeitura Municipal. Uma plataforma corporativa completa desenvolvida para automatizar a abertura, distribuição, atendimento e monitoramento de chamados de suporte técnico, além do controle de inventário de equipamentos de TI e dashboards gerenciais.

---

## 🛠️ Arquitetura e Tecnologias

O projeto é dividido em duas aplicações principais independentes e integradas:

```
├── Sistema OS/
│   ├── BackEnd/      # API REST construída com NestJS, Prisma ORM e MySQL
│   └── FrontEnd/     # Interface Single Page Application (SPA) com React, Vite e TypeScript
```

### 🖥️ BackEnd (NestJS)
* **Framework**: NestJS (arquitetura modular em TypeScript)
* **Banco de Dados**: MySQL gerenciado via **Prisma ORM**
* **Autenticação**: JWT (Access Token + Refresh Token com rotação de segurança)
* **Controle de Acesso**: RBAC (*Role-Based Access Control*) com permissões granulares por módulo
* **Real-time**: WebSockets (**Socket.io**) para notificações instantâneas e atualizações de chamados em tempo real
* **Documentação**: API interativa com **Swagger / OpenAPI**
* **Testes**: Unitários e de integração com **Jest**

### 🎨 FrontEnd (React)
* **Bundler & Tooling**: Vite + TypeScript
* **Interface**: Componentização avançada baseada em Tailwind CSS e Radix UI (estética premium baseada em Shadcn/ui)
* **Gerenciamento de Estado & Cache**: TanStack Query v5 (React Query)
* **Roteamento**: TanStack Router (roteamento tipado em arquivos)
* **Ícones & Feedbacks**: Lucide React + Sonner (toasts informativos)
* **Testes**: Testes de componentes com **Vitest**

---

## 🚀 Como Executar o Projeto Localmente

### 1. Pré-requisitos
* Node.js 20 ou superior
* MySQL rodando localmente (ex: via XAMPP, Laragon ou Docker)

### 2. Configurando o BackEnd
1. Acesse o diretório do BackEnd:
   ```bash
   cd "Sistema OS/BackEnd"
   ```
2. Instale as dependências:
   ```bash
   npm install
   ```
3. Crie o banco de dados MySQL chamado `os_ti_prefeitura` em seu gerenciador de banco de dados.
4. Crie o arquivo `.env` copiando o exemplo:
   ```bash
   cp .env.example .env
   ```
5. Configure a variável `DATABASE_URL` no `.env` com suas credenciais do MySQL:
   ```env
   DATABASE_URL="mysql://root:sua_senha@localhost:3306/os_ti_prefeitura"
   ```
6. Execute as migrations do Prisma para estruturar o banco e o Seed para carregar os dados padrão (perfis, permissões e usuário administrador):
   ```bash
   npx prisma migrate dev
   npm run prisma:seed
   ```
7. Inicie o servidor de desenvolvimento:
   ```bash
   npm run start:dev
   ```
   * *A API estará rodando em:* `http://localhost:3000/api/v1`
   * *Documentação Swagger disponível em:* `http://localhost:3000/docs`

### 3. Configurando o FrontEnd
1. Acesse o diretório do FrontEnd:
   ```bash
   cd "Sistema OS/FrontEnd"
   ```
2. Instale as dependências:
   ```bash
   npm install
   ```
3. Crie o arquivo `.env` copiando o exemplo:
   ```bash
   cp .env.example .env
   ```
4. Inicie o servidor de desenvolvimento do Vite:
   ```bash
   npm run dev
   ```
   * *O FrontEnd estará acessível em:* `http://localhost:5173`

---

## 🔑 Credenciais de Teste (Carregadas pelo Seed)

Para testar os diferentes fluxos de permissão e perfis de acesso, utilize os seguintes usuários de teste cadastrados pelo seed:

| Perfil | E-mail | Senha padrão | Permissões principais |
|---|---|---|---|
| **Administrador** | `admin@prefeitura.gov.br` | `Admin@123456` | Acesso total ao painel administrativo, gerenciamento de usuários, alteração de senhas, ativação/inativação de contas, relatórios. |
| **Técnico** | `tecnico@prefeitura.gov.br` | `Tecnico@123` | Atendimento de chamados atribuídos, alteração de status de chamados, visualização de equipamentos. |
| **Usuário Comum** | `usuario@prefeitura.gov.br` | `Usuario@123` | Abertura de chamados, visualização de seus próprios chamados solicitados. |

*Nota: Ao criar novas contas de usuário pelo painel administrativo, as senhas devem seguir a política de segurança do sistema: no mínimo 8 caracteres, contendo 1 letra maiúscula, 1 número e 1 caractere especial.*

---

## 🧪 Rodando Testes Automatizados

### BackEnd (Jest)
```bash
cd "Sistema OS/BackEnd"
npm run test        # Roda testes unitários
npm run test:cov    # Gera relatório de cobertura de testes
```

### FrontEnd (Vitest)
```bash
cd "Sistema OS/FrontEnd"
npm run test        # Executa testes de componentes
```

---

## 📝 Licença
Este projeto é de cunho demonstrativo e portfólio profissional. Fique à vontade para inspecionar o código, as boas práticas de desenvolvimento adotadas e a arquitetura enterprise aplicada.
