/**
 * Orquestrador do fluxo OAuth do Google Calendar — Step 4.2
 *
 * Sequência:
 *   1. Frontend chama set-credentials enviando clientId + clientSecret à skill.
 *   2. Frontend monta a URL OAuth do Google e abre no navegador padrão.
 *   3. Tauri (Rust) sobe loopback HTTP em 127.0.0.1:14300, aguarda callback.
 *   4. Google redireciona com ?code=..., loopback captura e devolve ao frontend.
 *   5. Frontend chama exchange-code para a skill trocar code por refresh_token.
 *
 * Client Secret NUNCA fica persistido no frontend — só na skill (0600).
 */

import { invoke } from '@tauri-apps/api/core';
import { open as shellOpen } from '@tauri-apps/plugin-shell';
import { getOpenClawClient } from '../openclaw/client';
import type {
  CalendarSetCredentialsParams,
  CalendarSetCredentialsResult,
  CalendarExchangeCodeParams,
  CalendarExchangeCodeResult,
} from '../openclaw/methods';

export const REDIRECT_URI = 'http://127.0.0.1:14300';
const SCOPE = 'https://www.googleapis.com/auth/calendar.readonly';

/**
 * Monta a URL de autorização do Google.
 * Não inclui o Client Secret — apenas o Client ID público.
 */
export function buildAuthUrl(clientId: string): string {
  const params = new URLSearchParams({
    client_id:     clientId,
    redirect_uri:  REDIRECT_URI,
    response_type: 'code',
    scope:         SCOPE,
    access_type:   'offline',
    prompt:        'consent',
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

/**
 * Fluxo completo de conexão:
 *   1. envia credentials à skill (1x)
 *   2. abre browser + loopback
 *   3. envia code à skill para troca
 *
 * Retorna quando o refresh_token está persistido no gateway.
 */
export async function connectGoogleCalendar(
  clientId:     string,
  clientSecret: string,
): Promise<void> {
  const client = getOpenClawClient();

  // 1. Skill memoriza credenciais (clientSecret nunca mais sai do gateway)
  await client.call<CalendarSetCredentialsResult>(
    'calendar.set-credentials',
    { clientId, clientSecret } as CalendarSetCredentialsParams,
  );

  // 2. Loopback sobe ANTES de abrir o browser (evita race)
  const codePromise = invoke<string>('start_oauth_loopback');
  await shellOpen(buildAuthUrl(clientId));

  // Aguarda o usuário autorizar no browser
  const code = await codePromise;

  // 3. Skill troca code por refresh_token
  await client.call<CalendarExchangeCodeResult>(
    'calendar.exchange-code',
    { code, redirectUri: REDIRECT_URI } as CalendarExchangeCodeParams,
  );
}
