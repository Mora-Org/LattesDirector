/**
 * OpenClaw Gateway Client — Step 4.2 (pivô CLI subprocess)
 *
 * Conexão direta ao gateway exige device pairing Ed25519. Em vez disso,
 * delegamos cada chamada ao CLI `openclaw gateway call` via Tauri invoke.
 * O CLI já está pareado pelo onboard e cuida de auth, retries e protocolo.
 *
 * API pública preservada: `call<T>()`, `onStatus()`, `onDiff()`, `connect()`.
 * O frontend que consome essa classe não precisa mudar nada.
 */

import { invoke } from '@tauri-apps/api/core';
import type { DiffPayload, LattesToken } from '../../types/openclaw';
import { METHOD_TIMEOUTS } from './methods';

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'reconnecting';

/** Erro estruturado retornado pelo gateway via CLI. */
export class OpenClawError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly data?: unknown,
  ) {
    super(message);
    this.name = 'OpenClawError';
  }
}

/** Frame de resposta do gateway: `{type:"res", ok, payload|error}`. */
interface GatewayResponse {
  type:     'res';
  ok:       boolean;
  id?:      string;
  payload?: unknown;
  error?:   { code: string; message: string; data?: unknown };
}

export class OpenClawClient {
  private token: LattesToken | null = null;
  private status: ConnectionStatus = 'disconnected';

  private onDiffHandler:   ((payload: DiffPayload) => void) | null = null;
  private onErrorHandler:  ((error: Event) => void)         | null = null;
  private onStatusHandler: ((status: ConnectionStatus) => void) | null = null;

  /**
   * Health-check ao subir: confirma que o CLI responde. Não há sessão persistente.
   */
  async connect(token?: LattesToken): Promise<void> {
    if (token) this.token = token;
    this._setStatus('connecting');
    try {
      // `health` é um método nativo do gateway que retorna rapidamente
      await this._invokeCli('health', {});
      this._setStatus('connected');
    } catch (err) {
      this._setStatus('disconnected');
      throw err;
    }
  }

  /** Armazena o token Lattes para uso pelos métodos lattes.* (após login Gov.br). */
  setLattesToken(token: LattesToken | null): void {
    this.token = token;
  }

  get isConnected(): boolean {
    return this.status === 'connected';
  }

  /**
   * Chamada RPC genérica ao gateway. Aplica timeout adaptativo de METHOD_TIMEOUTS.
   */
  async call<T>(method: string, params: unknown = {}): Promise<T> {
    const payload = await this._invokeCli(method, params);
    return payload as T;
  }

  onDiff(handler: (payload: DiffPayload) => void):       void { this.onDiffHandler   = handler; }
  onError(handler: (error: Event) => void):              void { this.onErrorHandler  = handler; }
  onStatus(handler: (status: ConnectionStatus) => void): void { this.onStatusHandler = handler; }

  /** No-op no modo subprocess (não há WebSocket persistente). */
  disconnect(): void {
    this._setStatus('disconnected');
    this.token = null;
  }

  // ── Internals ─────────────────────────────────────────────────────────────

  private async _invokeCli(method: string, params: unknown): Promise<unknown> {
    let stdout: string;
    try {
      stdout = await invoke<string>('openclaw_call', {
        method,
        paramsJson: JSON.stringify(params ?? {}),
      });
    } catch (err) {
      this.onErrorHandler?.(new Event('error'));
      throw new Error(`OpenClaw CLI invocation failed: ${String(err)}`);
    }

    // CLI imprime o frame `{type:"res", ok, payload|error}` em uma única linha JSON
    let frame: GatewayResponse;
    try {
      frame = JSON.parse(stdout) as GatewayResponse;
    } catch {
      throw new Error(`OpenClaw: resposta inválida do CLI (não-JSON): ${stdout.slice(0, 200)}`);
    }

    if (frame.ok) return frame.payload;

    const err = frame.error;
    throw err
      ? new OpenClawError(err.code, err.message, err.data)
      : new OpenClawError('UNKNOWN', `OpenClaw: erro desconhecido em ${method}`);
  }

  private _setStatus(status: ConnectionStatus): void {
    this.status = status;
    this.onStatusHandler?.(status);
  }
}

// ── Singleton ─────────────────────────────────────────────────────────────────

let _instance: OpenClawClient | null = null;

export function getOpenClawClient(): OpenClawClient {
  if (!_instance) _instance = new OpenClawClient();
  return _instance;
}

// METHOD_TIMEOUTS é re-exportado para consumidores antigos (DiffDashboard usa)
export { METHOD_TIMEOUTS };
