// OAuth Loopback Server — Step 4.2
//
// Sobe um servidor HTTP local em 127.0.0.1:14300 (one-shot), espera o
// redirect do Google com ?code=..., devolve uma página de sucesso simples
// e fecha. Retorna o code ao frontend via Promise.
//
// Timeout: 5 minutos. Se o usuário não autorizar, retorna erro.

use std::sync::mpsc;
use std::thread;
use std::time::Duration;

use tiny_http::{Header, Response, Server};

const LOOPBACK_PORT: u16 = 14300;
const TIMEOUT_SECS: u64 = 300;

const SUCCESS_HTML: &str = r#"<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <title>LattesDirector — Autorização concluída</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; background: #0a0a0a; color: #fafafa; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }
    .card { background: rgba(255,255,255,0.05); backdrop-filter: blur(20px); border: 1px solid rgba(255,255,255,0.1); padding: 40px; border-radius: 16px; text-align: center; max-width: 420px; }
    h1 { font-size: 24px; margin: 0 0 12px; font-weight: 600; }
    p { color: #a0a0a0; margin: 0; line-height: 1.6; }
  </style>
</head>
<body>
  <div class="card">
    <h1>✅ Autorização concluída</h1>
    <p>Você pode fechar esta janela e voltar ao LattesDirector.</p>
  </div>
</body>
</html>"#;

const ERROR_HTML_PREFIX: &str = r#"<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>Erro</title></head>
<body style="font-family:sans-serif;background:#0a0a0a;color:#fafafa;padding:40px;">
<h1>❌ Erro na autorização</h1><p>"#;

const ERROR_HTML_SUFFIX: &str = "</p></body></html>";

/// Resultado do fluxo OAuth — code recebido OU erro reportado pelo Google.
enum OAuthOutcome {
  Code(String),
  Error(String),
}

/// Sobe o servidor loopback, aguarda o callback do Google e devolve o `code`.
///
/// Bloqueia até receber o callback OU atingir o timeout.
#[tauri::command]
pub async fn start_oauth_loopback() -> Result<String, String> {
  let (tx, rx) = mpsc::channel::<OAuthOutcome>();

  // Spawn thread: servidor HTTP one-shot
  thread::spawn(move || {
    let server = match Server::http(format!("127.0.0.1:{LOOPBACK_PORT}")) {
      Ok(s) => s,
      Err(e) => {
        let _ = tx.send(OAuthOutcome::Error(format!("falha ao subir servidor loopback: {e}")));
        return;
      }
    };

    // Aceita exatamente UMA requisição (a do callback do Google)
    for request in server.incoming_requests() {
      let url = request.url().to_string();

      // Parse query string: tudo após o '?'
      let query = url.split_once('?').map(|(_, q)| q).unwrap_or("");

      let mut code: Option<String> = None;
      let mut error: Option<String> = None;

      for pair in query.split('&') {
        if let Some((k, v)) = pair.split_once('=') {
          let decoded = urldecode(v);
          match k {
            "code"  => code  = Some(decoded),
            "error" => error = Some(decoded),
            _ => {}
          }
        }
      }

      // Responde ao browser
      let response = if let Some(err) = &error {
        let body = format!("{ERROR_HTML_PREFIX}{err}{ERROR_HTML_SUFFIX}");
        Response::from_string(body).with_header(html_header())
      } else if code.is_some() {
        Response::from_string(SUCCESS_HTML).with_header(html_header())
      } else {
        Response::from_string("missing code").with_status_code(400)
      };

      let _ = request.respond(response);

      // Notifica e encerra (one-shot)
      let outcome = if let Some(err) = error {
        OAuthOutcome::Error(err)
      } else if let Some(c) = code {
        OAuthOutcome::Code(c)
      } else {
        OAuthOutcome::Error("callback sem code".to_string())
      };

      let _ = tx.send(outcome);
      break;
    }
  });

  // Aguarda outcome com timeout
  match rx.recv_timeout(Duration::from_secs(TIMEOUT_SECS)) {
    Ok(OAuthOutcome::Code(c))    => Ok(c),
    Ok(OAuthOutcome::Error(e))   => Err(e),
    Err(_) => Err(format!("timeout: nenhum callback recebido em {TIMEOUT_SECS}s")),
  }
}

fn html_header() -> Header {
  // unwrap seguro: literais válidos
  Header::from_bytes(&b"Content-Type"[..], &b"text/html; charset=utf-8"[..]).unwrap()
}

/// Decodifica percent-encoding e troca '+' por espaço (form-urlencoded).
/// Implementação manual mínima — sem dependência extra.
fn urldecode(input: &str) -> String {
  let bytes = input.as_bytes();
  let mut out = Vec::with_capacity(bytes.len());
  let mut i = 0;
  while i < bytes.len() {
    match bytes[i] {
      b'+' => { out.push(b' '); i += 1; }
      b'%' if i + 2 < bytes.len() => {
        let hex = &input[i + 1..i + 3];
        match u8::from_str_radix(hex, 16) {
          Ok(b) => { out.push(b); i += 3; }
          Err(_) => { out.push(bytes[i]); i += 1; }
        }
      }
      b => { out.push(b); i += 1; }
    }
  }
  String::from_utf8_lossy(&out).into_owned()
}
