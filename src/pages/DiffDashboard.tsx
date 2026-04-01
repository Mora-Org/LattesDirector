import { type ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, XCircle, Clock, GitCompare, Inbox, Wifi, WifiOff, RefreshCw, Loader2, SendHorizonal, AlertCircle } from 'lucide-react';
import { useLattesStore } from '../hooks/useLattesStore';
import { useOpenClaw } from '../hooks/useOpenClaw';
import { useInjector } from '../hooks/useInjector';
import type { LattesSuggestion, SuggestionStatus, SuggestionType } from '../types/openclaw';
import type { ConnectionStatus } from '../lib/openclaw/client';
import { MOCK_DIFF_PAYLOAD } from '../lib/openclaw/mockData';

// ── Badge de status da conexão OpenClaw ───────────────────────────────────────

const STATUS_UI: Record<ConnectionStatus, { icon: ReactNode; label: string; color: string }> = {
  connected:    { icon: <Wifi className="w-3 h-3" />,                       label: 'OpenClaw conectado', color: 'text-emerald-400' },
  connecting:   { icon: <Loader2 className="w-3 h-3 animate-spin" />,        label: 'Conectando…',       color: 'text-zinc-400'    },
  reconnecting: { icon: <RefreshCw className="w-3 h-3 animate-spin" />,      label: 'Reconectando…',     color: 'text-amber-400'   },
  disconnected: { icon: <WifiOff className="w-3 h-3" />,                     label: 'Agente offline',    color: 'text-zinc-600'    },
};

// ── Helpers ───────────────────────────────────────────────────────────────────

const TYPE_META: Record<SuggestionType, { label: string; color: string; bg: string }> = {
  ADD:    { label: 'Adicionar', color: 'text-emerald-400', bg: 'bg-emerald-950/40 border-emerald-800/50' },
  REMOVE: { label: 'Remover',   color: 'text-red-400',     bg: 'bg-red-950/40 border-red-800/50' },
  UPDATE: { label: 'Atualizar', color: 'text-amber-400',   bg: 'bg-amber-950/40 border-amber-800/50' },
};

const STATUS_ICON: Record<SuggestionStatus, ReactNode> = {
  PENDING:  <Clock className="w-4 h-4 text-zinc-500" />,
  APPROVED: <CheckCircle className="w-4 h-4 text-emerald-400" />,
  REJECTED: <XCircle className="w-4 h-4 text-red-400" />,
};

// ── Componente de card individual ─────────────────────────────────────────────

