use crate::db::queries::ServerDetail;
use crate::state::AppState;
use serde::Serialize;
use sysinfo::{Pid, System};
use tauri::State;

#[derive(Debug, Clone, Serialize)]
pub struct ResourceUsage {
    pub cpu_percent: f32,
    pub memory_mb: u64,
    pub uptime_seconds: u64,
}

#[tauri::command]
pub fn update_server_config(
    state: State<AppState>,
    id: String,
    config: ServerDetail,
) -> Result<(), String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    crate::db::queries::update_server_config(&conn, &id, &config).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn get_resource_usage(
    state: State<AppState>,
    id: String,
) -> Result<ResourceUsage, String> {
    let pid = {
        let processes = state.processes.lock().map_err(|e| e.to_string())?;
        processes.get(&id).map(|h| {
            if let Ok(child) = h.child.lock() {
                child.id() as u32
            } else {
                0
            }
        })
    };

    match pid {
        Some(pid) if pid > 0 => {
            let mut system = System::new();
            system.refresh_process(Pid::from_u32(pid));

            if let Some(process) = system.process(Pid::from_u32(pid)) {
                return Ok(ResourceUsage {
                    cpu_percent: process.cpu_usage(),
                    memory_mb: process.memory() / 1024 / 1024,
                    uptime_seconds: process.run_time(),
                });
            }

            Ok(ResourceUsage {
                cpu_percent: 0.0,
                memory_mb: 0,
                uptime_seconds: 0,
            })
        }
        _ => Ok(ResourceUsage {
            cpu_percent: 0.0,
            memory_mb: 0,
            uptime_seconds: 0,
        }),
    }
}
