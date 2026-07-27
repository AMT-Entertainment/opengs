use crate::db;
use crate::db::queries::{ServerDetail, ServerSummary};
use crate::providers::{self, ServerConfig};
use crate::state::{AppState, ChildHandle};
use std::sync::Arc;
use std::sync::Mutex;
use tauri::Emitter;
use tauri::State;

#[tauri::command]
pub fn get_servers(state: State<AppState>) -> Result<Vec<ServerSummary>, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    db::queries::list_servers(&conn).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn get_server(state: State<AppState>, id: String) -> Result<ServerDetail, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    db::queries::get_server(&conn, &id)
        .map_err(|e| e.to_string())?
        .ok_or_else(|| format!("Server {} not found", id))
}

#[tauri::command]
pub async fn create_server(
    state: State<'_, AppState>,
    config: ServerConfig,
) -> Result<ServerDetail, String> {
    let provider = providers::get_provider(&config.game_slug)
        .ok_or_else(|| format!("Unknown game: {}", config.game_slug))?;

    let id = uuid::Uuid::new_v4().to_string();
    let server_dir = format!("{}/servers/{}", state.data_dir, id);
    std::fs::create_dir_all(&server_dir).map_err(|e| e.to_string())?;

    let jar_path = format!("{}/server.jar", server_dir);
    provider
        .download_server(
            &config.version,
            config.loader.as_deref(),
            config.loader_version.as_deref(),
            std::path::Path::new(&jar_path),
        )
        .await
        .map_err(|e| e.to_string())?;

    let mut detail_config = config.clone();
    detail_config.server_dir = server_dir.clone();
    provider
        .generate_config(std::path::Path::new(&server_dir), &detail_config)
        .map_err(|e| e.to_string())?;

    let created_at = chrono::Utc::now().format("%Y-%m-%d %H:%M:%S").to_string();
    let updated_at = created_at.clone();

    let detail = ServerDetail {
        id: id.clone(),
        name: config.name.clone(),
        game_slug: config.game_slug.clone(),
        version: config.version.clone(),
        loader: config.loader.clone(),
        loader_version: config.loader_version.clone(),
        ram_mb: config.ram_mb,
        port: config.port,
        server_dir: server_dir.clone(),
        status: "stopped".into(),
        address: None,
        tunnel_type: Some("playit".into()),
        tunnel_config: None,
        custom_domain: None,
        invite_message: Some(String::new()),
        auto_backup: true,
        backup_interval: 360,
        created_at: created_at.clone(),
        updated_at,
    };

    let conn = state.db.lock().map_err(|e| e.to_string())?;
    db::queries::insert_server(&conn, &detail).map_err(|e| e.to_string())?;

    Ok(detail)
}

#[tauri::command]
pub async fn start_server(
    app_handle: tauri::AppHandle,
    state: State<'_, AppState>,
    id: String,
) -> Result<(), String> {
    let detail = {
        let conn = state.db.lock().map_err(|e| e.to_string())?;
        db::queries::get_server(&conn, &id)
            .map_err(|e| e.to_string())?
            .ok_or_else(|| format!("Server {} not found", id))?
    };

    let config = ServerConfig {
        name: detail.name.clone(),
        version: detail.version.clone(),
        loader: detail.loader.clone(),
        loader_version: detail.loader_version.clone(),
        ram_mb: detail.ram_mb,
        port: detail.port,
        server_dir: detail.server_dir.clone(),
        game_slug: detail.game_slug.clone(),
        properties: std::collections::HashMap::new(),
    };

    let provider = providers::get_provider(&detail.game_slug)
        .ok_or_else(|| format!("Unknown game: {}", detail.game_slug))?;

    let cmd = provider.start_command(&config);

    let mut child = std::process::Command::new(&cmd[0])
        .args(&cmd[1..])
        .current_dir(&detail.server_dir)
        .stdin(std::process::Stdio::piped())
        .stdout(std::process::Stdio::piped())
        .stderr(std::process::Stdio::piped())
        .spawn()
        .map_err(|e| format!("Failed to start server: {}", e))?;

    let (tx, _rx) = tokio::sync::mpsc::channel::<String>(256);

    let tx_clone = tx.clone();
    let child_id = id.clone();
    let stdout = child.stdout.take();
    let stderr = child.stderr.take();
    let emit_handle = app_handle.clone();

    tokio::spawn(async move {
        use std::io::Read;
        if let Some(mut stdout) = stdout {
            let mut buf = [0u8; 4096];
            while let Ok(n) = stdout.read(&mut buf) {
                if n == 0 {
                    break;
                }
                let s = String::from_utf8_lossy(&buf[..n]).to_string();
                let _ = tx_clone.try_send(s.clone());
                let _ = emit_handle.emit("console-output", serde_json::json!({
                    "serverId": child_id,
                    "data": s,
                }));
            }
        }
        if let Some(mut stderr) = stderr {
            let mut buf = [0u8; 4096];
            while let Ok(n) = stderr.read(&mut buf) {
                if n == 0 {
                    break;
                }
                let s = String::from_utf8_lossy(&buf[..n]).to_string();
                let _ = tx_clone.try_send(s.clone());
                let _ = emit_handle.emit("console-output", serde_json::json!({
                    "serverId": child_id,
                    "data": s,
                }));
            }
        }
    });

    let handle = ChildHandle {
        child: Arc::new(Mutex::new(child)),
        stdin: None,
        stdout_tx: tx,
        started_at: chrono::Utc::now(),
    };

    {
        let mut processes = state.processes.lock().map_err(|e| e.to_string())?;
        processes.insert(id.clone(), handle);
    }

    {
        let conn = state.db.lock().map_err(|e| e.to_string())?;
        db::queries::update_server_status(&conn, &id, "running").map_err(|e| e.to_string())?;
    }

    let _ = app_handle.emit("server-status-changed", serde_json::json!({
        "serverId": id,
        "status": "running",
    }));

    Ok(())
}

