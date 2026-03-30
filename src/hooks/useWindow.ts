import { getCurrentWindow } from '@tauri-apps/api/window';

/**
 * Hook de controle da janela nativa Tauri v2.
 * Só funciona dentro do contexto Tauri — no browser dev retorna noops.
 */
export function useWindow() {
  const isTauri = '__TAURI_INTERNALS__' in window;

  async function minimize() {
    if (!isTauri) return;
    await getCurrentWindow().minimize();
  }

  async function close() {
    if (!isTauri) return;
    await getCurrentWindow().close();
  }

  async function toggleMaximize() {
    if (!isTauri) return;
    await getCurrentWindow().toggleMaximize();
  }

  async function center() {
    if (!isTauri) return;
    await getCurrentWindow().center();
  }

  return { minimize, close, toggleMaximize, center, isTauri };
}
