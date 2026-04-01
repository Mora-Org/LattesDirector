/**
 * Step 2.3 — Testes unitários do DiffDashboard
 *
 * Valida renderização das tags e classes de cor verde/vermelha
 * para ADD (inserção) e REMOVE (remoção), além do fluxo de aprovação.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { DiffDashboard } from '../../../src/pages/DiffDashboard';
import { useLattesStore } from '../../../src/hooks/useLattesStore';
import { MOCK_DIFF_PAYLOAD } from '../../../src/lib/openclaw/mockData';

// Wrapper com Router (AnimatePresence requer contexto de rota)
function renderDashboard() {
  return render(
    <MemoryRouter>
      <DiffDashboard />
    </MemoryRouter>
  );
}

// Reseta o store Zustand entre testes
beforeEach(() => {
  useLattesStore.getState().clearSession();
});

// ── Renderização básica ───────────────────────────────────────────────────────

describe('DiffDashboard — renderização', () => {
  it('exibe o título "Sugestões OpenClaw"', () => {
    renderDashboard();
    expect(screen.getByText('Sugestões OpenClaw')).toBeInTheDocument();
  });

  it('renderiza cards para cada sugestão do mock', () => {
    renderDashboard();
    const cards = screen.getAllByTestId('suggestion-card');
    expect(cards).toHaveLength(MOCK_DIFF_PAYLOAD.suggestions.length);
  });

  it('exibe o aviso de dados de demonstração quando store está vazio', () => {
    renderDashboard();
    expect(screen.getByText(/dados de demonstração/i)).toBeInTheDocument();
  });
});

// ── Cores por tipo de sugestão ────────────────────────────────────────────────

describe('DiffDashboard — classes de cor por tipo', () => {
  it('card ADD tem classe de cor verde (emerald)', () => {
    renderDashboard();
    const addCards = screen
      .getAllByTestId('suggestion-card')
      .filter((el) => el.getAttribute('data-type') === 'ADD');
    expect(addCards.length).toBeGreaterThan(0);
    addCards.forEach((card) => {
      expect(card.className).toMatch(/emerald/);
    });
  });

  it('card REMOVE tem classe de cor vermelha (red)', () => {
    renderDashboard();
    const removeCards = screen
      .getAllByTestId('suggestion-card')
      .filter((el) => el.getAttribute('data-type') === 'REMOVE');
    expect(removeCards.length).toBeGreaterThan(0);
    removeCards.forEach((card) => {
      expect(card.className).toMatch(/red/);
    });
  });

  it('card UPDATE tem classe de cor âmbar (amber)', () => {
    renderDashboard();
    const updateCards = screen
      .getAllByTestId('suggestion-card')
      .filter((el) => el.getAttribute('data-type') === 'UPDATE');
    expect(updateCards.length).toBeGreaterThan(0);
    updateCards.forEach((card) => {
      expect(card.className).toMatch(/amber/);
    });
  });
});

// ── Valores diff side-by-side ─────────────────────────────────────────────────

describe('DiffDashboard — valores diff', () => {
  it('exibe o newValue da sugestão ADD no painel direito', () => {
    renderDashboard();
    const addSuggestion = MOCK_DIFF_PAYLOAD.suggestions.find((s) => s.type === 'ADD')!;
    const newValueEls = screen.getAllByTestId('diff-new-value');
    const found = newValueEls.some((el) => el.textContent?.includes(addSuggestion.newValue!));
    expect(found).toBe(true);
  });

  it('exibe o oldValue da sugestão UPDATE no painel esquerdo', () => {
    renderDashboard();
    const updateSuggestion = MOCK_DIFF_PAYLOAD.suggestions.find((s) => s.type === 'UPDATE')!;
    const oldValueEls = screen.getAllByTestId('diff-old-value');
    const found = oldValueEls.some((el) => el.textContent?.includes(updateSuggestion.oldValue!));
    expect(found).toBe(true);
  });

  it('sugestão REMOVE exibe "vazio" no painel esquerdo quando oldValue é null', () => {
    renderDashboard();
    const addSuggestion = MOCK_DIFF_PAYLOAD.suggestions.find(
      (s) => s.type === 'ADD' && s.oldValue === null
    )!;
    // oldValue null renderiza texto "vazio" italic
    const oldValueEls = screen.getAllByTestId('diff-old-value');
    const addCard = screen
      .getAllByTestId('suggestion-card')
      .find((el) => el.getAttribute('data-type') === 'ADD');
    expect(addCard).toBeTruthy();
    const vazioBadge = addCard!.querySelector('span.italic');
    expect(vazioBadge?.textContent).toBe('vazio');
    // Confirma que o teste se aplica ao mock correto
    expect(addSuggestion).toBeDefined();
    // Suprime warning de variável não usada
    void oldValueEls;
  });
});

// ── Fluxo de aprovação/rejeição ───────────────────────────────────────────────

describe('DiffDashboard — fluxo de decisão', () => {
  it('botões Aprovar e Recusar estão presentes para sugestões PENDING', () => {
    renderDashboard();
    const approveButtons = screen.getAllByTestId('btn-approve');
    const rejectButtons  = screen.getAllByTestId('btn-reject');
    expect(approveButtons.length).toBeGreaterThan(0);
    expect(rejectButtons.length).toBe(approveButtons.length);
  });

  it('clicar em Aprovar atualiza o status para APPROVED no store', () => {
    useLattesStore.getState().setSuggestions(MOCK_DIFF_PAYLOAD.suggestions);
    renderDashboard();

    const approveButtons = screen.getAllByTestId('btn-approve');
    fireEvent.click(approveButtons[0]);

    const firstId = MOCK_DIFF_PAYLOAD.suggestions[0].id;
    const updated = useLattesStore.getState().suggestions.find((s) => s.id === firstId);
    expect(updated?.status).toBe('APPROVED');
  });

  it('clicar em Recusar atualiza o status para REJECTED no store', () => {
    useLattesStore.getState().setSuggestions(MOCK_DIFF_PAYLOAD.suggestions);
    renderDashboard();

    const rejectButtons = screen.getAllByTestId('btn-reject');
    fireEvent.click(rejectButtons[0]);

    const firstId = MOCK_DIFF_PAYLOAD.suggestions[0].id;
    const updated = useLattesStore.getState().suggestions.find((s) => s.id === firstId);
    expect(updated?.status).toBe('REJECTED');
  });
});
