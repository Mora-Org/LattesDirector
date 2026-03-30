# Bugfixes Tracker

| ID | Issue | Causa Raiz | Solução (Claude/Arquitetura) | Status | Revisor |
|---|---|---|---|---|---|
| BUG-001 | Nome do package divergente (temp_dir) | Setup via alias de scaffolding não substituiu namespace | `package.json` → `name: "lattes-director"` + `npm install` | ✅ Resolvido | Claude |
| BUG-002 | Tela em branco — `border-border` class does not exist | `index.css` usa tokens shadcn-style mas `tailwind.config.js` não mapeava as CSS vars para o tema | Estender `theme.colors` no `tailwind.config.js` com todos os tokens HSL | ✅ Resolvido | Claude |
