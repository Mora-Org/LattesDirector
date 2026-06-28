import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Settings, Wifi, Lock, Calendar, CheckCircle2, AlertCircle } from 'lucide-react';
import { connectGoogleCalendar } from '../lib/calendar/oauth';
import { useOpenClaw } from '../hooks/useOpenClaw';
import type { ConnectionStatus } from '../lib/openclaw/client';

const OPENCLAW_DEFAULT_URL = 'ws://127.0.0.1:18789';

const STATUS_UI: Record<ConnectionStatus, { label: string; color: string; dot: string }> = {
  connected:    { label: 'Conectado',     color: 'text-emerald-400', dot: 'bg-emerald-500' },
  connecting:   { label: 'Conectando…',   color: 'text-amber-400',   dot: 'bg-amber-500 animate-pulse' },
  reconnecting: { label: 'Reconectando…', color: 'text-amber-400',   dot: 'bg-amber-500 animate-pulse' },
  disconnected: { label: 'Desconectado',  color: 'text-red-400',     dot: 'bg-red-500' },
};

type ConnectionState =
  | { status: 'idle' }
  | { status: 'connecting' }
  | { status: 'connected' }
  | { status: 'error'; message: string };

const titleVariants = {
  initial: { opacity: 0, y: 20 },
  animate: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, delay: i * 0.1, ease: [0.16, 1, 0.3, 1] as const },
  }),
};

export function ConfigPage() {
  return (
    <div className="max-w-2xl mx-auto px-10 py-16 flex flex-col gap-10">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="flex items-center gap-3"
      >
        <Settings className="w-5 h-5 text-zinc-500" />
        <div>
          <span className="text-xs tracking-[0.3em] uppercase text-zinc-600 font-light block">
            Configurações
          </span>
          <h2 className="text-2xl font-extralight tracking-wide text-white mt-1">
            Parâmetros do sistema
          </h2>
        </div>
      </motion.div>

      <div className="h-px bg-zinc-900" />

      <motion.div custom={0} variants={titleVariants} initial="initial" animate="animate">
        <OpenClawCard />
      </motion.div>

      <motion.div custom={1} variants={titleVariants} initial="initial" animate="animate">
        <GovBrCard />
      </motion.div>

      <motion.div custom={2} variants={titleVariants} initial="initial" animate="animate">
        <GoogleCalendarCard />
      </motion.div>
    </div>
  );
}

// ── Cards individuais ─────────────────────────────────────────────────────────

function OpenClawCard() {
  const { status } = useOpenClaw();
  const ui = STATUS_UI[status];

  return (
    <Card icon={Wifi} title="OpenClaw" description="Endereço do agente de IA local.">
      <div className="flex items-center gap-2 text-xs font-light" data-testid="oc-status">
        <span className={`w-2 h-2 rounded-full ${ui.dot}`} />
        <span className={ui.color}>{ui.label}</span>
        <span className="text-zinc-600 ml-2 font-mono">{OPENCLAW_DEFAULT_URL}</span>
      </div>
    </Card>
  );
}

function GovBrCard() {
  return (
    <Card
      icon={Lock}
      title="Gov.br"
      description="Sessão de autenticação do Lattes (configurada na tela inicial)."
    >
      <Field id="govbr-status" label="Status da sessão" placeholder="Não autenticado" readOnly />
    </Card>
  );
}

function GoogleCalendarCard() {
  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [state, setState] = useState<ConnectionState>({ status: 'idle' });

  const isSubmitting = state.status === 'connecting';
  const canSubmit = clientId.trim() !== '' && clientSecret.trim() !== '' && !isSubmitting;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setState({ status: 'connecting' });
    try {
      await connectGoogleCalendar(clientId.trim(), clientSecret);
      // Limpa o secret da memória do componente assim que possível
      setClientSecret('');
      setState({ status: 'connected' });
    } catch (err) {
      setClientSecret('');
      setState({
        status: 'error',
        message: err instanceof Error ? err.message : 'Falha desconhecida',
      });
    }
  }

  return (
    <Card
      icon={Calendar}
      title="Google Calendar"
      description="Conecte sua agenda do Google. Client Secret é enviado uma única vez ao gateway OpenClaw e nunca persiste no frontend."
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" data-testid="gcal-form">
        <Field
          id="gcal-client-id"
          label="Client ID"
          value={clientId}
          onChange={setClientId}
          placeholder="711655...apps.googleusercontent.com"
          disabled={isSubmitting}
        />
        <Field
          id="gcal-client-secret"
          label="Client Secret"
          type="password"
          value={clientSecret}
          onChange={setClientSecret}
          placeholder="GOCSPX-..."
          disabled={isSubmitting}
        />

        <button
          type="submit"
          disabled={!canSubmit}
          data-testid="gcal-connect-btn"
          className="self-start px-5 py-2.5 rounded-lg text-xs tracking-widest uppercase
                     bg-zinc-100 text-zinc-950 font-medium
                     hover:bg-white transition-colors duration-200
                     disabled:bg-zinc-800 disabled:text-zinc-600 disabled:cursor-not-allowed"
        >
          {isSubmitting ? 'Conectando...' : 'Conectar agenda'}
        </button>

        {state.status === 'connected' && (
          <div className="flex items-center gap-2 text-xs text-emerald-400 font-light">
            <CheckCircle2 className="w-4 h-4" />
            Conta conectada com sucesso. Credenciais armazenadas no gateway.
          </div>
        )}

        {state.status === 'error' && (
          <div
            className="flex items-start gap-2 text-xs text-red-400 font-light"
            data-testid="gcal-error"
          >
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{state.message}</span>
          </div>
        )}
      </form>
    </Card>
  );
}

// ── Primitivos visuais ────────────────────────────────────────────────────────

function Card({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className="flex flex-col gap-4 p-6 rounded-xl bg-zinc-900/50 border border-zinc-800/60
                 backdrop-blur-sm"
    >
      <div className="flex items-center gap-2">
        <Icon className="w-4 h-4 text-zinc-500" />
        <h3 className="text-sm font-normal tracking-wide text-zinc-200">{title}</h3>
      </div>
      <p className="text-xs text-zinc-500 font-light leading-relaxed">{description}</p>
      {children}
    </div>
  );
}

function Field({
  id,
  label,
  placeholder,
  type = 'text',
  readOnly = false,
  disabled = false,
  value,
  onChange,
}: {
  id: string;
  label: string;
  placeholder?: string;
  type?: string;
  readOnly?: boolean;
  disabled?: boolean;
  value?: string;
  onChange?: (v: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-xs tracking-widest uppercase text-zinc-600 font-light"
      >
        {label}
      </label>
      <input
        id={id}
        type={type}
        placeholder={placeholder}
        readOnly={readOnly}
        disabled={disabled}
        value={value}
        onChange={onChange ? (e) => onChange(e.target.value) : undefined}
        className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2.5
                   text-sm text-zinc-300 placeholder:text-zinc-700 font-light
                   focus:outline-none focus:border-zinc-600 transition-colors duration-200
                   read-only:text-zinc-600 read-only:cursor-not-allowed
                   disabled:opacity-50 disabled:cursor-not-allowed"
      />
    </div>
  );
}
