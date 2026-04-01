import { useState, useCallback } from 'react';
import { injectApprovedSuggestions, type InjectionProgress } from '../lib/openclaw/injector';
import { useLattesStore } from './useLattesStore';

export type InjectorStatus = 'idle' | 'injecting' | 'success' | 'error';

/**
 * Hook que expõe o motor de injeção Lattes para a UI.
 * Gerencia estado de progresso e integra com o Zustand store.
 */
export function useInjector() {
  const [status, setStatus]       = useState<InjectorStatus>('idle');
  const [progress, setProgress]   = useState<InjectionProgress | null>(null);
  const [errorMsg, setErrorMsg]   = useState<string | null>(null);

  const { token, suggestions, setIsInjecting, updateStatus } = useLattesStore();

  const approvedCount = suggestions.filter((s) => s.status === 'APPROVED').length;
  const canSubmit     = approvedCount > 0 && !!token && status !== 'injecting';

  const submit = useCallback(async () => {
    if (!canSubmit || !token) return;

    setStatus('injecting');
    setIsInjecting(true);
    setErrorMsg(null);
    setProgress(null);

    try {
      const results = await injectApprovedSuggestions(
        suggestions,
        token,
        (prog) => setProgress({ ...prog }),
      );

      // Marca sugestões com sucesso como finalizadas no store
      results.forEach(({ suggestionId, success }) => {
        if (!success) {
          // Reverte aprovação se a injeção falhou — usuário decide novamente
          updateStatus(suggestionId, 'PENDING');
        }
      });

      const allOk = results.every((r) => r.success);
      setStatus(allOk ? 'success' : 'error');
      if (!allOk) {
        const failed = results.filter((r) => !r.success).length;
        setErrorMsg(`${failed} campo(s) não foram preenchidos. Tente novamente.`);
      }
    } catch (err) {
      setStatus('error');
      setErrorMsg(err instanceof Error ? err.message : 'Erro desconhecido na injeção');
    } finally {
      setIsInjecting(false);
    }
  }, [canSubmit, token, suggestions, setIsInjecting, updateStatus]);

  function reset() {
    setStatus('idle');
    setProgress(null);
    setErrorMsg(null);
  }

  return { status, progress, errorMsg, approvedCount, canSubmit, submit, reset };
}