#[tauri::command]
pub fn stop_server(state: State<AppState>, id: String) -> Result<(), String> {
    let handle = {
        let mut processes = state.processes.lock().map_err(|e| e.to_string())?;
        processes.remove(&id)
    };

    if let Some(handle) = handle {
        let mut child = handle.child.lock().map_err(|e| e.to_string())?;

        #[cfg(unix)]
        {
            let pid = child.id() as i32;
            let _ = std::process::Command::new("kill")
                .args(["-TERM", &pid.to_string()])
                .status();
            std::thread::sleep(std::time::Duration::from_secs(10));
            let _ = child.kill();
            let _ = child.wait();
        }

        #[cfg(not(unix))]
        {
            let _ = child.kill();
            let _ = child.wait();
        }
    }

    {
        let conn = state.db.lock().map_err(|e| e.to_string())?;
        db::queries::update_server_status(&conn, &id, "stopped").map_err(|e| e.to_string())?;
    }

    Ok(())
}

#[tauri::command]
pub async fn restart_server(
    app_handle: tauri::AppHandle,
    state: State<'_, AppState>,
    id: String,
) -> Result<(), String> {
    stop_server(state.clone(), id.clone())?;
    tokio::time::sleep(std::time::Duration::from_secs(2)).await;
    start_server(app_handle, state, id).await
}

#[tauri::command]
pub fn delete_server(state: State<AppState>, id: String) -> Result<(), String> {
    {
        let mut processes = state.processes.lock().map_err(|e| e.to_string())?;
        if let Some(handle) = processes.remove(&id) {
            if let Ok(mut child) = handle.child.lock() {
                let _ = child.kill();
                let _ = child.wait();
            }
        }
    }

    let detail = {
        let conn = state.db.lock().map_err(|e| e.to_string())?;
        db::queries::get_server(&conn, &id)
            .map_err(|e| e.to_string())?
            .ok_or_else(|| format!("Server {} not found", id))?
    };

    std::fs::remove_dir_all(&detail.server_dir).ok();

    let conn = state.db.lock().map_err(|e| e.to_string())?;
    db::queries::delete_server(&conn, &id).map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub fn send_command(state: State<AppState>, id: String, command: String) -> Result<(), String> {
    let processes = state.processes.lock().map_err(|e| e.to_string())?;
    let handle = processes
        .get(&id)
        .ok_or_else(|| format!("Server {} is not running", id))?;

    if let Some(ref stdin) = handle.stdin {
        let mut stdin_lock = stdin.lock().map_err(|e| e.to_string())?;
        use std::io::Write;
        writeln!(stdin_lock, "{}", command).map_err(|e| e.to_string())?;
    }

    Ok(())
}

#[tauri::command]
pub fn get_console_log(
    state: State<AppState>,
    id: String,
    _lines: Option<usize>,
) -> Result<Vec<String>, String> {
    let _ = state;
    let _ = id;
    Ok(Vec::new())
}
