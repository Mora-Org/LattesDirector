/**
 * OpenClaw Gateway Client — Step 4.1 (Protocolo Real)
 *
 * Protocolo: WebSocket, text frames JSON, porta 18789.
 *
 * Handshake de 3 vias:
 *   1. Server → {type:"event", event:"connect.challenge", payload:{nonce, ts}}
 *   2. Client → {type:"req", id, method:"connect", params:{nonce, signature, deviceId, role, scopes}}
 *      signature = SHA256(nonce + VITE_OPENCLAW_GATEWAY_TOKEN)
 *   3. Server → {type:"res", id, ok:true, payload:{protocolVersion, auth:{deviceToken}}}
 *
 * Chamadas genéricas pós-auth:
 *   client.call<T>('method.name', params, timeoutMs) → Promise<T>
 *
 * O token Lattes nunca é logado, serializado para disco ou exposto em window.
 */

import type { DiffPayload, LattesToken } from '../../types/openclaw';
import { METHOD_TIMEOUTS } from './methods';

const DEFAULT_URL            = 'ws://localhost:18789';
const RECONNECT_DELAY_MS     = 3_000;
const MAX_RECONNECT_ATTEMPTS = 5;
const DEFAULT_TIMEOUT_MS     = 30_000;

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'reconnecting';

type PendingRequest = {
  resolve: (v: unknown) => void;
  reject:  (e: Error)   => void;
  timer:   ReturnType<typeof setTimeout>;
};

/** Erro estruturado retornado pelo gateway */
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

export class OpenClawClient {
  private ws: WebSocket | null = null;
  private url: string;
  private token: LattesToken | null = null;
  private deviceToken: string | null = null;

  private onDiffHandler:   ((payload: DiffPayload) => void) | null = null;
  private onErrorHandler:  ((error: Event) => void)         | null = null;
  private onStatusHandler: ((status: ConnectionStatus) => void) | null = null;

  /** Requisições RPC aguardando resposta: id → resolver */
  private pendingRequests = new Map<string, PendingRequest>();

  /** ID da requisição de handshake connect, para distinguir da fila RPC */
  private connectRequestId: string | null = null;
  private connectResolve: (() => void)        | null = null;
  private connectReject:  ((e: Error) => void) | null = null;

  private reconnectAttempts = 0;
  private intentionalClose  = false;

  constructor(url: string = DEFAULT_URL) {
    this.url = url;
  }

  get isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  // ── Conexão ───────────────────────────────────────────────────────────────

  connect(token: LattesToken): Promise<void> {
    this.token = token;
    this.intentionalClose = false;
    return this._open();
  }

  private _open(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.isConnected) { resolve(); return; }

      this.connectResolve = resolve;
      this.connectReject  = reject;

      this._setStatus('connecting');
      this.ws = new WebSocket(this.url);

      this.ws.onopen = () => {
        this.reconnectAttempts = 0;
        // Aguarda o challenge do servidor — handshake via _handleEvent
      };

      this.ws.onmessage = (event: MessageEvent<string>) => {
        this._handleMessage(event.data);
      };

      this.ws.onerror = (event) => {
        this.onErrorHandler?.(event);
        const err = new Error('OpenClaw: falha na conexão WebSocket');
        this._rejectConnect(err);
      };

