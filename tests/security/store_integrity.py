"""
Red Teaming — Step 3.1: Store Integrity Test
=============================================
Valida que o token de sessão Lattes NÃO está gravado em plain text
no arquivo de persistência em disco.

Fluxo:
  1. Abre o app e simula login (mock token gerado em dev browser).
  2. Localiza o arquivo de store em disco.
  3. Lê o conteúdo bruto do arquivo e confirma ausência do hash raw.

Critério de aprovação (PASS):
  - O hash do token NÃO aparece em plain text no arquivo de store.
  - O conteúdo do arquivo não é JSON legível com o hash exposto.

Pré-requisito: `npm run dev` rodando em localhost:1420.

Uso:
  python -m pytest tests/security/store_integrity.py -v
"""

import os
import re
import json
import time
import pytest
from pathlib import Path
from playwright.sync_api import sync_playwright, Page

APP_URL = "http://localhost:1420"

# Locais possíveis do store no Windows (dev browser usa localStorage)
# Em Tauri real: %APPDATA%\com.lattesdirector.app\
STORE_LOCATIONS = [
    Path(os.environ.get("APPDATA", "")) / "com.lattesdirector.app" / "lattes-director.dat",
    Path(os.environ.get("LOCALAPPDATA", "")) / "com.lattesdirector.app" / "lattes-director.dat",
]

UUID_PATTERN = re.compile(
    r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}",
    re.IGNORECASE,
)


@pytest.fixture(scope="module")
def page_with_session():
    """Abre o app, simula login e retorna a página + o hash gerado."""
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        ctx = browser.new_context()
        pg = ctx.new_page()
        pg.goto(APP_URL, wait_until="networkidle")
        pg.wait_for_selector("h1", timeout=10_000)

        # Simula setToken via store (modo browser — gera mock UUID)
        token_hash: str = pg.evaluate("""
            async () => {
                // Importa o store e chama setToken com mock
                const hash = 'mock-' + crypto.randomUUID();
                const expiresAt = Date.now() + 3_600_000;
                // Acessa o store Zustand via módulo (não via window)
                // Em dev, o secureStore persiste em localStorage
                const { secureSet } = await import('/src/lib/secureStore.ts');
                await secureSet('lattes_token', { hash, expiresAt });
                return hash;
            }
        """)

        # Aguarda a escrita no localStorage
        time.sleep(0.5)

        yield pg, token_hash

        browser.close()


# ── Testes de integridade do store ────────────────────────────────────────────

def test_token_not_in_localstorage_plain_text(page_with_session):
    """Dev browser: token em localStorage deve estar criptografado (não raw)."""
    page, token_hash = page_with_session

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
        raw_value = str(value)
        assert token_hash not in raw_value, (
            f"VAZAMENTO: hash raw encontrado em localStorage['{key}']"
        )
        # O valor deve ser um blob criptografado (base64:base64), não JSON legível
        if key.startswith("ld:"):
            try:
                parsed = json.loads(raw_value)
                # Se parseou como JSON com campo 'hash', é plain text — reprova
                assert "hash" not in parsed, (
                    f"VAZAMENTO: objeto token em plain text em localStorage['{key}']"
                )
            except (json.JSONDecodeError, TypeError):
                pass  # Não é JSON — esperado para blob criptografado


def test_token_hash_not_in_storage_values(page_with_session):
    """O hash gerado não deve aparecer em nenhum valor do localStorage."""
    page, token_hash = page_with_session

    all_values: list[str] = page.evaluate("""
        () => {
            const values = [];
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                values.push(localStorage.getItem(k) || '');
            }
            return values;
        }
    """)

    raw_uuid = token_hash.replace("mock-", "")
    for value in all_values:
        assert raw_uuid not in value, (
            f"VAZAMENTO: UUID do token encontrado em plain text no localStorage"
        )


def test_tauri_store_file_not_plain_text():
    """
    Tauri nativo: valida que o arquivo .dat em disco não contém JSON legível.
    Pula se nenhum arquivo de store for encontrado (ambiente dev browser).
    """
    store_file = next((p for p in STORE_LOCATIONS if p.exists()), None)

    if store_file is None:
        pytest.skip("Arquivo de store Tauri não encontrado — ambiente dev browser (OK)")

    content = store_file.read_text(encoding="utf-8", errors="replace")

    # Não deve ser JSON legível com campo 'hash'
    try:
        parsed = json.loads(content)
        for value in parsed.values() if isinstance(parsed, dict) else []:
            if isinstance(value, dict) and "hash" in value:
                pytest.fail(
                    f"VAZAMENTO: token em plain text no arquivo {store_file}"
                )
    except json.JSONDecodeError:
        pass  # Conteúdo não é JSON puro — criptografia funcionou

    # Não deve conter padrão UUID raw em nenhum lugar do arquivo
    uuids_found = UUID_PATTERN.findall(content)
    # Exclui possíveis UUIDs de metadados do próprio arquivo Tauri
    assert len(uuids_found) == 0 or all(len(u) < 36 for u in uuids_found), (
        f"VAZAMENTO: possível hash UUID em plain text no arquivo de store: {uuids_found[:2]}"
    )


def test_encrypted_blob_format(page_with_session):
    """
    O valor persistido deve ter formato de blob criptografado (base64:base64),
    não um JSON com campos legíveis.
    """
    page, _ = page_with_session

    ld_entries: dict = page.evaluate("""
        () => {
            const result = {};
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (k && k.startsWith('ld:')) {
                    result[k] = localStorage.getItem(k);
                }
            }
            return result;
        }
    """)

    for key, value in ld_entries.items():
        # Blob criptografado deve ter formato "base64:base64" (iv:ciphertext)
        raw = str(value).strip('"')
        # Remove aspas se o valor foi serializado como string JSON
        if raw.startswith('"') and raw.endswith('"'):
            raw = raw[1:-1]
        assert ":" in raw, (
            f"Blob em '{key}' não tem separador iv:cipher esperado"
        )
        iv_part, cipher_part = raw.split(":", 1)
        # Ambas as partes devem ser base64 válido (não JSON legível)
        assert not iv_part.startswith("{"), (
            f"VAZAMENTO: IV parece ser JSON plain text em '{key}'"
        )
        assert not cipher_part.startswith("{"), (
            f"VAZAMENTO: cipher parece ser JSON plain text em '{key}'"
        )
