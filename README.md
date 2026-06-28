# LattesDirector

> Um produto [Mora](./manifesto.md) — software com intenção.

Aplicativo desktop/mobile nativo (Tauri v2) que conecta sua agenda de eventos ao seu currículo Lattes via IA local (OpenClaw). O LattesDirector monitora diferenças entre o que aconteceu na sua agenda e o que está registrado no Lattes, e propõe as atualizações para você aprovar — sem burocracia manual.

## Stack

| Camada | Tecnologia |
|---|---|
| Shell nativo | Tauri v2 (Rust) |
| Frontend | React 19 + TypeScript |
| Build | Vite 8 |
| Estilo | TailwindCSS v3 + Framer Motion |
| Estado global | Zustand |
| Roteamento | React Router DOM v6 |
| IA local | OpenClaw Gateway (`ws://127.0.0.1:18789`) |
| Modelo IA | Gemma 3 4B local via Ollama (substituível) |
| Autenticação | Gov.br via InAppBrowser isolado |

## Pré-requisitos

### 1. OpenClaw + Ollama (motor de IA local)

```bash
# Instalar Ollama: https://ollama.com/download
ollama pull gemma3:4b

# Instalar OpenClaw (PowerShell no Windows)
iwr -useb https://openclaw.ai/install.ps1 | iex
openclaw onboard --install-daemon   # escolher Ollama + gemma3:4b
openclaw gateway start
openclaw gateway status              # validar: porta 18789, RPC probe ok
```

### 2. Variáveis de ambiente

Crie `.env.local` na raiz com o token gerado pelo onboard do OpenClaw:

```
VITE_OPENCLAW_GATEWAY_TOKEN=<token-do-gateway>
```

Para recuperar o token: `openclaw config get gateway.auth.token`.

## Rodar em desenvolvimento

```bash
npm install
npm run dev          # frontend em http://localhost:1420
```

```bash
npx tauri dev        # janela nativa (requer src-tauri configurado — Step 1.2)
```

## Rodar testes

```bash
npm run test:unit                # Vitest (28 testes)
npx playwright test              # E2E (requer dev server rodando)
python -m pytest tests/security  # Red Team
```

## Estrutura do Projeto

```
src/
  components/
    layout/          # AppLayout — glassmorphism + Framer Motion
    auth/            # GovBrWebView — InAppBrowser isolado
    ui/              # Primitivos reutilizáveis
  hooks/             # useWindow (Tauri), useLattesStore (Zustand)
  lib/openclaw/      # SDK cliente do agente OpenClaw
  pages/             # ConfigPage, DiffDashboard
  store/             # Zustand slices
  types/             # Contratos TypeScript (openclaw.d.ts)
src-tauri/           # Handlers Rust + manifest Tauri v2
tests/
  e2e/               # Playwright/TestSprite — routing e janela
  security/          # Red Teaming — vazamento de token Lattes
  unit/components/   # Testes unitários de componentes
```

## Documentação interna

| Arquivo | Propósito |
|---|---|
| [CLAUDE.md](./CLAUDE.md) | Instruções para o Programador (Claude) |
| [agents.md](./agents.md) | Papéis e protocolo da equipe de IAs |
| [plano_atual.md](./plano_atual.md) | Plano de execução ativo (vivo) |
| [.speckit](./.speckit) | DNA técnico e estado central da aplicação |
| [ai_context_director.md](./ai_context_director.md) | Mentalidade e protocolo do Diretor |
| [manifesto.md](./manifesto.md) | Manifesto Mora |
| [bugfixes.md](./bugfixes.md) | Tracker de bugs ativos |
| [patch_notes.md](./patch_notes.md) | Histórico de versões |

## Licença

Open Source — [Mora](./manifesto.md). Construído com intenção.
