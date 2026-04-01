# Tracker de Implementação e Arquitetura (LattesDirector)

> **Documento Vivo de Planejamento (Parts 1 & 2)**
> *Criado pela IA Arquiteta (Antigravity/Gemini) para execução do Programador (Claude) e QA (TestSprite).*

---

## Part 1: Tauri + Vite SPA Foundation & Test Base

**Objetivo:** Estabelecer a infraestrutura core nativa (Frontend Shell) com testes rigorosos, .speckit instanciado e as rotas/variáveis globais (Zustand) configuradas.

### Step 1.1: Inicialização e Dependências Críticas
- **Ação [Claude]:** 
  - `[MODIFY]` `package.json`: Corrigir `name` de "temp_dir" para "lattes-director". Instalar `zustand` e `react-router-dom`.
  - `[MODIFY]` `vite.config.ts`: Assegurar que os plugins e strict routes para Tauri estão exatos.
  - `[NEW]` `.speckit` (ou arquivo equivalente): Criar base documental de estado da aplicação (ex: "Variáveis de ambiente, Auth Token Location").
- **Critérios de Aceite:**
  - O projeto roda no `npm run dev` sem erros no console Typescript.
  - O `package.json` possui dependências declaradas e limpas.

### Step 1.2: Inicialização do Tauri e Hooks de Janela
- **Ação [Claude]:**
  - Rodar o scaffold do Tauri CLI (criando a pasta `[NEW] src-tauri/` e `[NEW] src-tauri/tauri.conf.json`).
  - `[NEW]` `src/hooks/useWindow.ts`: Interface tipada que acessa a API do `@tauri-apps/api/window` (ex: minimizar, centralizar).
- **Critérios de Aceite:**
  - O comando `tauri dev` sobe a janela nativa sem quebrar.
- **Ação [TestSprite]:**
  - Criar script Pytest/Playwright (ou Tauri WebDriver) garantindo que a janela Tauri é invocada com sucesso em ambiente local. Verifica ausência de memory leaks básicos.

### Step 1.3: Estruturação Visual (Router + Layout)
- **Ação [Claude]:**
  - `[NEW]` `src/components/layout/AppLayout.tsx`: Implementar o *Glassmorphism* com Framer Motion envolto no React Router.
  - `[NEW]` `src/pages/ConfigPage.tsx`: Tela de configuração.
- **Critérios de Aceite:**
  - Navegação entre rotas ocorre sem refrescar a janela (SPA).
  - Animação de `y: 20` para `y: 0` ocorre fluidamente.
- **Ação [TestSprite]:**
  - `[NEW]` `tests/e2e/routing.spec.ts`: Testar se as páginas montam e os IDs dos elementos âncora existem no DOM renderizado do Tauri.

---

## Part 2: Motor OpenClaw e Injeção Lattes (Red Teaming Focus)

**Objetivo:** Isolar e executar a sessão de WebView segrega do Gov.br sem vazar tokens para o sistema global. Instanciar o estado da IA OpenClaw.

### Step 2.1: Types e Store State (O Contrato)
- **Ação [Claude]:**
  - `[NEW]` `src/types/openclaw.d.ts`: 
    - `CalendarEvent`: `{ id, title, description, start, end, location }`.
    - `LattesSuggestion`: `{ id, type: 'ADD'|'REMOVE'|'UPDATE', field, oldValue, newValue, status: 'PENDING'|'APPROVED'|'REJECTED', sourceEventId }`.
    - `DiffPayload`: `{ suggestions: LattesSuggestion[], timestamp: string }`.
  - `[NEW]` `src/hooks/useLattesStore.ts` (Zustand): 
    - Estado: `token` (hash efêmero), `sessionActive` (bool), `isInjecting` (bool), `suggestions` (array), `events` (array).
    - Ações: `setToken`, `setSuggestions`, `updateStatus`, `clearSession`.
- **Critérios de Aceite:**
  - `npm run build` não reporta erros nos tipos.
  - Store injeta mock data e os tipos estão blindados contra `any`.
- **Atualização:**
  - `[MODIFY]` `.speckit`: Adicionar o schema do LattesToken: `{ "hash": string, "expiresAt": number }`.

### Step 2.2: O Motor InAppBrowser (Gov.br bypass)
- **Ação [Claude]:**
  - `[NEW]` `src/components/auth/GovBrWebView.tsx`: Componente que abre o iframe/webview isolado para o usuário realizar login.
  - `[NEW]` `src/lib/openclaw/client.ts`: Lógica de interceptação do tráfego local/cookies após o `Bem-vindo` do Lattes, guardando o hash no estado Zustand.
- **Critérios de Aceite:**
  - A janela embutida carrega `acesso.gov.br`.
  - Quando a URL destino muda para `lattes.cnpq.br/xyz`, o cookie de sessão é capturado via API `tauri/window/eval` ou bridge.
- **Ação Especial - [Red Teaming & Security]:**
  - `[NEW]` `tests/security/auth_leak.py`: Um script testador atua como invasor passivo, tentando ler a variável Zustand em tempo de execução via DevTools. Se for legível no objeto `window`, reprova. O token Lattes deve residir apenas na memória segura criptografada (ex: `tauri-plugin-store`).
  - *Bloqueio:* Este step NÃO AVANÇA sem o relatório de Red Teaming ser aprovado pelo Diretor.

