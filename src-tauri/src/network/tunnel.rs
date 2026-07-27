use crate::state::AppState;
use std::sync::Arc;
use std::sync::Mutex;

pub struct TunnelManager;

impl TunnelManager {
    pub fn new() -> Self {
        TunnelManager
    }

    pub async fn setup_playit_tunnel(
        &self,
        state: &AppState,
        server_id: &str,
    ) -> Result<String, String> {
        log::info!("Setting up playit.gg tunnel for server {}", server_id);

        let playit_dir = format!("{}/playit", state.data_dir);
        std::fs::create_dir_all(&playit_dir).map_err(|e| e.to_string())?;

        let agent_path = format!("{}/playit/playit-agent", state.data_dir);

        if !std::path::Path::new(&agent_path).exists() {
            log::info!("playit.gg agent not found at {}, need to download", agent_path);
            return Err("playit.gg agent not downloaded yet".into());
        }

        let child = std::process::Command::new(&agent_path)
            .args(["--secret_path", &format!("{}/playit", state.data_dir)])
            .stdout(std::process::Stdio::piped())
            .stderr(std::process::Stdio::piped())
            .spawn()
            .map_err(|e| format!("Failed to start playit agent: {}", e))?;

        let handle = crate::state::TunnelHandle {
            child: Arc::new(Mutex::new(child)),
            address: None,
        };

        {
            let mut tunnels = state.tunnels.lock().map_err(|e| e.to_string())?;
            tunnels.insert(server_id.to_string(), handle);
        }

        Ok("playit.gg tunnel starting...".into())
    }

    pub async fn stop_tunnel(&self, state: &AppState, server_id: &str) -> Result<(), String> {
        let handle = {
            let mut tunnels = state.tunnels.lock().map_err(|e| e.to_string())?;
            tunnels.remove(server_id)
        };

        if let Some(handle) = handle {
            if let Ok(mut child) = handle.child.lock() {
                let _ = child.kill();
                let _ = child.wait();
            }
        }

        Ok(())
    }
}
