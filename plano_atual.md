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
  - `[NEW]` `src/types/openclaw.d.ts`: Interfaces `CalendarEvent`, `LattesSuggestion`, `DiffPayload`.
  - `[NEW]` `src/hooks/useLattesStore.ts` (Zustand): Estado gerenciando `token`, `sessionActive`, `isInjecting`.
- **Critérios de Aceite:**
  - Store injeta mock data e os tipos estão blindados contra `any`.
- **Atualização:**
  - `[MODIFY]` `.speckit`: Adicionar o schema do LattesToken.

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
