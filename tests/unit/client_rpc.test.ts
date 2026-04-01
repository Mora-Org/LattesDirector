/**
 * Testes unitários — OpenClawClient RPC (Step 4.1)
 *
 * Estratégia: mock do WebSocket via classe fake injetada em globalThis.
 * Cada teste controla o que o "servidor" envia e verifica o que o cliente manda.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { OpenClawClient, OpenClawError } from '../../src/lib/openclaw/client';

// ── Mock WebSocket ────────────────────────────────────────────────────────────

type WSListener = (event: { data: string }) => void;

class MockWebSocket {
  static instance: MockWebSocket | null = null;

  // Constantes estáticas que o client.ts acessa via WebSocket.OPEN
  static OPEN       = 1;
  static CONNECTING = 0;
  static CLOSING    = 2;
  static CLOSED     = 3;

  readyState = 1; // OPEN
  sent: string[] = [];

  onopen:    (() => void) | null = null;
  onmessage: WSListener   | null = null;
  onerror:   ((e: unknown) => void) | null = null;
  onclose:   ((e: { code: number; reason: string }) => void) | null = null;

  constructor() {
    MockWebSocket.instance = this;
  }

  send(data: string) {
    this.sent.push(data);
  }

  close() {
    this.readyState = 3;
  }

  /** Simula o servidor enviando um frame JSON */
  serverSend(payload: unknown) {
    this.onmessage?.({ data: JSON.stringify(payload) });
  }

  /** Dispara o onopen (conexão estabelecida) */
  open() {
    this.readyState = 1;
    this.onopen?.();
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function lastSent(ws: MockWebSocket): unknown {
  return JSON.parse(ws.sent[ws.sent.length - 1]);
}

/**
 * Conecta o cliente simulando o handshake completo de 3 vias.
 * Retorna a instância do MockWebSocket em uso.
 */
async function connectClient(client: OpenClawClient): Promise<MockWebSocket> {
  const connectPromise = client.connect({ hash: 'test-hash', expiresAt: Date.now() + 60_000 });

  const ws = MockWebSocket.instance!;
  ws.open();

  // 1. Servidor envia challenge
  ws.serverSend({
    type: 'event',
    event: 'connect.challenge',
    payload: { nonce: 'test-nonce-123', ts: Date.now() },
  });

  // Aguarda a resposta assíncrona do cliente (SHA256 é async)
  await vi.waitFor(() => ws.sent.length >= 1);

  // 2. Verificar que o cliente enviou o req de connect
  const connectReq = lastSent(ws) as {
    type: string; method: string; params: { nonce: string; signature: string };
  };
  expect(connectReq.type).toBe('req');
  expect(connectReq.method).toBe('connect');
  expect(connectReq.params.nonce).toBe('test-nonce-123');
  expect(connectReq.params.signature).toMatch(/^[0-9a-f]{64}$/); // SHA256 hex

  // 3. Servidor responde hello-ok
  const connectId = (lastSent(ws) as { id: string }).id;
  ws.serverSend({
    type: 'res',
    id: connectId,
    ok: true,
    payload: { protocolVersion: '1', auth: { deviceToken: 'dev-token-abc' } },
  });

  await connectPromise;
  return ws;
}

// ── Setup / Teardown ──────────────────────────────────────────────────────────

beforeEach(() => {
  MockWebSocket.instance = null;
  // Atribuição direta — vi.stubGlobal não garante aplicação no contexto do módulo jsdom
  (globalThis as Record<string, unknown>).WebSocket = MockWebSocket;
});

afterEach(() => {
  delete (globalThis as Record<string, unknown>).WebSocket;
  vi.clearAllTimers();
});

// ── Testes ────────────────────────────────────────────────────────────────────

describe('OpenClawClient — handshake', () => {
  it('completa o handshake de 3 vias e fica connected', async () => {
    const client = new OpenClawClient('ws://localhost:18789');
    const statuses: string[] = [];
    client.onStatus((s) => statuses.push(s));

    await connectClient(client);

    expect(client.isConnected).toBe(true);
    expect(statuses).toContain('connecting');
    expect(statuses).toContain('connected');
  });

  it('rejeita connect quando servidor responde ok:false', async () => {
    const client = new OpenClawClient('ws://localhost:18789');
    const connectPromise = client.connect({ hash: 'h', expiresAt: Date.now() + 60_000 });

    const ws = MockWebSocket.instance!;
    ws.open();

    ws.serverSend({
      type: 'event',
      event: 'connect.challenge',
      payload: { nonce: 'bad-nonce', ts: Date.now() },
    });

    await vi.waitFor(() => ws.sent.length >= 1);
    const connectId = (lastSent(ws) as { id: string }).id;

    ws.serverSend({
      type: 'res',
      id: connectId,
      ok: false,
      error: { code: 'AUTH_FAILED', message: 'Assinatura inválida' },
    });

    await expect(connectPromise).rejects.toThrow('Assinatura inválida');
  });
});

describe('OpenClawClient — call<T>', () => {
  it('envia req com type, id, method e params corretos', async () => {
    const client = new OpenClawClient('ws://localhost:18789');
    const ws = await connectClient(client);
    const sentBefore = ws.sent.length;

    client.call('lattes.diff', { token: 'tok', events: [] });

    const req = JSON.parse(ws.sent[sentBefore]) as {
      type: string; id: string; method: string; params: unknown;
    };
    expect(req.type).toBe('req');
    expect(req.method).toBe('lattes.diff');
    expect(typeof req.id).toBe('string');
    expect(req.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });

  it('resolve a Promise com o payload quando ok:true', async () => {
    const client = new OpenClawClient('ws://localhost:18789');
    const ws = await connectClient(client);
    const sentBefore = ws.sent.length;

    const callPromise = client.call<{ result: string }>('calendar.list', { limit: 10 });

    const req = JSON.parse(ws.sent[sentBefore]) as { id: string };
    ws.serverSend({ type: 'res', id: req.id, ok: true, payload: { result: 'ok' } });

    const result = await callPromise;
    expect(result).toEqual({ result: 'ok' });
  });

  it('rejeita a Promise com OpenClawError quando ok:false', async () => {
    const client = new OpenClawClient('ws://localhost:18789');
    const ws = await connectClient(client);
    const sentBefore = ws.sent.length;

    const callPromise = client.call('lattes.diff', {});
    const req = JSON.parse(ws.sent[sentBefore]) as { id: string };

    ws.serverSend({
      type: 'res',
      id: req.id,
      ok: false,
      error: { code: 'SKILL_ERROR', message: 'Skill não encontrada' },
    });

    await expect(callPromise).rejects.toBeInstanceOf(OpenClawError);
    await expect(callPromise).rejects.toMatchObject({ code: 'SKILL_ERROR' });
  });

  it('IDs de requisições distintas não se misturam', async () => {
    const client = new OpenClawClient('ws://localhost:18789');
    const ws = await connectClient(client);
    const sentBefore = ws.sent.length;

    const p1 = client.call<string>('calendar.list', { limit: 5 });
    const p2 = client.call<string>('calendar.list', { limit: 10 });

    const id1 = (JSON.parse(ws.sent[sentBefore])     as { id: string }).id;
    const id2 = (JSON.parse(ws.sent[sentBefore + 1]) as { id: string }).id;
    expect(id1).not.toBe(id2);

    // Responde na ordem inversa
    ws.serverSend({ type: 'res', id: id2, ok: true, payload: 'resp2' });
    ws.serverSend({ type: 'res', id: id1, ok: true, payload: 'resp1' });

    expect(await p1).toBe('resp1');
    expect(await p2).toBe('resp2');
  });

  it('não conecta — call rejeita imediatamente', () => {
    const client = new OpenClawClient('ws://localhost:18789');
    expect(client.call('lattes.diff', {})).rejects.toThrow('não conectado');
  });
});

describe('OpenClawClient — push proativo (evento do servidor)', () => {
  it('dispara onDiff ao receber evento com suggestions', async () => {
    const client = new OpenClawClient('ws://localhost:18789');
    const ws = await connectClient(client);

    const received: unknown[] = [];
    client.onDiff((p) => received.push(p));

    ws.serverSend({
      type: 'event',
      event: 'lattes.diff.proposal',
      payload: { suggestions: [{ id: '1' }], timestamp: '2026-01-01T00:00:00Z' },
    });

    expect(received).toHaveLength(1);
    expect((received[0] as { suggestions: unknown[] }).suggestions).toHaveLength(1);
  });
});
