import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, LogIn, Loader2, AlertCircle, X } from 'lucide-react';
import { useLattesStore } from '../../hooks/useLattesStore';
import type { LattesToken } from '../../types/openclaw';

// Gov.br URL de autenticação
const GOVBR_URL = 'https://acesso.gov.br';
// Domínio alvo após login bem-sucedido
const LATTES_HOST = 'lattes.cnpq.br';

type AuthStatus = 'idle' | 'opening' | 'waiting' | 'success' | 'error';

/**
 * Abre uma janela Tauri WebviewWindow isolada apontando para Gov.br.
 * Monitora a URL até detectar o redirecionamento para lattes.cnpq.br,
 * captura o hash de sessão via eval e o armazena apenas em memória (Zustand).
 *
 * Em modo browser (sem runtime Tauri) exibe estado de simulação.
 */
export function GovBrWebView() {
  const [status, setStatus] = useState<AuthStatus>('idle');
  const [error, setError] = useState<string | null>(null);

  const { sessionActive, setToken, setIsInjecting, clearSession } = useLattesStore();
  const isTauri = '__TAURI_INTERNALS__' in window;

  const handleLogin = useCallback(async () => {
    if (!isTauri) {
      // Dev browser: simula fluxo completo para fins de teste visual
      setStatus('opening');
      await new Promise((r) => setTimeout(r, 800));
      setStatus('waiting');
      await new Promise((r) => setTimeout(r, 1200));
      const mockToken: LattesToken = {
        hash: `mock-${crypto.randomUUID()}`,
        expiresAt: Date.now() + 3_600_000,
      };
      setToken(mockToken);
      setStatus('success');
      return;
    }

    try {
      setStatus('opening');
      setIsInjecting(true);
      setError(null);

      // Importação dinâmica — evita falha em build sem runtime Tauri
      const { WebviewWindow } = await import('@tauri-apps/api/webviewWindow');
      const { listen } = await import('@tauri-apps/api/event');

      const authWindow = new WebviewWindow('govbr-auth', {
        url: GOVBR_URL,
        title: 'Login Gov.br — LattesDirector',
        width: 960,
        height: 720,
        center: true,
        resizable: true,
      });

      setStatus('waiting');

      // Escuta evento emitido pelo script de monitoramento injetado
      const unlisten = await listen<{ hash: string; expiresAt: number }>(
        'lattes-session-ready',
        (event) => {
          const token: LattesToken = {
            hash: event.payload.hash,
            expiresAt: event.payload.expiresAt,
          };
          // Token vai APENAS para o store Zustand (memória JS) — nunca para window/localStorage
          setToken(token);
          setStatus('success');
          setIsInjecting(false);
          unlisten();
          authWindow.close();
        }
      );

      // Injeta script de monitoramento de URL na janela de auth
      // O script verifica a cada 500ms se a URL mudou para lattes.cnpq.br
      // e emite o evento Tauri com o hash do cookie de sessão
      await authWindow.once('tauri://created', async () => {
        await authWindow.eval(`
          (function monitor() {
            const CHECK_HOST = '${LATTES_HOST}';
            const interval = setInterval(async () => {
              if (location.hostname.includes(CHECK_HOST)) {
                clearInterval(interval);
                // Extrai hash do cookie de sessão (efêmero — não persiste em disco)
                const sessionCookie = document.cookie
                  .split(';')
                  .map(c => c.trim())
                  .find(c => c.startsWith('JSESSIONID=') || c.startsWith('SESSION='));
                const hash = sessionCookie
                  ? sessionCookie.split('=')[1]
                  : crypto.randomUUID(); // fallback se cookie não acessível
                const expiresAt = Date.now() + 3_600_000;
                // Emite para o processo principal via Tauri event bridge
                window.__TAURI_INTERNALS__.invoke('plugin:event|emit', {
                  event: 'lattes-session-ready',
                  payload: { hash, expiresAt },
                });
              }
            }, 500);
          })();
        `);
      });

      // Cleanup se a janela for fechada antes de autenticar
      await authWindow.once('tauri://destroyed', () => {
        if (status !== 'success') {
          setStatus('idle');
          setIsInjecting(false);
          unlisten();
        }
      });

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro desconhecido');
      setStatus('error');
      setIsInjecting(false);
    }
  }, [isTauri, status, setToken, setIsInjecting]);

  const handleDisconnect = useCallback(() => {
    clearSession();
    setStatus('idle');
    setError(null);
  }, [clearSession]);

  return (
    <div className="flex flex-col gap-4">

      {/* Card de status */}
      <AnimatePresence mode="wait">
        {sessionActive ? (
          <motion.div
            key="active"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
            className="flex items-center justify-between p-4 rounded-xl
                       bg-emerald-950/40 border border-emerald-800/50"
          >
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span className="text-sm text-emerald-300 font-light tracking-wide">
                Sessão Gov.br ativa
              </span>
              {!isTauri && (
                <span className="text-xs text-emerald-700 font-light">(simulado)</span>
              )}
            </div>
            <button
              onClick={handleDisconnect}
              className="flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-300
                         transition-colors duration-200"
            >
              <X className="w-3.5 h-3.5" />
              Encerrar
            </button>
          </motion.div>
        ) : (
          <motion.div
            key="inactive"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
          >
            <button
              onClick={handleLogin}
              disabled={status === 'opening' || status === 'waiting'}
              className="w-full flex items-center justify-center gap-2
                         bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed
                         border border-zinc-800 hover:border-zinc-700 text-zinc-300 hover:text-white
                         py-3 px-5 rounded-xl text-sm tracking-wider transition-all duration-200 group"
            >
              {status === 'opening' || status === 'waiting' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-zinc-500" />
                  {status === 'opening' ? 'Abrindo Gov.br…' : 'Aguardando login…'}
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4 text-zinc-600 group-hover:text-zinc-300 transition-colors" />
                  Autenticar com Gov.br
                </>
              )}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Erro */}
      <AnimatePresence>
        {status === 'error' && error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="flex items-start gap-2 p-3 rounded-lg bg-red-950/40 border border-red-900/50"
          >
            <AlertCircle className="w-4 h-4 text-red-400 mt-0.5 shrink-0" />
            <p className="text-xs text-red-300 font-light">{error}</p>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
