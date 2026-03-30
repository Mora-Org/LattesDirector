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
