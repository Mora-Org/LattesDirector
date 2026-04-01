/**
 * injector.ts — Engine de Auto-Fill do Lattes (Step 3.3)
 *
 * Regra de negócio (invariante):
 * - Apenas sugestões com status APPROVED são injetadas.
 * - O token de sessão trafega apenas via bridge Tauri — nunca exposto em window.
 * - A janela de injeção é isolada (nova WebviewWindow) e fechada ao concluir.
 */

import type { LattesSuggestion, LattesToken } from '../../types/openclaw';

const LATTES_BASE_URL = 'https://lattes.cnpq.br';

/** Resultado da injeção por sugestão */
export interface InjectionResult {
  suggestionId: string;
  success: boolean;
  error?: string;
}

/** Progresso em tempo real durante a injeção */
export interface InjectionProgress {
  total: number;
  current: number;
  currentField: string;
  done: boolean;
  results: InjectionResult[];
}

type ProgressCallback = (progress: InjectionProgress) => void;

/**
 * Mapeamento de nomes de campo (LattesSuggestion.field) para
 * seletores CSS do formulário do Lattes.
 *
 * Extensível: basta adicionar novas entradas conforme os campos do CNPq.
 */
const FIELD_SELECTORS: Record<string, string> = {
  'Título de Artigo':          'input[name="tituloDaProducao"], input[id*="titulo"]',
  'Título de Palestra':        'input[name="tituloDaApresentacao"], input[id*="titulo"]',
  'Participação em Evento':    'input[name="nomeDoEvento"], input[id*="evento"]',
  'Orientação de Mestrado':    'input[name="nomeDoDissertando"], input[id*="orientando"]',
  'Projeto de Pesquisa':       'input[name="tituloDoProjeto"], input[id*="projeto"]',
};

/**
 * Gera o script de preenchimento para uma sugestão.
 * Executado via WebviewWindow.eval() no contexto da página do Lattes.
 */
function buildFillScript(suggestion: LattesSuggestion): string {
  const selector = FIELD_SELECTORS[suggestion.field] ?? `input[id*="${suggestion.field}"]`;
  const value    = suggestion.newValue ?? '';

  return `
    (function fill() {
      const el = document.querySelector('${selector.replace(/'/g, "\\'")}');
      if (!el) return { ok: false, reason: 'selector_not_found' };
      const nativeInput = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype, 'value'
      )?.set;
      nativeInput?.call(el, '${value.replace(/'/g, "\\'")}');
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return { ok: true };
    })();
  `;
}

/**
 * Injeta as sugestões aprovadas diretamente no WebView do Lattes.
 *
 * Em ambiente Tauri: abre WebviewWindow autenticada e executa os scripts.
 * Em browser dev: simula o fluxo com delays para teste visual.
 */
export async function injectApprovedSuggestions(
  suggestions: LattesSuggestion[],
  token: LattesToken,
  onProgress: ProgressCallback,
): Promise<InjectionResult[]> {
  const approved = suggestions.filter((s) => s.status === 'APPROVED');

  const progress: InjectionProgress = {
    total: approved.length,
    current: 0,
    currentField: '',
    done: false,
    results: [],
  };

  if (approved.length === 0) {
    onProgress({ ...progress, done: true });
    return [];
  }

  const isTauri = '__TAURI_INTERNALS__' in window;

  if (!isTauri) {
    return _simulateInjection(approved, progress, onProgress);
  }

  return _tauriInjection(approved, token, progress, onProgress);
}

// ── Modo Tauri (produção) ─────────────────────────────────────────────────────

async function _tauriInjection(
  approved: LattesSuggestion[],
  token: LattesToken,
  progress: InjectionProgress,
  onProgress: ProgressCallback,
): Promise<InjectionResult[]> {
  const { WebviewWindow } = await import('@tauri-apps/api/webviewWindow');

  // Abre janela do Lattes autenticada com o hash de sessão
  const lattesWindow = new WebviewWindow('lattes-inject', {
    url: `${LATTES_BASE_URL}?session=${token.hash}`,
    title: 'LattesDirector — Injeção Automática',
    width: 1024,
    height: 768,
    center: true,
    visible: false, // Roda em background — sem interrupção visual
  });

  // Aguarda a janela carregar
  await new Promise<void>((resolve, reject) => {
    lattesWindow.once('tauri://created', () => resolve());
    lattesWindow.once('tauri://error', () => reject(new Error('Falha ao abrir janela Lattes')));
    setTimeout(() => reject(new Error('Timeout ao abrir janela Lattes')), 15_000);
  });

  const results: InjectionResult[] = [];

  for (const suggestion of approved) {
    progress.current++;
    progress.currentField = suggestion.field;
    onProgress({ ...progress, results: [...results] });

    try {
      const script  = buildFillScript(suggestion);
      const rawResult = await lattesWindow.eval<{ ok: boolean; reason?: string }>(script);

      results.push({
        suggestionId: suggestion.id,
        success: rawResult?.ok ?? false,
        error:   rawResult?.ok ? undefined : (rawResult?.reason ?? 'unknown'),
      });
    } catch (err) {
      results.push({
        suggestionId: suggestion.id,
        success: false,
        error: err instanceof Error ? err.message : 'eval_failed',
      });
    }

    // Pausa breve entre campos para não sobrecarregar o formulário
    await new Promise((r) => setTimeout(r, 300));
  }

  await lattesWindow.close();

  onProgress({ ...progress, done: true, results });
  return results;
}

// ── Modo simulado (dev browser) ───────────────────────────────────────────────

async function _simulateInjection(
  approved: LattesSuggestion[],
  progress: InjectionProgress,
  onProgress: ProgressCallback,
): Promise<InjectionResult[]> {
  const results: InjectionResult[] = [];

  for (const suggestion of approved) {
    progress.current++;
    progress.currentField = suggestion.field;
    onProgress({ ...progress, results: [...results] });

    // Simula latência de preenchimento
    await new Promise((r) => setTimeout(r, 600));

    results.push({ suggestionId: suggestion.id, success: true });
  }

  onProgress({ ...progress, done: true, results });
  return results;
}
