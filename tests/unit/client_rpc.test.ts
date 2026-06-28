/**
 * Testes unitários — OpenClawClient via CLI subprocess (Step 4.2 pivô)
 *
 * Estratégia: mock do `invoke` do @tauri-apps/api/core. Cada teste controla
 * o que o "CLI" devolve (string JSON) e verifica o comportamento do client.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { OpenClawClient, OpenClawError } from '../../src/lib/openclaw/client';

const invokeMock = vi.fn();
vi.mock('@tauri-apps/api/core', () => ({
  invoke: (...args: unknown[]) => invokeMock(...args),
}));

beforeEach(() => {
  invokeMock.mockReset();
});

// ── Helpers ───────────────────────────────────────────────────────────────────

function okFrame(payload: unknown): string {
  return JSON.stringify({ type: 'res', ok: true, payload });
}

function errFrame(code: string, message: string): string {
  return JSON.stringify({ type: 'res', ok: false, error: { code, message } });
}

// ── connect() ─────────────────────────────────────────────────────────────────

describe('OpenClawClient — connect (health-check)', () => {
  it('connect resolve quando health responde ok', async () => {
    invokeMock.mockResolvedValueOnce(okFrame({ status: 'ok' }));

    const client = new OpenClawClient();
    const statuses: string[] = [];
    client.onStatus((s) => statuses.push(s));

    await client.connect();

    expect(client.isConnected).toBe(true);
    expect(statuses).toContain('connecting');
    expect(statuses).toContain('connected');
    expect(invokeMock).toHaveBeenCalledWith(
      'openclaw_call',
      { method: 'health', paramsJson: '{}' },
    );
  });

  it('connect rejeita e marca disconnected quando CLI falha', async () => {
    invokeMock.mockRejectedValueOnce('CLI crashed');

    const client = new OpenClawClient();
    await expect(client.connect()).rejects.toThrow(/CLI invocation failed/);
    expect(client.isConnected).toBe(false);
  });
});

// ── call<T>() ─────────────────────────────────────────────────────────────────

describe('OpenClawClient — call<T>', () => {
  it('invoca openclaw_call com method + paramsJson corretos', async () => {
    invokeMock.mockResolvedValueOnce(okFrame({ events: [] }));

    const client = new OpenClawClient();
    await client.call('calendar.list', { limit: 10 });

    expect(invokeMock).toHaveBeenCalledWith(
      'openclaw_call',
      { method: 'calendar.list', paramsJson: '{"limit":10}' },
    );
  });

  it('resolve com o payload quando ok:true', async () => {
    invokeMock.mockResolvedValueOnce(okFrame({ result: 'ok', n: 42 }));

    const client = new OpenClawClient();
    const out = await client.call<{ result: string; n: number }>('any.method', {});
    expect(out).toEqual({ result: 'ok', n: 42 });
  });

  it('rejeita com OpenClawError preservando code quando ok:false', async () => {
    invokeMock.mockResolvedValueOnce(errFrame('SKILL_ERROR', 'Skill não encontrada'));

    const client = new OpenClawClient();
    const p = client.call('calendar.list', {});

    await expect(p).rejects.toBeInstanceOf(OpenClawError);
    await expect(p).rejects.toMatchObject({ code: 'SKILL_ERROR' });
  });

  it('rejeita quando CLI devolve algo que não é JSON', async () => {
    invokeMock.mockResolvedValueOnce('not even json');

    const client = new OpenClawClient();
    await expect(client.call('x', {})).rejects.toThrow(/resposta inválida do CLI/);
  });

  it('rejeita quando spawn do CLI falha (tauri invoke rejeita)', async () => {
    invokeMock.mockRejectedValueOnce(new Error('openclaw binary not found'));

    const client = new OpenClawClient();
    await expect(client.call('x', {})).rejects.toThrow(/CLI invocation failed/);
  });

  it('chama onError quando CLI falha', async () => {
    invokeMock.mockRejectedValueOnce('boom');

    const client = new OpenClawClient();
    const errors: Event[] = [];
    client.onError((e) => errors.push(e));

    await expect(client.call('x', {})).rejects.toThrow();
    expect(errors).toHaveLength(1);
  });

  it('serializa params nulo/undefined como "{}"', async () => {
    invokeMock.mockResolvedValueOnce(okFrame({}));

    const client = new OpenClawClient();
    await client.call('x', null);

    expect(invokeMock).toHaveBeenCalledWith(
      'openclaw_call',
      { method: 'x', paramsJson: '{}' },
    );
  });
});

// ── setLattesToken / disconnect ───────────────────────────────────────────────

describe('OpenClawClient — gerenciamento de token e estado', () => {
  it('setLattesToken não dispara chamada ao CLI', () => {
    const client = new OpenClawClient();
    client.setLattesToken({ hash: 'abc', expiresAt: Date.now() + 60_000 });
    expect(invokeMock).not.toHaveBeenCalled();
  });

  it('disconnect marca disconnected e limpa token', () => {
    const client = new OpenClawClient();
    const statuses: string[] = [];
    client.onStatus((s) => statuses.push(s));

    client.disconnect();
    expect(statuses).toContain('disconnected');
    expect(client.isConnected).toBe(false);
  });
});
