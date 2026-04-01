/**
 * Contratos TypeScript — LattesDirector
 * Definidos pelo Arquiteto (Gemini) no Step 2.1.
 * Nenhum `any` permitido neste arquivo.
 */

/** Evento proveniente da agenda do usuário (Google Calendar, etc.) */
export interface CalendarEvent {
  id: string;
  title: string;
  description: string;
  start: string; // ISO 8601
  end: string;   // ISO 8601
  location: string;
}

/** Tipo de operação sugerida pelo OpenClaw sobre o Lattes */
export type SuggestionType = 'ADD' | 'REMOVE' | 'UPDATE';

/** Estado de decisão do usuário sobre uma sugestão */
export type SuggestionStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

/** Sugestão de atualização do Lattes gerada pelo OpenClaw */
export interface LattesSuggestion {
  id: string;
  type: SuggestionType;
  field: string;
  oldValue: string | null;
  newValue: string | null;
  status: SuggestionStatus;
  sourceEventId: string;
}

/** Payload entregue pelo OpenClaw com todas as sugestões do ciclo */
export interface DiffPayload {
  suggestions: LattesSuggestion[];
  timestamp: string; // ISO 8601
}

/** Token de sessão Lattes capturado após autenticação Gov.br */
export interface LattesToken {
  hash: string;
  expiresAt: number; // Unix timestamp (ms)
}

// ── Protocolo RPC OpenClaw Gateway (Step 4.1) ─────────────────────────────────

/** Métodos disponíveis no Gateway OpenClaw */
export type OpenClawMethod =
  | 'lattes.diff'
  | 'lattes.submit'
  | 'calendar.sync'
  | 'calendar.list';

/** Frame de requisição RPC enviado pelo cliente */
export interface OpenClawRequest<P = unknown> {
  type: 'req';
  id: string;
  method: OpenClawMethod | 'connect';
  params: P;
}

/** Frame de resposta RPC recebido do gateway */
export interface OpenClawResponse<T = unknown> {
  type: 'res';
  id: string;
  ok: boolean;
  payload?: T;
  error?: { code: string; message: string; data?: unknown };
}