function SuggestionCard({
  suggestion,
  onApprove,
  onReject,
}: {
  suggestion: LattesSuggestion;
  onApprove: () => void;
  onReject: () => void;
}) {
  const meta = TYPE_META[suggestion.type];
  const isPending = suggestion.status === 'PENDING';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className={`rounded-xl border p-5 flex flex-col gap-4 ${meta.bg} backdrop-blur-sm`}
      data-testid="suggestion-card"
      data-status={suggestion.status}
      data-type={suggestion.type}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={`text-xs font-medium tracking-widest uppercase ${meta.color}`}>
            {meta.label}
          </span>
          <span className="text-xs text-zinc-600 font-light">· {suggestion.field}</span>
        </div>
        <div className="flex items-center gap-1.5">
          {STATUS_ICON[suggestion.status]}
          <span className="text-xs text-zinc-600 font-light">{suggestion.status}</span>
        </div>
      </div>

      {/* Side-by-Side diff */}
      <div className="grid grid-cols-2 gap-3">
        {/* Valor atual (Lattes) */}
        <div className="flex flex-col gap-1">
          <span className="text-[10px] tracking-widest uppercase text-zinc-600 font-light">
            Lattes atual
          </span>
          <div
            className="rounded-lg bg-zinc-950/60 border border-zinc-800/40 px-3 py-2
                       text-xs text-zinc-400 font-light min-h-[2.5rem] flex items-center"
            data-testid="diff-old-value"
          >
            {suggestion.oldValue ?? <span className="text-zinc-700 italic">vazio</span>}
          </div>
        </div>

        {/* Valor sugerido */}
        <div className="flex flex-col gap-1">
          <span className="text-[10px] tracking-widest uppercase text-zinc-600 font-light">
            Sugestão OpenClaw
          </span>
          <div
            className={`rounded-lg border px-3 py-2 text-xs font-light min-h-[2.5rem] flex items-center
                        ${meta.bg} ${meta.color}`}
            data-testid="diff-new-value"
          >
            {suggestion.newValue ?? <span className="italic opacity-60">remover</span>}
          </div>
        </div>
      </div>

      {/* Ações */}
      <AnimatePresence mode="wait">
        {isPending ? (
          <motion.div
            key="actions"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex gap-2 pt-1"
          >
            <button
              onClick={onApprove}
              data-testid="btn-approve"
              className="flex-1 flex items-center justify-center gap-1.5
                         bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-800/50
                         text-emerald-400 hover:text-emerald-300 py-2 rounded-lg
                         text-xs tracking-wider transition-all duration-200"
            >
              <CheckCircle className="w-3.5 h-3.5" />
              Aprovar
            </button>
            <button
              onClick={onReject}
              data-testid="btn-reject"
              className="flex-1 flex items-center justify-center gap-1.5
                         bg-red-950/60 hover:bg-red-900/60 border border-red-800/50
                         text-red-400 hover:text-red-300 py-2 rounded-lg
                         text-xs tracking-wider transition-all duration-200"
            >
              <XCircle className="w-3.5 h-3.5" />
              Recusar
            </button>
          </motion.div>
        ) : (
          <motion.div
            key="decided"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-xs text-zinc-600 font-light pt-1"
          >
            Decisão registrada.
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ── Página principal ──────────────────────────────────────────────────────────

export function DiffDashboard() {
  const { suggestions, setSuggestions, updateStatus } = useLattesStore();
  const { status: agentStatus, requestDiff } = useOpenClaw();
  const { status: injectStatus, progress, errorMsg, approvedCount, canSubmit, submit, reset } = useInjector();

  const activeSuggestions = suggestions.length > 0 ? suggestions : MOCK_DIFF_PAYLOAD.suggestions;

  const pending  = activeSuggestions.filter((s) => s.status === 'PENDING').length;
  const approved = activeSuggestions.filter((s) => s.status === 'APPROVED').length;
  const rejected = activeSuggestions.filter((s) => s.status === 'REJECTED').length;

  function loadMock() {
    setSuggestions(MOCK_DIFF_PAYLOAD.suggestions);
  }

  return (
    <div className="max-w-3xl mx-auto px-10 py-16 flex flex-col gap-10">

      {/* Título */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="flex items-start justify-between"
      >
        <div className="flex items-center gap-3">
          <GitCompare className="w-5 h-5 text-zinc-500" />
          <div>
            <span className="text-xs tracking-[0.3em] uppercase text-zinc-600 font-light block">
              Painel de Diffs
            </span>
            <h2 className="text-2xl font-extralight tracking-wide text-white mt-1">
              Sugestões OpenClaw
            </h2>
          </div>
        </div>

        {/* Status agente + contadores */}
        <div className="flex flex-col items-end gap-2">
          {/* Badge de conexão */}
          <button
            onClick={requestDiff}
            disabled={agentStatus !== 'connected'}
            title={agentStatus === 'connected' ? 'Solicitar novo diff' : STATUS_UI[agentStatus].label}
            className={`flex items-center gap-1.5 text-xs font-light px-2 py-1 rounded-lg
                        border border-zinc-800/60 transition-colors duration-200
                        disabled:cursor-not-allowed disabled:opacity-60
                        ${STATUS_UI[agentStatus].color}
                        ${agentStatus === 'connected' ? 'hover:bg-zinc-800/60' : ''}`}
          >
            {STATUS_UI[agentStatus].icon}
            {STATUS_UI[agentStatus].label}
          </button>
          <div className="flex gap-4 text-xs font-light">
            <span className="text-zinc-500">{pending} pendentes</span>
            <span className="text-emerald-500">{approved} aprovadas</span>
            <span className="text-red-500">{rejected} recusadas</span>
          </div>
        </div>
      </motion.div>

      <div className="h-px bg-zinc-900" />

      {/* Mock loader (visível quando store vazio) */}
      {suggestions.length === 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex items-center gap-3 p-4 rounded-xl bg-zinc-900/50 border border-zinc-800/40"
        >
          <Inbox className="w-4 h-4 text-zinc-600 shrink-0" />
          <p className="text-xs text-zinc-500 font-light flex-1">
            Nenhuma sessão OpenClaw ativa. Exibindo dados de demonstração.
          </p>
          <button
            onClick={loadMock}
            className="text-xs text-zinc-400 hover:text-white border border-zinc-700
                       hover:border-zinc-500 px-3 py-1.5 rounded-lg transition-all duration-200"
          >
            Recarregar mock
          </button>
        </motion.div>
      )}

      {/* Lista de sugestões */}
      <div className="flex flex-col gap-4">
        <AnimatePresence>
          {activeSuggestions.map((s) => (
            <SuggestionCard
              key={s.id}
              suggestion={s}
              onApprove={() => updateStatus(s.id, 'APPROVED')}
              onReject={() => updateStatus(s.id, 'REJECTED')}
            />
          ))}
        </AnimatePresence>
      </div>

      {/* ── Painel Submeter ao Lattes ── */}
      <AnimatePresence mode="wait">
        {injectStatus === 'injecting' ? (
          <motion.div
            key="injecting"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="flex flex-col gap-3 p-5 rounded-xl bg-zinc-900/60 border border-zinc-800/50"
          >
            <div className="flex items-center gap-2">
              <Loader2 className="w-4 h-4 text-zinc-400 animate-spin shrink-0" />
              <span className="text-sm text-zinc-300 font-light">
                Preenchendo campo: <span className="text-white">{progress?.currentField}</span>
              </span>
            </div>
            {/* Barra de progresso */}
            <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-emerald-500 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${((progress?.current ?? 0) / (progress?.total ?? 1)) * 100}%` }}
                transition={{ duration: 0.4 }}
              />
            </div>
            <span className="text-xs text-zinc-600 font-light">
              {progress?.current ?? 0} de {progress?.total ?? 0} campos
            </span>
          </motion.div>

        ) : injectStatus === 'success' ? (
          <motion.div
            key="success"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex items-center justify-between p-4 rounded-xl
                       bg-emerald-950/40 border border-emerald-800/50"
          >
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-400" />
              <span className="text-sm text-emerald-300 font-light">
                {approvedCount} campo(s) submetido(s) ao Lattes com sucesso.
              </span>
            </div>
            <button onClick={reset} className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors">
              Fechar
            </button>
          </motion.div>

        ) : injectStatus === 'error' ? (
          <motion.div
            key="error"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex items-center justify-between p-4 rounded-xl
                       bg-red-950/40 border border-red-800/50"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span className="text-xs text-red-300 font-light">{errorMsg}</span>
            </div>
            <button onClick={reset} className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors">
              Tentar novamente
            </button>
          </motion.div>

        ) : approvedCount > 0 ? (
          <motion.div
            key="submit"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex items-center justify-between p-4 rounded-xl
                       bg-zinc-900/50 border border-zinc-800/40"
          >
            <span className="text-xs text-zinc-400 font-light">
              {approvedCount} sugestão(ões) aprovada(s) pronta(s) para submissão.
            </span>
            <button
              onClick={submit}
              disabled={!canSubmit}
              data-testid="btn-submit"
              className="flex items-center gap-2 bg-white hover:bg-zinc-100 disabled:opacity-50
                         disabled:cursor-not-allowed text-zinc-950 py-2 px-4 rounded-lg
                         text-xs font-medium tracking-wider transition-all duration-200"
            >
              <SendHorizonal className="w-3.5 h-3.5" />
              Submeter ao Lattes
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>

    </div>
  );
}
