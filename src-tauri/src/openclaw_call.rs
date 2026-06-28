// OpenClaw Gateway proxy via CLI subprocess — Step 4.2 (pivô)
//
// O gateway exige device pairing Ed25519 que é caro de implementar no browser.
// Em vez de WebSocket direto, delegamos ao CLI `openclaw` que JÁ está pareado
// pelo onboard. Cada chamada vira `openclaw gateway call <method> --params ...`
// e devolvemos o stdout JSON ao frontend.

use std::process::Command;

const CALL_TIMEOUT_MS: &str = "60000";

/// Invoca um método arbitrário no gateway OpenClaw via CLI subprocess.
/// `params_json` é uma string JSON (objeto) que vai como `--params`.
/// Retorna o stdout (JSON) do CLI, que o frontend faz parse.
#[tauri::command]
pub async fn openclaw_call(method: String, params_json: String) -> Result<String, String> {
  // Tauri usa tokio — bloquear no executor é ruim. Move para thread pool.
  tauri::async_runtime::spawn_blocking(move || {
    let output = Command::new("openclaw")
      .args([
        "gateway", "call", &method,
        "--json",
        "--params", &params_json,
        "--timeout", CALL_TIMEOUT_MS,
      ])
      .output()
      .map_err(|e| format!("failed to spawn openclaw CLI: {e}"))?;

    if !output.status.success() {
      let stderr = String::from_utf8_lossy(&output.stderr);
      let stdout = String::from_utf8_lossy(&output.stdout);
      return Err(format!(
        "openclaw CLI failed (exit {}): stderr={} stdout={}",
        output.status.code().unwrap_or(-1),
        stderr.trim(),
        stdout.trim(),
      ));
    }

    Ok(String::from_utf8_lossy(&output.stdout).into_owned())
  })
  .await
  .map_err(|e| format!("task join error: {e}"))?
}
