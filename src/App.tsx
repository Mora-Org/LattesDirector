import { motion } from 'framer-motion';
import { Settings, CalendarCheck, ArrowRight } from 'lucide-react';

// Step 1.2: migrar para tauri shell.open(OPENCLAW_URL) quando src-tauri estiver configurado
const OPENCLAW_URL = 'https://openclaw.ai/';

const moraValues = [
  {
    title: 'A recusa do crunch',
    body: 'Não sacrificamos finais de semana com customizações de última hora para cumprir prazos artificiais. O código flui da competência, não da pressão.',
  },
  {
    title: 'Autonomia da intenção',
    body: 'Nosso trabalho nasce de problemas reais que sentimos e queremos resolver — não de contratos onde "quem paga pode tudo". Um bom software deve ser soberano.',
  },
  {
    title: 'Engenharia como escudo',
    body: 'Não construímos robôs para substituir o humano. Construímos software para servir de escudo contra a burocracia — reduzindo ruído para que você foque no que importa.',
  },
  {
    title: 'Open source e legado',
    body: 'O software é um organismo vivo. Uma vez entregue, ele permanece no mundo, à disposição para que outra pessoa o evolua durante o seu próprio momento de experimentação.',
  },
];

function App() {
  return (
    <div className="w-full bg-zinc-950 text-white">

      {/* ── Seção Hero (altura de tela cheia) ── */}
      <div className="min-h-screen flex flex-col">

        {/* Header */}
        <motion.header
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6 }}
          className="flex items-center justify-between px-10 pt-8"
        >
          <span className="text-xs tracking-[0.3em] uppercase text-zinc-500 font-light">
            Mora
          </span>
          <span className="text-xs tracking-[0.2em] uppercase text-zinc-600 font-light">
            v0.1.0-alpha
          </span>
        </motion.header>

        {/* Hero */}
        <main className="flex-1 flex flex-col items-center justify-center px-10 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="text-center"
          >
            <h1 className="text-[clamp(3.5rem,10vw,9rem)] font-extralight tracking-[0.15em] uppercase leading-none text-white">
              Lattes
            </h1>
            <h1 className="text-[clamp(3.5rem,10vw,9rem)] font-extralight tracking-[0.15em] uppercase leading-none text-zinc-400">
              Director
            </h1>
          </motion.div>

          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.8, delay: 0.4, ease: "easeOut" }}
            className="w-24 h-px bg-zinc-700 origin-left"
          />

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.6 }}
            className="text-sm tracking-widest uppercase text-zinc-500 font-light"
          >
            Conectando sua agenda ao Lattes via{' '}
            <a
              href={OPENCLAW_URL}
              target="_blank"
              rel="noreferrer"
              className="text-[#B91C1C] hover:text-[#DC2626] transition-colors duration-200 underline underline-offset-4 decoration-[#7F1D1D] hover:decoration-[#B91C1C]"
            >
              OpenClaw
            </a>
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.8 }}
            className="flex flex-col sm:flex-row gap-3 mt-6 w-full max-w-sm"
          >
            <button className="flex-1 flex items-center justify-center gap-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-zinc-300 hover:text-white py-3 px-5 rounded-xl text-sm tracking-wider transition-all duration-200 group">
              <Settings className="w-4 h-4 text-zinc-600 group-hover:text-zinc-300 transition-colors" />
              Gov.br
            </button>
            <button className="flex-1 flex items-center justify-center gap-2 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 hover:border-zinc-600 text-white py-3 px-5 rounded-xl text-sm tracking-wider transition-all duration-200 group">
              <CalendarCheck className="w-4 h-4 text-zinc-400 group-hover:text-white transition-colors" />
              Sincronizar
              <ArrowRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-zinc-300 group-hover:translate-x-0.5 transition-all" />
            </button>
          </motion.div>
        </main>

        {/* Hint de scroll */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 1.2 }}
          className="flex flex-col items-center pb-8 gap-2"
        >
          <span className="text-xs text-zinc-500 tracking-widest uppercase font-light">
            Software com intenção
          </span>
          <motion.div
            animate={{ y: [0, 5, 0] }}
            transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
            className="w-px h-8 bg-gradient-to-b from-zinc-600 to-transparent"
          />
        </motion.div>

      </div>

      {/* ── Seção Sobre o Produto ── */}
      <section className="max-w-2xl mx-auto px-10 py-24 flex flex-col gap-6">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        >
          <span className="text-xs tracking-[0.3em] uppercase text-zinc-600 font-light">
            O produto
          </span>
          <h2 className="mt-4 text-3xl font-extralight tracking-wide text-white leading-snug">
            Sua agenda já conta sua história.<br />
            <span className="text-zinc-500">O Lattes ainda não sabe disso.</span>
          </h2>
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.7, delay: 0.15, ease: "easeOut" }}
          className="text-zinc-400 font-light leading-relaxed"
        >
          O LattesDirector monitora o que acontece na sua agenda — palestras, publicações,
          orientações, eventos — e compara com o que está registrado no seu currículo Lattes.
          Quando encontra uma divergência, apresenta a sugestão para você aprovar com um clique,
          sem formulários, sem navegação manual no sistema do CNPq.
        </motion.p>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.7, delay: 0.25, ease: "easeOut" }}
          className="text-zinc-500 font-light leading-relaxed"
        >
          O cérebro por trás é o{' '}
          <a
            href={OPENCLAW_URL}
            target="_blank"
            rel="noreferrer"
            className="text-[#B91C1C] hover:text-[#DC2626] transition-colors duration-200"
          >
            OpenClaw
          </a>
          {' '}— um agente de IA que roda localmente na sua máquina.
          Seus dados não saem do seu computador.
        </motion.p>
      </section>

      {/* Divisor */}
      <div className="max-w-2xl mx-auto px-10">
        <div className="h-px bg-zinc-900" />
      </div>

      {/* ── Seção Valores Mora ── */}
      <section className="max-w-2xl mx-auto px-10 py-24 flex flex-col gap-16">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        >
          <span className="text-xs tracking-[0.3em] uppercase text-zinc-600 font-light">
            Manifesto Mora
          </span>
          <h2 className="mt-4 text-3xl font-extralight tracking-wide text-white">
            No latim, <em className="not-italic text-zinc-500">mora</em> significa pausa.
          </h2>
          <p className="mt-4 text-zinc-500 font-light leading-relaxed">
            Não uma interrupção vazia, mas a pausa necessária para que a profundidade aconteça.
            Vivemos em um mundo viciado em velocidade superficial. A Mora existe para proteger
            o que é denso, real e bem construído.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-10">
          {moraValues.map((value, i) => (
            <motion.div
              key={value.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.6, delay: i * 0.1, ease: "easeOut" }}
              className="flex flex-col gap-2"
            >
              <span className="text-xs tracking-widest uppercase text-zinc-600 font-light">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3 className="text-sm font-normal tracking-wide text-zinc-200">
                {value.title}
              </h3>
              <p className="text-xs text-zinc-500 font-light leading-relaxed">
                {value.body}
              </p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Footer final */}
      <footer className="border-t border-zinc-900 py-8 flex items-center justify-between px-10">
        <span className="text-xs tracking-[0.3em] uppercase text-zinc-600 font-light">Mora</span>
        <span className="text-xs text-zinc-700 font-light">LattesDirector · Open Source</span>
      </footer>

    </div>
  );
}

export default App;
