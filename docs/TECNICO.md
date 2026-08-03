# Manual do Técnico — OS-TI Prefeitura Municipal

Este manual descreve as funcionalidades disponíveis para o perfil **Técnico** de TI no Sistema OS TI.

---

## 1. Acesso ao Sistema

1. Acesse a URL do sistema
2. Insira seu e-mail e senha institucional
3. Você será direcionado ao **Dashboard** com seus chamados ativos

> Caso não tenha conta, solicite ao Administrador ou utilize o auto cadastro em `/cadastro` (aguarda aprovação).

---

## 2. Dashboard

O Dashboard exibe:
- **Chamados abertos** em sua fila
- **Chamados em andamento** atribuídos a você
- Gráficos de volume por período e prioridade
- **Chamados recentes** do sistema

O Dashboard atualiza automaticamente a cada 30 segundos.

---

## 3. Atendimento de Chamados

**Caminho:** Menu lateral → **Chamados**

### Visualizar chamados
- A lista exibe todos os chamados visíveis para o técnico
- Use os filtros de **Status**, **Prioridade** e **Busca** para localizar chamados
- Clique em um chamado para ver os **detalhes completos**

### Status dos chamados

| Status | Descrição |
|---|---|
| **Aberto** | Chamado recém-criado, aguardando atendimento |
| **Em Andamento** | Técnico assumiu e está trabalhando |
| **Pendente** | Aguardando resposta do usuário ou terceiros |
| **Resolvido** | Solução aplicada, aguardando confirmação |
| **Fechado** | Encerrado com confirmação |
| **Cancelado** | Cancelado pelo solicitante ou admin |

### Aceitar / Iniciar atendimento
1. Abra o chamado desejado (clique no título)
2. No modal de detalhes, clique em **Iniciar Atendimento**
3. O status muda para **Em Andamento** e o chamado fica na sua fila

### Adicionar comentários
1. No modal de detalhes do chamado, role até a seção de comentários
2. Digite a atualização no campo de texto
3. Você pode marcar como **comentário interno** (visível apenas para técnicos) ou público
4. Clique em **Enviar**

### Adicionar anexos
1. Na área de comentários ou no modal de edição, clique em **Anexar arquivo**
2. Formatos aceitos: JPG, PNG, WebP, PDF (máx. 10MB)
3. O anexo fica vinculado ao chamado e disponível para download

### Resolver chamado
1. Abra o chamado
2. Clique em **Editar** (ícone de lápis)
3. Mude o **Status** para **Resolvido**
4. Descreva a solução aplicada nos comentários
5. Salve

### Fechar chamado
1. Após confirmação do usuário solicitante
2. Mude o status para **Fechado**

---

## 4. Kanban

**Caminho:** Menu lateral → **Kanban**

O Kanban oferece uma visão em colunas dos chamados por status:
- Aberto → Em Andamento → Pendente → Resolvido

**Arrastar e soltar** um card entre colunas atualiza o status automaticamente.

**Filtros disponíveis:**
- Por técnico (mostrar apenas seus chamados ou de todos)
- Por prioridade (Baixa, Média, Alta, Crítica)
- Por departamento solicitante

---

## 5. Equipamentos

**Caminho:** Menu lateral → **Equipamentos**

### Visualizar inventário
- Lista completa de equipamentos de TI cadastrados
- Filtros por **tipo** (computador, monitor, impressora, etc.) e **status**
- Pesquisa por nome, número de série ou patrimônio

### Registrar novo equipamento
1. Clique em **+ Novo Equipamento**
2. Preencha os dados:
   - **Nome** e **Tipo**
   - **Número de Série** e **Número de Patrimônio**
   - **Fabricante** e **Modelo**
   - **Status** (Ativo, Em Manutenção, Inativo)
   - **Localização** (departamento)
   - **Data de Aquisição**
3. Opcionalmente, adicione uma foto ou documento (PDF)
4. Salve

### Registrar manutenção
1. Abra o equipamento
2. Clique em **Editar**
3. Mude o **Status** para **Em Manutenção**
4. Adicione observações sobre o problema
5. Salve

---

## 6. Notificações

O sino (🔔) no canto superior da tela exibe notificações em tempo real:
- Novo chamado aberto para você
- Chamado atribuído para você
- Comentário em chamado que você está atendendo

Clique em uma notificação para ser direcionado ao chamado correspondente.

**Gerenciar notificações:**
- Clique em **"Ver todas"** para acessar a central de notificações
- Você pode **marcar como lida** ou **excluir** individualmente ou em lote

---

## 7. Meu Perfil

**Caminho:** Avatar no canto superior direito → **Perfil**

Você pode atualizar:
- **Nome** e **Cargo**
- **Telefone** de contato
- **Foto de perfil** (avatar)
- **Senha** (exige confirmação da senha atual)
