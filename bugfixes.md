# Bugfixes Tracker

| ID | Issue | Causa Raiz | Solução (Claude/Arquitetura) | Status | Revisor |
|---|---|---|---|---|---|
| BUG-001 | Nome do package divergente (temp_dir) | Setup via alias de scaffolding não substituiu namespace | `package.json` → `name: "lattes-director"` + `npm install` | ✅ Resolvido | Claude |
| BUG-002 | Tela em branco — `border-border` class does not exist | `index.css` usa tokens shadcn-style mas `tailwind.config.js` não mapeava as CSS vars para o tema | Estender `theme.colors` no `tailwind.config.js` com todos os tokens HSL | ✅ Resolvido | Claude |
| BUG-003 | Playwright: teste de opacidade do header falha na 1ª tentativa (Step 1.2) | `beforeEach` aguarda `h1` mas `motion.header` tem animação separada (0.6s); teste lê opacidade antes de completar | Adicionado `waitForTimeout(800)` no teste específico | ✅ Resolvido | Claude |
| BUG-004 | Playwright: header ausente após refatoração Step 1.3 | `motion.header` foi substituído por `<nav>` no `AppLayout`; teste ainda procurava `header` | Seletor atualizado de `header` → `nav` no `window.spec.ts` | ✅ Resolvido | Claude |
| BUG-005 | Red Team: `cookieStore` e `oncontextrestored` detectados como vazamento de store | Chromium expõe APIs nativas com "store" e "context" no nome; regex de busca capturava falso positivo | Adicionada allowlist `BROWSER_NATIVE` no teste `test_zustand_store_not_exposed_globally` | ✅ Resolvido | Claude |
| BUG-006 | Red Team: hash de bundle Vite detectado como token no DOM | Hash SHA1 do fingerprint de asset aparecia no `page.content()` mesmo após strip de `src/href` | Substituída busca em HTML bruto por `document.body.innerText` (texto visível renderizado) | ✅ Resolvido | Claude |
