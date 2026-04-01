# Patch Notes — LattesDirector (Mora)

> Histórico de versões e milestones entregues.

---

## v0.1.0-alpha — Scaffolding Foundation (Step 1.1)
**Data:** 2026-03-29

### Entregue
- Scaffold base: Tauri v2 + Vite 8 + React 19 + TypeScript
- TailwindCSS v3 + Framer Motion instalados e compilando
- `package.json` corrigido: `name` → `lattes-director`
- Dependências core adicionadas: `zustand`, `react-router-dom`
- Estrutura de pastas completa criada (`src/components`, `src/hooks`, `src/lib`, `src/pages`, `src/store`, `src/types`, `tests/`)
- Documentação interna: `README.md`, `agents.md`, `CLAUDE.md`, `.speckit` atualizados
- TypeScript: zero erros (`tsc --noEmit` limpo)
- BUG-001 resolvido (`temp_dir` → `lattes-director`)

## v0.1.1-alpha — Tauri Native Shell (Step 1.2)
**Data:** 2026-03-29

### Entregue
- `src-tauri/` scaffolado via Tauri CLI v2
- `tauri.conf.json`: identifier `com.lattesdirector.app`, devUrl `http://localhost:1420`, build/dev commands configurados
- `[NEW]` `src/hooks/useWindow.ts`: interface tipada para minimize, close, toggleMaximize, center com guard `isTauri`
- TypeScript: zero erros

## v0.1.2-alpha — SPA Router + AppLayout Glassmorphism (Step 1.3)
**Data:** 2026-03-30

### Entregue
- `[NEW]` `src/components/layout/AppLayout.tsx`: nav glassmorphism sticky, `AnimatePresence` por rota, `Outlet` SPA
- `[NEW]` `src/pages/HomePage.tsx`: conteúdo hero + manifesto extraído do App.tsx
- `[NEW]` `src/pages/ConfigPage.tsx`: tela de configuração (OpenClaw URL + Gov.br status)
- `[MODIFY]` `src/App.tsx`: apenas Routes, sem lógica de UI
- `[MODIFY]` `src/main.tsx`: `BrowserRouter` wrapping
- Animação `y: 20 → y: 0` por rota via `pageVariants` + `AnimatePresence mode="wait"`
- Navegação SPA sem reload confirmada

## v0.3.2-alpha — Lattes Injection Engine (Step 3.3)
**Data:** 2026-03-30

### Entregue
- `[NEW]` `src/lib/openclaw/injector.ts`: engine de auto-fill com `FIELD_SELECTORS` mapeando campos do Lattes para seletores CSS. Em Tauri: abre `WebviewWindow` em background, executa `eval` por campo aprovado, fecha ao concluir. Em dev browser: simula com delays.
- `[NEW]` `src/hooks/useInjector.ts`: hook que gerencia estados `idle | injecting | success | error`, progresso por campo e integração com Zustand (`updateStatus` reverte para PENDING em falha).
- `[MODIFY]` `src/pages/DiffDashboard.tsx`: painel "Submeter ao Lattes" com 4 estados visuais — barra de progresso animada durante injeção, badge de sucesso/erro com dismiss, botão habilitado apenas quando há aprovados.

## v0.3.1-alpha — OpenClaw WebSocket Real (Step 3.2)
**Data:** 2026-03-30

### Entregue
- `[MODIFY]` `src/lib/openclaw/client.ts`: heartbeat PING/PONG (20s), reconexão automática com backoff linear (5 tentativas), evento `DIFF_PROPOSAL` (push proativo), `ConnectionStatus` union type, cancelamento limpo de pending com timeout individual.
- `[NEW]` `src/hooks/useOpenClaw.ts`: bridge client ↔ store — conecta ao agente quando `sessionActive`, injeta `DiffPayload` no Zustand, expõe `status` e `requestDiff`.
- `[MODIFY]` `src/pages/DiffDashboard.tsx`: badge de conexão clicável com ícone por estado.

## v0.3.0-alpha — Persistência Criptografada (Step 3.1)
**Data:** 2026-03-30

### Entregue
- `[NEW]` `src/lib/secureStore.ts`: wrapper agnóstico de persistência — AES-GCM 256-bit via `crypto.subtle`, PBKDF2, blob `base64:base64` (iv:cipher). Em Tauri: `tauri-plugin-store`; em dev browser: `localStorage` com mesmo blob.
- `[MODIFY]` `src/hooks/useLattesStore.ts`: `setToken` persiste criptografado; `clearSession` remove do store; nova ação `restoreSession()` restaura token não-expirado no boot.
- `[MODIFY]` `src/main.tsx`: `restoreSession()` chamado antes de montar a UI.
- `[MODIFY]` `src-tauri/Cargo.toml` + `lib.rs`: `tauri-plugin-store` registrado no runtime Rust.
- **Red Teaming 3/3 APPROVED** (1 skip esperado — arquivo `.dat` só existe em `tauri dev`)
- Invariante arquitetural documentada no `.speckit`: "token nunca em plain text no disco"

---

## v0.2.0-alpha — Motor OpenClaw + Auth Gov.br (Part 2: Steps 2.1–2.3)
**Data:** 2026-03-30

### Entregue
- `[NEW]` `src/types/openclaw.d.ts`: contratos `CalendarEvent`, `LattesSuggestion`, `DiffPayload`, `LattesToken` + unions `SuggestionType`, `SuggestionStatus` — zero `any`
- `[NEW]` `src/hooks/useLattesStore.ts`: Zustand store tipado com 5 campos de estado e 6 ações
- `[NEW]` `src/components/auth/GovBrWebView.tsx`: InAppBrowser isolado via Tauri `WebviewWindow`, captura cookie Lattes via `eval`, token apenas em RAM
- `[NEW]` `src/lib/openclaw/client.ts`: WebSocket client singleton tipado com `connect`, `requestDiff`, `onDiff`, `disconnect`
- `[NEW]` `src/lib/openclaw/mockData.ts`: 4 sugestões mock (ADD, UPDATE, REMOVE, ADD) para dev sem agente ativo
- `[NEW]` `src/pages/DiffDashboard.tsx`: painel Side-by-Side com glassmorphism, aprovação/rejeição por item, contadores
- Rota `/diff` adicionada ao App.tsx e nav do AppLayout
- **Red Teaming 7/7 APPROVED** — token não vaza para `window`, `localStorage`, `sessionStorage`, `cookie` nem DOM
- `tsc --noEmit` zero erros em todos os steps
