import { motion } from 'framer-motion';
import { Settings, Wifi, Lock } from 'lucide-react';

const OPENCLAW_DEFAULT_URL = 'ws://localhost:8080/openclaw';

const sections = [
  {
    icon: Wifi,
    title: 'OpenClaw',
    description: 'Endereço do agente de IA local.',
    field: {
      id: 'openclaw-url',
      label: 'WebSocket URL',
      placeholder: OPENCLAW_DEFAULT_URL,
      type: 'text',
    },
  },
  {
    icon: Lock,
    title: 'Gov.br',
    description: 'Sessão de autenticação do Lattes (configurado na tela inicial).',
    field: {
      id: 'govbr-status',
      label: 'Status da sessão',
      placeholder: 'Não autenticado',
      type: 'text',
      readOnly: true,
    },
  },
];

const itemVariants = {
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

      {/* Título */}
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

      {/* Seções */}
      {sections.map(({ icon: Icon, title, description, field }, i) => (
        <motion.div
          key={title}
          custom={i}
          variants={itemVariants}
          initial="initial"
          animate="animate"
          className="flex flex-col gap-4 p-6 rounded-xl bg-zinc-900/50 border border-zinc-800/60
                     backdrop-blur-sm"
        >
          <div className="flex items-center gap-2">
            <Icon className="w-4 h-4 text-zinc-500" />
            <h3 className="text-sm font-normal tracking-wide text-zinc-200">{title}</h3>
          </div>
          <p className="text-xs text-zinc-500 font-light leading-relaxed">{description}</p>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={field.id}
              className="text-xs tracking-widest uppercase text-zinc-600 font-light"
            >
              {field.label}
            </label>
            <input
              id={field.id}
              type={field.type}
              placeholder={field.placeholder}
              readOnly={'readOnly' in field ? field.readOnly : false}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2.5
                         text-sm text-zinc-300 placeholder:text-zinc-700 font-light
                         focus:outline-none focus:border-zinc-600 transition-colors duration-200
                         read-only:text-zinc-600 read-only:cursor-not-allowed"
            />
          </div>
        </motion.div>
      ))}

    </div>
  );
}
