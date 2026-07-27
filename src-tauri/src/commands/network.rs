use crate::state::AppState;
use serde::Serialize;
use tauri::State;

#[derive(Debug, Clone, Serialize)]
pub struct NetworkStatus {
    pub address: Option<String>,
    pub tunnel_type: String,
    pub tunnel_active: bool,
    pub upnp_available: bool,
}

#[tauri::command]
pub fn get_network_status(state: State<AppState>, id: String) -> Result<NetworkStatus, String> {
    let tunnels = state.tunnels.lock().map_err(|e| e.to_string())?;
    let tunnel = tunnels.get(&id);

    Ok(NetworkStatus {
        address: tunnel.and_then(|t| t.address.clone()),
        tunnel_type: "playit".into(),
        tunnel_active: tunnel.is_some(),
        upnp_available: false,
    })
}

#[tauri::command]
pub async fn setup_network(
    state: State<'_, AppState>,
    id: String,
) -> Result<String, String> {
    let _ = state;
    log::info!("Setting up network for server {}: falling back to playit.gg tunnel", id);
    Err("Not implemented yet".into())
}