### Step 2.3: Painel de Diffs e OpenClaw Payload
- **Ação [Claude]:**
  - `[NEW]` `src/pages/DiffDashboard.tsx`: Lê json mockado do OpenClaw e constrói visualização Paralela (Side-by-Side).
  - `[MODIFY]` `patch_notes.md` & `bugfixes.md`: Documentar sucessos e bugs resolvidos deste milestone crítico.
- **Critérios de Aceite:**
  - UI aprova ou recusa itens do calendário no layout Premium Glassmorphism.
- **Ação [TestSprite]:**
  - `[NEW]` `tests/unit/components/diff.test.tsx`: Validar renderização das tags e classes de cor verde/vermelha para inserção/remoção.

---

## Part 3: Real Integration, Security & Submission (O Núcleo)

**Objetivo:** Transição do mock para o real. Persistência criptografada do token e motor de injeção automática no Lattes.

### Step 3.1: Segurança e Persistência (Token Criptografado em Repouso)
- **Regra de Negócio (invariante):** O `LattesToken.hash` NUNCA é gravado em plain text no disco. O arquivo físico de persistência deve ser ilegível sem a chave de decodificação.
- **Ação [Claude]:**
  - Adotar `tauri-plugin-store` como mecanismo de persistência com o hash criptografado via AES-GCM (`crypto.subtle`) antes de escrever — chave derivada de identificador único da máquina.
  - `[NEW]` `src/lib/secureStore.ts`: Wrapper com `get(key)` / `set(key, value)` / `remove(key)` — toda I/O passa por aqui. Interface agnóstica ao plugin subjacente.
  - `[MODIFY]` `src/hooks/useLattesStore.ts`: `setToken` persiste via `secureStore`; na inicialização, tenta restaurar o token do store (se não expirado).
- **Critérios de Aceite:**
  - Token sobrevive ao recarregamento da aplicação (F5 ou reinício).
  - `tests/security/store_integrity.py`: lê o arquivo físico em disco e confirma que o hash raw NÃO está presente em plain text.
- **Nota de implementação:** Se `tauri-plugin-store` for trocado por `tauri-plugin-stronghold` ou outro mecanismo no futuro, apenas `src/lib/secureStore.ts` muda — o resto do codebase não é afetado.

### Step 3.2: OpenClaw Real Agent WebSocket
- **Ação [Claude]:**
  - `[MODIFY]` `src/lib/openclaw/client.ts`: Implementar handshake real em `ws://localhost:8080/openclaw`.
  - Processar eventos `DIFF_PROPOSAL` e injetar no store global.
- **Critérios de Aceite:**
  - Recebe dados em tempo real sem crash por timeout.
  - Heartbeat ativo visível nos logs de debug.

### Step 3.3: Lattes Injection (The Magic Fill)
- **Ação [Claude]:**
  - `[NEW]` `src/lib/openclaw/injector.ts`: Engine de automação para WebView.
  - `[MODIFY]` `src/pages/DiffDashboard.tsx`: Botão "Submeter ao Lattes" que dispara as aprovações pendentes.
- **Critérios de Aceite:**
  - Campos do Lattes (Ex: Título de Artigo) são preenchidos via bridge segura ao clicar em "Submeter".

---

## Part 4: Expansão RPC, Calendário & Polish Final

**Objetivo:** Transição do `OpenClawClient` para um sistema baseado em métodos (RPC) e integração real com Google/Apple Calendar.

### Step 4.1: Refatoração RPC (O Novo Contrato)
- **Ação [Claude]:**
  - `[MODIFY]` `src/types/openclaw.d.ts`: Tipagem `OpenClawRequest` e `OpenClawResponse` (com check de `ok: boolean`).
  - `[MODIFY]` `src/lib/openclaw/client.ts`: Porta 18789. Handshake de segurança `connect.challenge` com `OPENCLAW_GATEWAY_TOKEN`. Método genérico `call<T>`.
  - `[MODIFY]` `src/hooks/useOpenClaw.ts`: Migração para `client.call('lattes.diff', { ... })`.
- **Critérios de Aceite:**
  - Handshake de 3 vias (challenge/auth/hello-ok) completa com sucesso.
  - `lattes.diff` retorna dados via sistema RPC genérico.


### Step 4.2: Google Calendar Sync Engine
- **Ação [Claude]:**
  - Implementar o método `calendar.sync`.
  - OAuth2 real via Tauri Plugin (ou bridge segura) e captura de eventos da agenda.
- **Critérios de Aceite:**
  - Eventos reais aparecem no store após o sync.

### Step 4.3: Lattes Injection & Submission
- **Ação [Claude]:**
  - Implementar o método `lattes.submit`.
  - `[MODIFY]` `src/pages/DiffDashboard.tsx`: Botão "Submeter ao Lattes" dispara o preenchimento real.
- **Critérios de Aceite:**
  - Automação via WebView preenche os campos com os dados aprovados.

### Step 4.4: UX Polish & Build
- **Ação [Claude]:**
  - Toasts nativos e empacotamento final.
- **Critérios de Aceite:**
  - `npm run build` gera instalador funcional.

