/**
 * Catálogo de métodos do Gateway OpenClaw — Steps 4.1 e 4.2
 *
 * Define os tipos de params e retorno de cada chamada RPC,
 * além dos timeouts adaptativos por método.
 */

import type { CalendarEvent, LattesSuggestion } from '../../types/openclaw';

// ── Params: Lattes ────────────────────────────────────────────────────────────

export interface LattesDiffParams {
  /** LattesToken.hash — nunca logado ou exposto na UI */
  token: string;
  events: CalendarEvent[];
}

export interface LattesSubmitParams {
  token: string;
  approved_ids: string[];
}

// ── Params: Calendar (skill mora-calendar) ────────────────────────────────────

export interface CalendarSetCredentialsParams {
  clientId:     string;
  clientSecret: string; // Trafega uma vez, fica no gateway 0600
}

export interface CalendarExchangeCodeParams {
  code:        string;
  redirectUri: string; // ex: http://127.0.0.1:14300
}

export interface CalendarListParams {
  limit?:   number; // default 50
  timeMin?: string; // ISO 8601, default = agora
}

// ── Retornos ──────────────────────────────────────────────────────────────────

export interface LattesDiffResult {
  suggestions: LattesSuggestion[];
  timestamp: string;
}

export interface LattesSubmitResult {
  submitted: number;
  failed:    number;
}

export interface CalendarSetCredentialsResult {
  ok: true;
}

export interface CalendarExchangeCodeResult {
  ok: true;
}

export interface CalendarListResult {
  events: CalendarEvent[];
}

// ── Timeouts adaptativos por método (ms) ──────────────────────────────────────

export const METHOD_TIMEOUTS: Record<string, number> = {
  'lattes.diff':              60_000, // IA pode levar até 60s
  'lattes.submit':            30_000,
  'calendar.set-credentials':  5_000, // só escreve no disco
  'calendar.exchange-code':   15_000, // POST ao Google
  'calendar.list':            15_000, // refresh + GET
};
