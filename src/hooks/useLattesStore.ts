import { create } from 'zustand';
import type {
  CalendarEvent,
  LattesSuggestion,
  LattesToken,
  SuggestionStatus,
} from '../types/openclaw';
import { secureGet, secureSet, secureRemove } from '../lib/secureStore';
import { getOpenClawClient } from '../lib/openclaw/client';
import { parseCalendarEvents } from '../lib/calendar/schema';
import type { CalendarListParams } from '../lib/openclaw/methods';

const TOKEN_KEY = 'lattes_token';

interface LattesState {
  // ── Estado ──────────────────────────────────────────────────────────────
  token: LattesToken | null;
  sessionActive: boolean;
  isInjecting: boolean;
  suggestions: LattesSuggestion[];
  events: CalendarEvent[];

  // ── Ações ────────────────────────────────────────────────────────────────
  setToken: (token: LattesToken) => void;
  setSuggestions: (suggestions: LattesSuggestion[]) => void;
  setEvents: (events: CalendarEvent[]) => void;
  updateStatus: (id: string, status: SuggestionStatus) => void;
  setIsInjecting: (value: boolean) => void;
  clearSession: () => void;
  /** Tenta restaurar o token do store persistente na inicialização do app. */
  restoreSession: () => Promise<void>;
  /** Busca eventos da agenda via skill mora-calendar e popula o store. */
  loadCalendarEvents: (limit?: number) => Promise<void>;
}

export const useLattesStore = create<LattesState>((set) => ({
  // valores iniciais
  token: null,
  sessionActive: false,
  isInjecting: false,
  suggestions: [],
  events: [],

  setToken: (token) => {
    // Persiste criptografado antes de atualizar o estado em RAM
    secureSet(TOKEN_KEY, token).catch(() => {
      // Falha silenciosa — token permanece em RAM mesmo sem persistência
    });
    set({ token, sessionActive: true });
  },

  setSuggestions: (suggestions) =>
    set({ suggestions }),

  setEvents: (events) =>
    set({ events }),

  updateStatus: (id, status) =>
    set((state) => ({
      suggestions: state.suggestions.map((s) =>
        s.id === id ? { ...s, status } : s
      ),
    })),

  setIsInjecting: (value) =>
    set({ isInjecting: value }),

  clearSession: () => {
    secureRemove(TOKEN_KEY).catch(() => {});
    set({
      token: null,
      sessionActive: false,
      isInjecting: false,
      suggestions: [],
    });
  },

  restoreSession: async () => {
    const stored = await secureGet<LattesToken>(TOKEN_KEY);
    if (!stored) return;
    // Descarta token expirado
    if (Date.now() > stored.expiresAt) {
      await secureRemove(TOKEN_KEY);
      return;
    }
    set({ token: stored, sessionActive: true });
  },

  loadCalendarEvents: async (limit = 50) => {
    const params: CalendarListParams = { limit };
    const raw = await getOpenClawClient().call<unknown>('calendar.list', params);
    // Zod filtra alucinações do agente; chaves extras / itens inválidos são descartados
    const events = parseCalendarEvents(raw);
    set({ events });
  },
}));
