import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings, CalendarCheck, GitCompare } from 'lucide-react';
import { useOpenClaw } from '../../hooks/useOpenClaw';

const NAV_ITEMS = [
  { to: '/',      label: 'Início',       icon: CalendarCheck },
  { to: '/diff',  label: 'Diffs',        icon: GitCompare },
  { to: '/config', label: 'Configurações', icon: Settings },
];

const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit:    { opacity: 0, y: -12 },
};

const pageTransition = {
  duration: 0.35,
  ease: [0.16, 1, 0.3, 1] as const,
};

export function AppLayout() {
  const location = useLocation();
  // Conecta ao gateway OpenClaw na montagem do app (independe do login Gov.br).
  useOpenClaw();

  return (
    <div className="min-h-screen bg-zinc-950 text-white flex flex-col">

      {/* ── Glassmorphism Nav ── */}
      <nav className="sticky top-0 z-50 flex items-center justify-between px-8 py-4
                      bg-zinc-950/70 backdrop-blur-md border-b border-zinc-800/50">
        <span className="text-xs tracking-[0.3em] uppercase text-zinc-500 font-light select-none">
          Mora
        </span>

        <div className="flex items-center gap-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                [
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs tracking-widest uppercase',
                  'transition-all duration-200 font-light',
                  isActive
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900',
                ].join(' ')
              }
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </NavLink>
          ))}
        </div>

        <span className="text-xs tracking-[0.2em] uppercase text-zinc-700 font-light select-none">
          v0.1.0-alpha
        </span>
      </nav>

      {/* ── Page Outlet com animação SPA ── */}
      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={pageTransition}
            className="h-full"
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

    </div>
  );
}
