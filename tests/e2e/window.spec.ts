/**
 * Step 1.2 — Testes da Janela Tauri
 *
 * Critérios:
 * 1. A janela carrega sem erros de console críticos.
 * 2. Elementos âncora do Hero estão presentes no DOM.
 * 3. Heap JS não cresce de forma anormal após idle (leak check básico).
 */

import { test, expect, Page } from '@playwright/test';

// ── helpers ──────────────────────────────────────────────────────────────────

async function getHeapUsedMB(page: Page): Promise<number> {
  const heap = await page.evaluate(() => {
    const perf = performance as Performance & {
      memory?: { usedJSHeapSize: number };
    };
    return perf.memory ? perf.memory.usedJSHeapSize / 1024 / 1024 : -1;
  });
  return heap;
}

// ── setup ─────────────────────────────────────────────────────────────────────

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  // Aguarda o React montar (animação Framer Motion inicia)
  await page.waitForSelector('h1', { timeout: 10_000 });
});

// ── testes ────────────────────────────────────────────────────────────────────

test('janela carrega sem erros críticos no console', async ({ page }) => {
  const errors: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  // Recarrega para capturar erros durante o boot
  await page.reload();
  await page.waitForSelector('h1', { timeout: 10_000 });
  await page.waitForTimeout(1_000);

  // Erros de rede relacionados ao Tauri IPC são esperados no browser sem runtime Tauri
  const criticalErrors = errors.filter(
    (e) =>
      !e.includes('tauri') &&
      !e.includes('__TAURI__') &&
      !e.includes('ipc') &&
      !e.includes('net::ERR')
  );

  expect(criticalErrors, `Erros críticos: ${criticalErrors.join(', ')}`).toHaveLength(0);
});

test('elementos do Hero estão presentes no DOM', async ({ page }) => {
  // Títulos principais
  const headings = await page.locator('h1').allTextContents();
  expect(headings.some((t) => t.includes('Lattes'))).toBeTruthy();
  expect(headings.some((t) => t.includes('Director'))).toBeTruthy();

  // Botões de ação
  await expect(page.getByRole('button', { name: /gov\.br/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /sincronizar/i })).toBeVisible();
});

test('nav glassmorphism monta sem travamento (AppLayout visível)', async ({ page }) => {
  // Step 1.3: header virou <nav> sticky no AppLayout
  const nav = page.locator('nav');
  await expect(nav).toBeVisible({ timeout: 5_000 });

  const opacity = await nav.evaluate((el) =>
    parseFloat(getComputedStyle(el).opacity)
  );
  expect(opacity).toBeGreaterThan(0.9);
});

test('manifesto Mora renderiza (scroll into view)', async ({ page }) => {
  // Scroll até a seção de valores Mora
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(800);

  const footer = page.locator('footer');
  await expect(footer).toBeVisible();
  await expect(footer).toContainText('Mora');
});

test('leak check básico — heap não cresce mais de 20 MB em idle', async ({ page }) => {
  const before = await getHeapUsedMB(page);

  // Simula idle: aguarda 3s e lê o heap novamente
  await page.waitForTimeout(3_000);

  const after = await getHeapUsedMB(page);

  if (before === -1 || after === -1) {
    test.skip(); // API performance.memory não disponível no browser (só Chromium)
    return;
  }

  const delta = after - before;
  expect(
    delta,
    `Heap cresceu ${delta.toFixed(2)} MB em idle (limite: 20 MB)`
  ).toBeLessThan(20);
});
