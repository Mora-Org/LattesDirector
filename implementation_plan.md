# Plano de Implementação: Part 4 - Expansão RPC & Protocolo Real

Este plano detalha a reestruturação do cliente de comunicação (`client.ts`) para suportar o protocolo real do OpenClaw Gateway (Porta 18789) e o sistema de chamadas nomescladas.

## User Review Required

> [!IMPORTANT]
> **Correção Crítica de Protocolo:**
> - **Porta Gateway:** 8080 → **18789**.
> - **Handshake de Autenticação:** Transição de login simples para **Challenge-Response** (Nonce assinado).
> - **Estrutura de Frames:** Migração para o padrão `{"type":"req", "method":"...", "params":{}}`.

> [!CAUTION]
> As chamadas de IA (`lattes.diff`) podem levar até 60s. O cliente deve suportar timeouts adaptativos por método.


## Proposed Changes

### [Componente] OpenClaw SDK & Tipagem
Reorganização do contrato de comunicação para suportar o ecossistema Mora.

#### [MODIFY] [openclaw.d.ts](file:///c:/Users/cesar/Documents/GitHub/LattesDirector/src/types/openclaw.d.ts)
- Adição de interfaces para as respostas de cada método.
- Definição do enum/type `OpenClawMethod`.

#### [MODIFY] [client.ts](file:///c:/Users/cesar/Documents/GitHub/LattesDirector/src/lib/openclaw/client.ts)
- Refatoração da classe `OpenClawClient` para substituir `requestDiff` por um método genérico `call<T>(method, params)`.
- **Auth Handshake (Real):** Implementação do fluxo `connect.challenge` -> `auth` -> `hello-ok` (deviceToken).
- **Frame Response (Real):** Checagem de `ok: boolean` em vez de `error: null`.
- Implementação de tratamento de erro padronizado (code, message, data).

#### [MODIFY] [useOpenClaw.ts](file:///c:/Users/cesar/Documents/GitHub/LattesDirector/src/hooks/useOpenClaw.ts)
- Atualização do hook para utilizar o novo método `client.call('lattes.diff', { ... })` no lugar do legados.


#### [NEW] [methods.ts](file:///c:/Users/cesar/Documents/GitHub/LattesDirector/src/lib/openclaw/methods.ts)
- Definição das assinaturas de métodos que o Programador (Claude) o Agente devem seguir:
    - `lattes.diff`: Extração de diferenças (Lattes vs Agenda).
    - `lattes.submit`: Gatilho de injeção de dados aprovados.
    - `calendar.sync`: Sincronização com provedores externos (Google/iCal).
    - `calendar.list`: Listagem local de eventos processados.

### [Componente] Integração com UI
#### [MODIFY] [DiffDashboard.tsx](file:///c:/Users/cesar/Documents/GitHub/LattesDirector/src/pages/DiffDashboard.tsx)
- Migração das chamadas legadas para o novo sistema `client.call('lattes.diff', { ... })`.

---

## Protocolo de Conexão (Real OpenClaw)

1.  **Handshake de Segurança (Challenge-Response):**
    *   **Agente (Push):** `{"type": "event", "event": "connect.challenge", "payload": {"nonce": "...", "ts": ...}}`
    *   **LattesDirector (Response):** `{"type": "auth", "nonce": "...", "signature": "SHA256(nonce + local_secret)"}`
        - O `local_secret` é derivado da variável de configuração `OPENCLAW_GATEWAY_TOKEN`.
    *   **Agente:** `{"type": "event", "event": "hello-ok", "payload": {"deviceToken": "..."}}`

2.  **Estrutura de Chamadas (Request):**
    ```json
    {
      "type": "req",
      "id": "uuid-v4",
      "method": "namespace.action",
      "params": { ... }
    }
    ```

3.  **Estrutura de Respostas (Response):**
    ```json
    {
      "type": "res",
      "id": "uuid-v4",
      "ok": true,
      "payload": { ... }
    }
    // Caso de erro:
    {
      "type": "res",
      "id": "uuid-v4",
      "ok": false,
      "error": { "code": 500, "message": "..." }
    }
    ```

---

## Catálogo de Métodos Especificados (Skill: `mora.lattes`)


| Método | Params | Descrição | Timeout |
| :--- | :--- | :--- | :--- |
| `lattes.diff` | `{ token, events }` | Retorna `LattesSuggestion[]` injetáveis. | 60s |
| `lattes.submit` | `{ token, approved_ids }` | Gatilho para preenchimento via `injector.ts`. | 30s |
| `calendar.sync` | `{ source: 'google' }` | Dispara o sync OAuth com o provedor. | 30s |
| `calendar.list` | `{ limit: 50 }` | Recupera eventos do buffer local do Agente. | 10s |

---

## Verification Plan

### Automated Tests
- `tests/unit/client_rpc.test.ts`: Mockar o WebSocket e verificar se as chamadas retornam as Promises corretas com os IDs de requisição batendo.

### Manual Verification
- O Diretor verificará no console do desenvolvedor as mensagens outgoing/incoming JSON.