      this.ws.onclose = () => {
        this.ws = null;
        this._rejectAllPending('OpenClaw: conexão encerrada');
        this._setStatus('disconnected');

        if (!this.intentionalClose && this.token) {
          this._scheduleReconnect();
        }
      };
    });
  }

  // ── Handshake ─────────────────────────────────────────────────────────────

  private async _respondToChallenge(nonce: string): Promise<void> {
    const secret   = (import.meta.env.VITE_OPENCLAW_GATEWAY_TOKEN as string) ?? '';
    const signature = await _sha256(nonce + secret);
    const deviceId  = await _sha256(navigator.userAgent + location.hostname);

    const id = crypto.randomUUID();
    this.connectRequestId = id;

    this.ws?.send(JSON.stringify({
      type:   'req',
      id,
      method: 'connect',
      params: {
        nonce,
        signature,
        deviceId,
        role:   'client',
        scopes: ['lattes.diff', 'lattes.submit', 'calendar.sync', 'calendar.list'],
      },
    }));
  }

  // ── Roteamento de mensagens ────────────────────────────────────────────────

  private _handleMessage(data: string): void {
    try {
      const msg = JSON.parse(data) as {
        type:     string;
        id?:      string;
        ok?:      boolean;
        event?:   string;
        payload?: unknown;
        error?:   { code: string; message: string; data?: unknown };
      };

      switch (msg.type) {
        case 'event':
          this._handleEvent(msg.event ?? '', msg.payload);
          break;
        case 'res':
          this._handleResponse(
            msg.id ?? '',
            msg.ok ?? false,
            msg.payload,
            msg.error,
          );
          break;
        default:
          break;
      }
    } catch {
      // Frame malformado — ignorar silenciosamente
    }
  }

  private _handleEvent(event: string, payload: unknown): void {
    if (event === 'connect.challenge') {
      const { nonce } = payload as { nonce: string; ts: number };
      this._respondToChallenge(nonce).catch((err) => {
        this._rejectConnect(err instanceof Error ? err : new Error(String(err)));
      });
      return;
    }

    // Push proativo do agente (ex: diff.proposal) — injeta no handler se tiver suggestions
    if (
      payload !== null &&
      typeof payload === 'object' &&
      'suggestions' in payload
    ) {
      this.onDiffHandler?.(payload as DiffPayload);
    }
  }

  private _handleResponse(
    id:      string,
    ok:      boolean,
    payload: unknown,
    error?:  { code: string; message: string; data?: unknown },
  ): void {
    // Resposta ao handshake connect
    if (id === this.connectRequestId) {
      this.connectRequestId = null;
      if (ok) {
        const resp = payload as { auth?: { deviceToken?: string } };
        this.deviceToken = resp?.auth?.deviceToken ?? null;
        this._setStatus('connected');
        this.connectResolve?.();
      } else {
        this._rejectConnect(
          error
            ? new OpenClawError(error.code, error.message, error.data)
            : new Error('OpenClaw: falha no handshake'),
        );
      }
      this.connectResolve = null;
      this.connectReject  = null;
      return;
    }

    // Resposta a uma chamada RPC regular
    const pending = this.pendingRequests.get(id);
    if (!pending) return;

    clearTimeout(pending.timer);
    this.pendingRequests.delete(id);

    if (ok) {
      pending.resolve(payload);
    } else {
      pending.reject(
        error
          ? new OpenClawError(error.code, error.message, error.data)
          : new Error('OpenClaw: erro desconhecido'),
      );
    }
  }

  // ── API pública ───────────────────────────────────────────────────────────

  /**
   * Chamada RPC genérica ao gateway OpenClaw.
   * Usa timeouts adaptativos definidos em METHOD_TIMEOUTS.
   */
  call<T>(method: string, params: unknown = {}): Promise<T> {
    const timeoutMs = METHOD_TIMEOUTS[method] ?? DEFAULT_TIMEOUT_MS;

    return new Promise<T>((resolve, reject) => {
      if (!this.isConnected) {
        reject(new Error('OpenClaw: não conectado'));
        return;
      }

      const id = crypto.randomUUID();

      const timer = setTimeout(() => {
        if (this.pendingRequests.has(id)) {
          this.pendingRequests.delete(id);
          reject(new Error(`OpenClaw: timeout em '${method}' (${timeoutMs}ms)`));
        }
      }, timeoutMs);

      this.pendingRequests.set(id, {
        resolve: resolve as (v: unknown) => void,
        reject,
        timer,
      });

      this.ws!.send(JSON.stringify({ type: 'req', id, method, params }));
    });
  }

  onDiff(handler: (payload: DiffPayload) => void):       void { this.onDiffHandler   = handler; }
  onError(handler: (error: Event) => void):              void { this.onErrorHandler  = handler; }
  onStatus(handler: (status: ConnectionStatus) => void): void { this.onStatusHandler = handler; }

  disconnect(): void {
    this.intentionalClose = true;
    this.ws?.close();
    this.ws          = null;
    this.token       = null;
    this.deviceToken = null;
  }

  // ── Helpers privados ──────────────────────────────────────────────────────

  private _rejectConnect(err: Error): void {
    this.connectReject?.(err);
    this.connectResolve = null;
    this.connectReject  = null;
  }

  private _setStatus(status: ConnectionStatus): void {
    this.onStatusHandler?.(status);
  }

  private _rejectAllPending(reason: string): void {
    this.pendingRequests.forEach(({ reject: rej, timer }) => {
      clearTimeout(timer);
      rej(new Error(reason));
    });
    this.pendingRequests.clear();
  }

  private _scheduleReconnect(): void {
    if (this.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
      this._setStatus('disconnected');
      return;
    }

    this.reconnectAttempts++;
    this._setStatus('reconnecting');

    const delay = RECONNECT_DELAY_MS * this.reconnectAttempts;
    setTimeout(() => {
      if (!this.intentionalClose && this.token) {
        this._open().catch(() => { /* próxima tentativa via onclose */ });
      }
    }, delay);
  }
}

// ── Singleton ─────────────────────────────────────────────────────────────────

let _instance: OpenClawClient | null = null;

export function getOpenClawClient(url?: string): OpenClawClient {
  if (!_instance) _instance = new OpenClawClient(url);
  return _instance;
}

// ── Util ──────────────────────────────────────────────────────────────────────

async function _sha256(input: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
