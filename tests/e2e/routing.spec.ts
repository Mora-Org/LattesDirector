/**
 * Step 1.3 — Testes de Roteamento SPA
 *
 * Critérios:
 * 1. Todas as rotas montam sem reload de página.
 * 2. Elementos âncora (data-testid / texto) existem no DOM após navegação.
 * 3. Nav ativo reflete a rota corrente.
 * 4. Animação de entrada (y: 20 → 0) não bloqueia interatividade.
 */

import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.waitForSelector('h1', { timeout: 10_000 });
});

// ── Rota raiz (HomePage) ──────────────────────────────────────────────────────

test('/ — HomePage monta com títulos Lattes e Director', async ({ page }) => {
  const headings = await page.locator('h1').allTextContents();
  expect(headings.some((t) => t.includes('Lattes'))).toBe(true);
  expect(headings.some((t) => t.includes('Director'))).toBe(true);
});

test('/ — botões Gov.br e Sincronizar presentes', async ({ page }) => {
  await expect(page.getByRole('button', { name: /gov\.br/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /sincronizar/i })).toBeVisible();
});

// ── Navegação SPA sem reload ──────────────────────────────────────────────────

test('navegar para /config não recarrega a página (SPA)', async ({ page }) => {
  // Marca o objeto window para detectar reload
  await page.evaluate(() => { (window as any).__SPA_MARKER__ = true; });

  await page.getByRole('link', { name: /configurações/i }).click();
  await page.waitForURL('**/config');

  const markerIntact: boolean = await page.evaluate(
    () => (window as any).__SPA_MARKER__ === true
  );
  expect(markerIntact).toBe(true);
});

test('navegar para /diff não recarrega a página (SPA)', async ({ page }) => {
  await page.evaluate(() => { (window as any).__SPA_MARKER__ = true; });

  await page.getByRole('link', { name: /diffs/i }).click();
  await page.waitForURL('**/diff');

  const markerIntact: boolean = await page.evaluate(
    () => (window as any).__SPA_MARKER__ === true
  );
  expect(markerIntact).toBe(true);
});

// ── Montagem das páginas ──────────────────────────────────────────────────────

test('/config — ConfigPage monta com título Configurações', async ({ page }) => {
  await page.getByRole('link', { name: /configurações/i }).click();
  await page.waitForURL('**/config');
  await page.waitForTimeout(400); // aguarda animação y: 20 → 0

  await expect(page.getByText('Parâmetros do sistema')).toBeVisible();
  await expect(page.getByText('OpenClaw')).toBeVisible();
});

test('/diff — DiffDashboard monta com título Sugestões OpenClaw', async ({ page }) => {
  await page.getByRole('link', { name: /diffs/i }).click();
  await page.waitForURL('**/diff');
  await page.waitForTimeout(400);

  await expect(page.getByText('Sugestões OpenClaw')).toBeVisible();
});

test('/diff — cards de sugestão mock estão presentes', async ({ page }) => {
  await page.getByRole('link', { name: /diffs/i }).click();
  await page.waitForURL('**/diff');
  await page.waitForTimeout(400);

  const cards = page.locator('[data-testid="suggestion-card"]');
  await expect(cards.first()).toBeVisible();
  expect(await cards.count()).toBeGreaterThan(0);
});

// ── Nav ativo ─────────────────────────────────────────────────────────────────

test('link ativo na nav reflete a rota corrente', async ({ page }) => {
  // Em /, o link Início deve ter bg-zinc-800
  const homeLink = page.getByRole('link', { name: /início/i });
  await expect(homeLink).toHaveClass(/bg-zinc-800/);

  // Navega para /config
  await page.getByRole('link', { name: /configurações/i }).click();
  await page.waitForURL('**/config');

  const configLink = page.getByRole('link', { name: /configurações/i });
  await expect(configLink).toHaveClass(/bg-zinc-800/);

  // Início não deve mais estar ativo
  await expect(homeLink).not.toHaveClass(/bg-zinc-800/);
});

// ── Volta ao início ───────────────────────────────────────────────────────────

test('navegar de /diff de volta para / funciona via nav', async ({ page }) => {
  await page.getByRole('link', { name: /diffs/i }).click();
  await page.waitForURL('**/diff');

  await page.getByRole('link', { name: /início/i }).click();
  await page.waitForURL('/');

  const headings = await page.locator('h1').allTextContents();
  expect(headings.some((t) => t.includes('Lattes'))).toBe(true);
});
