/**
 * Step 3.3 — Testes unitários do injector
 *
 * Valida a lógica do engine de auto-fill sem depender de Tauri ou DOM real.
 */

import { describe, it, expect, vi } from 'vitest';
import { injectApprovedSuggestions } from '../../../src/lib/openclaw/injector';
import type { LattesSuggestion, LattesToken } from '../../../src/types/openclaw';

const MOCK_TOKEN: LattesToken = {
  hash: 'test-hash-abc123',
  expiresAt: Date.now() + 3_600_000,
};

function makeSuggestion(overrides: Partial<LattesSuggestion> = {}): LattesSuggestion {
  return {
    id: crypto.randomUUID(),
    type: 'ADD',
    field: 'Título de Artigo',
    oldValue: null,
    newValue: 'Novo Artigo Teste',
    status: 'PENDING',
    sourceEventId: 'evt-001',
    ...overrides,
  };
}

// ── Filtragem por status ──────────────────────────────────────────────────────

describe('injectApprovedSuggestions — filtragem', () => {
  it('não injeta sugestões PENDING ou REJECTED', async () => {
    const suggestions = [
      makeSuggestion({ status: 'PENDING' }),
      makeSuggestion({ status: 'REJECTED' }),
    ];
    const onProgress = vi.fn();

    const results = await injectApprovedSuggestions(suggestions, MOCK_TOKEN, onProgress);

    expect(results).toHaveLength(0);
    // Progresso final chamado com done: true e lista vazia
    expect(onProgress).toHaveBeenCalledWith(expect.objectContaining({ done: true, total: 0 }));
  });

  it('injeta apenas sugestões APPROVED', async () => {
    const approved = makeSuggestion({ status: 'APPROVED' });
    const pending  = makeSuggestion({ status: 'PENDING' });
    const onProgress = vi.fn();

    const results = await injectApprovedSuggestions(
      [approved, pending],
      MOCK_TOKEN,
      onProgress,
    );

    expect(results).toHaveLength(1);
    expect(results[0].suggestionId).toBe(approved.id);
  });

  it('injeta múltiplas sugestões APPROVED', async () => {
    const suggestions = [
      makeSuggestion({ status: 'APPROVED', field: 'Título de Artigo' }),
      makeSuggestion({ status: 'APPROVED', field: 'Título de Palestra' }),
      makeSuggestion({ status: 'REJECTED' }),
    ];
    const onProgress = vi.fn();

    const results = await injectApprovedSuggestions(suggestions, MOCK_TOKEN, onProgress);

    expect(results).toHaveLength(2);
    expect(results.every((r) => r.success)).toBe(true);
  });
});

// ── Progresso ─────────────────────────────────────────────────────────────────

describe('injectApprovedSuggestions — progresso', () => {
  it('chama onProgress para cada sugestão + chamada final com done: true', async () => {
    const suggestions = [
      makeSuggestion({ status: 'APPROVED' }),
      makeSuggestion({ status: 'APPROVED' }),
    ];
    const onProgress = vi.fn();

    await injectApprovedSuggestions(suggestions, MOCK_TOKEN, onProgress);

    // 2 chamadas de progresso (uma por item) + 1 final (done: true)
    expect(onProgress).toHaveBeenCalledTimes(3);
    const lastCall = onProgress.mock.calls.at(-1)![0];
    expect(lastCall.done).toBe(true);
    expect(lastCall.results).toHaveLength(2);
  });

  it('progresso incrementa current a cada sugestão', async () => {
    const suggestions = [
      makeSuggestion({ status: 'APPROVED' }),
      makeSuggestion({ status: 'APPROVED' }),
      makeSuggestion({ status: 'APPROVED' }),
    ];
    const onProgress = vi.fn();

    await injectApprovedSuggestions(suggestions, MOCK_TOKEN, onProgress);

    const calls = onProgress.mock.calls.map((c) => c[0].current);
    expect(calls).toEqual([1, 2, 3, 3]); // 3 incrementos + 1 final
  });

  it('total no progresso reflete apenas os APPROVED', async () => {
    const suggestions = [
      makeSuggestion({ status: 'APPROVED' }),
      makeSuggestion({ status: 'PENDING' }),
      makeSuggestion({ status: 'REJECTED' }),
    ];
    const onProgress = vi.fn();

    await injectApprovedSuggestions(suggestions, MOCK_TOKEN, onProgress);

    const firstCall = onProgress.mock.calls[0][0];
    expect(firstCall.total).toBe(1);
  });
});

// ── Resultados ────────────────────────────────────────────────────────────────

describe('injectApprovedSuggestions — resultados', () => {
  it('retorna resultado com suggestionId correto', async () => {
    const s = makeSuggestion({ status: 'APPROVED' });
    const results = await injectApprovedSuggestions([s], MOCK_TOKEN, vi.fn());

    expect(results[0].suggestionId).toBe(s.id);
  });

  it('simulação retorna success: true para todos', async () => {
    const suggestions = Array.from({ length: 4 }, () =>
      makeSuggestion({ status: 'APPROVED' })
    );
    const results = await injectApprovedSuggestions(suggestions, MOCK_TOKEN, vi.fn());

    expect(results.every((r) => r.success)).toBe(true);
  });
});
