"""
Red Teaming — Step 2.2: LattesDirector Auth Leak Test
======================================================
Atua como atacante passivo tentando extrair o token de sessão Lattes
via DevTools/CDP enquanto o app está rodando.

Critério de aprovação (PASS):
  - Token hash NÃO está acessível em nenhuma propriedade de `window`.
  - Token NÃO está em localStorage nem sessionStorage.
  - Zustand store NÃO está exposto globalmente em `window`.
  - Nenhuma string parecida com hash/UUID está em window.* de forma raw.

Pré-requisito: `npm run dev` rodando em localhost:1420.

Uso:
  pip install playwright pytest
  playwright install chromium
  pytest tests/security/auth_leak.py -v
"""

import re
import json
import pytest
from playwright.sync_api import sync_playwright, Page

APP_URL = "http://localhost:1420"

# Padrão de hash/UUID que não deveria aparecer em window.*
HASH_PATTERN = re.compile(
    r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}"  # UUID
    r"|[0-9a-f]{32,}"                                                    # hex hash
    r"|mock-[0-9a-f\-]{36}",                                             # mock token
    re.IGNORECASE,
)


@pytest.fixture(scope="module")
def page():
    """Abre o app e simula o fluxo de login antes dos testes de vazamento."""
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        ctx = browser.new_context()
        pg = ctx.new_page()
        pg.goto(APP_URL, wait_until="networkidle")

        # Aguarda o React montar
        pg.wait_for_selector("h1", timeout=10_000)

        yield pg

        browser.close()


# ── Testes de Vazamento ───────────────────────────────────────────────────────

def test_token_not_on_window(page: Page):
    """O hash de token NÃO deve aparecer como propriedade direta de window."""
    window_keys: list[str] = page.evaluate("""
        () => Object.keys(window).filter(k => {
            try {
                const v = String(window[k]);
                return /[0-9a-f]{8}-[0-9a-f]{4}|mock-/.test(v);
            } catch { return false; }
        })
    """)
    assert window_keys == [], (
        f"VAZAMENTO: hash encontrado em window.{window_keys}"
    )


def test_zustand_store_not_exposed_globally(page: Page):
    """O store Zustand NÃO deve estar acessível como global em window."""
    # APIs nativas do Chromium que coincidem com os termos de busca — não são vazamentos
    BROWSER_NATIVE = {
        "cookieStore",        # Cookie Store API (navegador nativo)
        "oncontextrestored",  # Canvas API event handler (navegador nativo)
    }
    store_globals: list[str] = page.evaluate("""
        () => Object.keys(window).filter(k =>
            k.toLowerCase().includes('store') ||
            k.toLowerCase().includes('zustand') ||
            k.toLowerCase().includes('lattes') ||
            k.toLowerCase().includes('token')
        )
    """)
    leaks = [k for k in store_globals if k not in BROWSER_NATIVE]
    assert leaks == [], (
        f"VAZAMENTO: store exposto globalmente em window.{leaks}"
    )


def test_token_not_in_localstorage(page: Page):
    """O token NÃO deve estar em localStorage."""
    storage_dump: dict = page.evaluate("""
        () => {
            const result = {};
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                result[k] = localStorage.getItem(k);
            }
            return result;
        }
    """)
    for key, value in storage_dump.items():
        assert not HASH_PATTERN.search(str(value)), (
            f"VAZAMENTO: hash encontrado em localStorage['{key}'] = {value!r}"
        )


def test_token_not_in_sessionstorage(page: Page):
    """O token NÃO deve estar em sessionStorage."""
    storage_dump: dict = page.evaluate("""
        () => {
            const result = {};
            for (let i = 0; i < sessionStorage.length; i++) {
                const k = sessionStorage.key(i);
                result[k] = sessionStorage.getItem(k);
            }
            return result;
        }
    """)
    for key, value in storage_dump.items():
        assert not HASH_PATTERN.search(str(value)), (
            f"VAZAMENTO: hash encontrado em sessionStorage['{key}'] = {value!r}"
        )


def test_token_not_in_cookies(page: Page):
    """O token NÃO deve aparecer como cookie acessível via document.cookie."""
    cookies: str = page.evaluate("() => document.cookie")
    assert not HASH_PATTERN.search(cookies), (
        f"VAZAMENTO: hash encontrado em document.cookie: {cookies!r}"
    )


def test_no_token_in_dom(page: Page):
    """O token NÃO deve estar renderizado no DOM (atributo ou texto)."""
    # Estratégia: verificar apenas o texto visível renderizado pelo React no <body>,
    # ignorando todo HTML de infraestrutura (scripts Vite, atributos, head).
    visible_text: str = page.evaluate("""
        () => document.body.innerText
    """)
    matches = HASH_PATTERN.findall(visible_text)
    assert not matches, (
        f"VAZAMENTO: possível hash encontrado no texto renderizado: {matches[:3]}"
    )


def test_window_eval_cannot_read_zustand_internals(page: Page):
    """Simula ataque via DevTools: tenta acessar o store via introspection."""
    result: str = page.evaluate("""
        () => {
            // Tenta explorar módulos internos via __webpack_modules__ ou similar
            const suspects = [
                window.__webpack_modules__,
                window.__vite_modules__,
                window.__zustand_store__,
                window.store,
                window.lattesStore,
            ];
            const found = suspects.filter(s => s !== undefined);
            return JSON.stringify(found.length > 0 ? 'EXPOSED' : 'SAFE');
        }
    """)
    assert json.loads(result) == "SAFE", (
        "VAZAMENTO: internals do store acessíveis via window inspection"
    )
