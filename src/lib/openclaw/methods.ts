/**
 * Catálogo de métodos do Gateway OpenClaw — Step 4.1
 *
 * Define os tipos de params e retorno de cada chamada RPC,
 * além dos timeouts adaptativos por método.
 */

import type { CalendarEvent, LattesSuggestion } from '../../types/openclaw';

// ── Params ────────────────────────────────────────────────────────────────────

export interface LattesDiffParams {
  /** LattesToken.hash — nunca logado ou exposto na UI */
  token: string;
  events: CalendarEvent[];
}

export interface LattesSubmitParams {
  token: string;
  approved_ids: string[];
}

export interface CalendarSyncParams {
  source: 'google' | 'ical';
}

export interface CalendarListParams {
  limit: number;
}

// ── Retornos ──────────────────────────────────────────────────────────────────

export interface LattesDiffResult {
  suggestions: LattesSuggestion[];
  timestamp: string; // ISO 8601
}

export interface LattesSubmitResult {
  submitted: number;
  failed: number;
}

export interface CalendarSyncResult {
  synced: number;
}

export interface CalendarListResult {
  events: CalendarEvent[];
}

// ── Timeouts adaptativos por método (ms) ──────────────────────────────────────

export const METHOD_TIMEOUTS: Record<string, number> = {
  'lattes.diff':   60_000, // IA pode levar até 60s
  'lattes.submit': 30_000,
  'calendar.sync': 30_000,
  'calendar.list': 10_000,
};
