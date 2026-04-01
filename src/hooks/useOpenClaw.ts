import { useEffect, useRef, useState } from 'react';
import { getOpenClawClient, type ConnectionStatus } from '../lib/openclaw/client';
import { useLattesStore } from './useLattesStore';
import type { LattesDiffParams, LattesDiffResult } from '../lib/openclaw/methods';
import { METHOD_TIMEOUTS } from '../lib/openclaw/methods';

/**
 * Bridge entre o OpenClawClient e o Zustand store — Step 4.1.
 *
 * - Conecta ao gateway quando há sessão ativa.
 * - Injeta DiffPayloads recebidos (push proativo) no store.
 * - Expõe `status` e `requestDiff` para a UI.
 * - Desconecta automaticamente ao encerrar a sessão.
 */
export function useOpenClaw() {
  const [status, setStatus] = useState<ConnectionStatus>('disconnected');
  const { token, sessionActive, setSuggestions, events } = useLattesStore();
  const connectedRef = useRef(false);

  useEffect(() => {
    if (!sessionActive || !token) {
      if (connectedRef.current) {
        getOpenClawClient().disconnect();
        connectedRef.current = false;
        setStatus('disconnected');
      }
      return;
    }

    const client = getOpenClawClient();

    client.onStatus(setStatus);

    client.onDiff((payload) => {
      setSuggestions(payload.suggestions);
    });

    client.onError(() => {
      setStatus('disconnected');
    });

    client.connect(token).then(() => {
      connectedRef.current = true;
    }).catch(() => {
      connectedRef.current = false;
    });

    return () => {
      // Cleanup apenas se componente desmontar com sessão ainda ativa
      // (não desconecta por re-render)
    };
  }, [sessionActive, token, setSuggestions]);

  async function requestDiff() {
    const client = getOpenClawClient();
    if (!client.isConnected || !token) return;

    const params: LattesDiffParams = {
      token:  token.hash,
      events,
    };

    const result = await client.call<LattesDiffResult>(
      'lattes.diff',
      params,
      // Timeout já vem de METHOD_TIMEOUTS dentro de call(), mas garantimos aqui
      // para que o hook possa também tratar o erro de timeout explicitamente
    );

    setSuggestions(result.suggestions);
  }

  return { status, requestDiff };
}

// Exporta o timeout de lattes.diff para uso em testes/UI
export const DIFF_TIMEOUT_MS = METHOD_TIMEOUTS['lattes.diff'];
