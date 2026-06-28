import { useEffect, useState } from 'react';
import { getOpenClawClient, type ConnectionStatus } from '../lib/openclaw/client';
import { useLattesStore } from './useLattesStore';
import type { LattesDiffParams, LattesDiffResult } from '../lib/openclaw/methods';
import { METHOD_TIMEOUTS } from '../lib/openclaw/methods';

/**
 * Bridge entre o OpenClawClient e o Zustand store — Steps 4.1 e 4.2.
 *
 * - Conecta ao gateway na montagem do app (independe do login Gov.br).
 * - Sincroniza o token Lattes no client quando o usuário loga/desloga.
 * - Injeta DiffPayloads recebidos no store.
 * - Expõe `status` e `requestDiff` para a UI.
 */
export function useOpenClaw() {
  const [status, setStatus] = useState<ConnectionStatus>('disconnected');
  const { token, setSuggestions, events } = useLattesStore();

  // Conexão única ao montar — gateway token vem do env, não do Lattes
  useEffect(() => {
    const client = getOpenClawClient();
    client.onStatus(setStatus);
    client.onDiff((payload) => setSuggestions(payload.suggestions));
    client.onError(() => setStatus('disconnected'));

    client.connect().catch(() => { /* status já reflete */ });
    // Reuso do mesmo singleton entre renders/páginas — não desconecta no cleanup
  }, [setSuggestions]);

  // Sincroniza o token Lattes no client (sem reconectar)
  useEffect(() => {
    getOpenClawClient().setLattesToken(token);
  }, [token]);

  async function requestDiff() {
    const client = getOpenClawClient();
    if (!client.isConnected || !token) return;

    const params: LattesDiffParams = { token: token.hash, events };
    const result = await client.call<LattesDiffResult>('lattes.diff', params);
    setSuggestions(result.suggestions);
  }

  return { status, requestDiff };
}

export const DIFF_TIMEOUT_MS = METHOD_TIMEOUTS['lattes.diff'];
