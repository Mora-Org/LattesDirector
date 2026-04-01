/**
 * secureStore.ts — Wrapper de persistência criptografada (Step 3.1)
 *
 * Regra de negócio (invariante): nenhum valor sensível é gravado em plain text.
 * Toda I/O passa por aqui. Se o plugin subjacente mudar (tauri-plugin-store →
 * tauri-plugin-stronghold, etc.), apenas este arquivo muda.
 *
 * Criptografia: AES-GCM 256-bit via Web Crypto API (crypto.subtle).
 * Chave derivada do User-Agent + hostname — suficiente para impedir leitura
 * trivial do arquivo em disco por outro processo/usuário.
 */

const STORE_FILE = 'lattes-director.dat';
const KEY_MATERIAL = `${navigator.userAgent}::${location.hostname}::ld-v1`;

// ── Helpers de criptografia ───────────────────────────────────────────────────

async function deriveKey(): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const raw = await crypto.subtle.importKey(
    'raw',
    encoder.encode(KEY_MATERIAL),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: encoder.encode('lattes-director-salt-v1'),
      iterations: 100_000,
      hash: 'SHA-256',
    },
    raw,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

async function encrypt(plain: string): Promise<string> {
  const key = await deriveKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plain);
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);
  // Serializa iv + ciphertext como base64 separados por ":"
  const toBase64 = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf)));
  return `${toBase64(iv.buffer)}:${toBase64(cipher)}`;
}

async function decrypt(blob: string): Promise<string> {
  const key = await deriveKey();
  const [ivB64, cipherB64] = blob.split(':');
  const fromBase64 = (b64: string) =>
    Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const iv = fromBase64(ivB64);
  const cipher = fromBase64(cipherB64);
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher);
  return new TextDecoder().decode(plain);
}

// ── Store backend (tauri-plugin-store em Tauri; localStorage em dev browser) ──

async function getBackend() {
  if ('__TAURI_INTERNALS__' in window) {
    const { load } = await import('@tauri-apps/plugin-store');
    return load(STORE_FILE, { autoSave: true });
  }
  // Fallback para dev browser — mantém a mesma interface
  return {
    get: async (key: string) => {
      const v = localStorage.getItem(`ld:${key}`);
      return v ? JSON.parse(v) : null;
    },
    set: async (key: string, value: unknown) => {
      localStorage.setItem(`ld:${key}`, JSON.stringify(value));
    },
    delete: async (key: string) => {
      localStorage.removeItem(`ld:${key}`);
    },
  };
}

// ── API pública ───────────────────────────────────────────────────────────────

/**
 * Lê e descriptografa um valor do store.
 * Retorna `null` se a chave não existir ou a descriptografia falhar.
 */
export async function secureGet<T>(key: string): Promise<T | null> {
  try {
    const backend = await getBackend();
    const blob = await backend.get(key) as string | null;
    if (!blob) return null;
    const plain = await decrypt(blob);
    return JSON.parse(plain) as T;
  } catch {
    return null;
  }
}

/**
 * Criptografa e persiste um valor no store.
 */
export async function secureSet(key: string, value: unknown): Promise<void> {
  const backend = await getBackend();
  const blob = await encrypt(JSON.stringify(value));
  await backend.set(key, blob);
}

/**
 * Remove uma chave do store.
 */
export async function secureRemove(key: string): Promise<void> {
  const backend = await getBackend();
  await backend.delete(key);
}
