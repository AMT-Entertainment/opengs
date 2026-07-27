use crate::state::AppState;
use serde::{Deserialize, Serialize};
use std::path::Path;
use tauri::State;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Backup {
    pub id: String,
    pub server_id: String,
    pub path: String,
    pub size_bytes: i64,
    pub created_at: String,
}

#[tauri::command]
pub fn create_backup(state: State<AppState>, id: String) -> Result<Backup, String> {
    let detail = {
        let conn = state.db.lock().map_err(|e| e.to_string())?;
        crate::db::queries::get_server(&conn, &id)
            .map_err(|e| e.to_string())?
            .ok_or_else(|| format!("Server {} not found", id))?
    };

    let backup_id = uuid::Uuid::new_v4().to_string();
    let backup_path = format!(
        "{}/backups/{}-{}.tar.gz",
        state.data_dir,
        id,
        chrono::Utc::now().format("%Y%m%d%H%M%S")
    );

    let server_path = Path::new(&detail.server_dir);
    let tar_file = std::fs::File::create(&backup_path).map_err(|e| e.to_string())?;
    let enc = flate2::write::GzEncoder::new(tar_file, flate2::Compression::default());
    let mut tar_builder = tar::Builder::new(enc);

    for entry in std::fs::read_dir(server_path).map_err(|e| e.to_string())? {
        let entry = entry.map_err(|e| e.to_string())?;
        let path = entry.path();
        if path.is_file() {
            let relative = path
                .strip_prefix(server_path)
                .map_err(|e| e.to_string())?;
            tar_builder
                .append_path_with_name(&path, relative)
                .map_err(|e| e.to_string())?;
        }
    }

    let size_bytes = std::fs::metadata(&backup_path)
        .map(|m| m.len() as i64)
        .unwrap_or(0);

    let created_at = chrono::Utc::now().format("%Y-%m-%d %H:%M:%S").to_string();

    {
        let conn = state.db.lock().map_err(|e| e.to_string())?;
        conn.execute(
            "INSERT INTO backups (id, server_id, path, size_bytes, created_at) VALUES (?1, ?2, ?3, ?4, ?5)",
            rusqlite::params![backup_id, id, backup_path, size_bytes, created_at],
        )
        .map_err(|e| e.to_string())?;
    }

    Ok(Backup {
        id: backup_id,
        server_id: id,
        path: backup_path,
        size_bytes,
        created_at,
    })
}

#[tauri::command]
pub fn restore_backup(
    state: State<AppState>,
    id: String,
    backup_id: String,
) -> Result<(), String> {
    let backup: Backup = {
        let conn = state.db.lock().map_err(|e| e.to_string())?;
        let mut stmt = conn
            .prepare("SELECT id, server_id, path, size_bytes, created_at FROM backups WHERE id = ?1 AND server_id = ?2")
            .map_err(|e| e.to_string())?;
        stmt.query_row(rusqlite::params![backup_id, id], |row| {
            Ok(Backup {
                id: row.get(0)?,
                server_id: row.get(1)?,
                path: row.get(2)?,
                size_bytes: row.get(3)?,
                created_at: row.get(4)?,
            })
        })
        .map_err(|e| e.to_string())?
    };

    let detail = {
        let conn = state.db.lock().map_err(|e| e.to_string())?;
        crate::db::queries::get_server(&conn, &id)
            .map_err(|e| e.to_string())?
            .ok_or_else(|| format!("Server {} not found", id))?
    };

    let backup_path = Path::new(&backup.path);
    let server_dir = Path::new(&detail.server_dir);

    if !backup_path.exists() {
        return Err("Backup file not found".into());
    }

    let tar_file = std::fs::File::open(backup_path).map_err(|e| e.to_string())?;
    let dec = flate2::read::GzDecoder::new(tar_file);
    let mut archive = tar::Archive::new(dec);
    archive
        .unpack(server_dir)
        .map_err(|e| format!("Failed to restore backup: {}", e))?;

    Ok(())
}

#[tauri::command]
pub fn get_backups(state: State<AppState>, id: String) -> Result<Vec<Backup>, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn
        .prepare("SELECT id, server_id, path, size_bytes, created_at FROM backups WHERE server_id = ?1 ORDER BY created_at DESC")
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map(rusqlite::params![id], |row| {
            Ok(Backup {
                id: row.get(0)?,
                server_id: row.get(1)?,
                path: row.get(2)?,
                size_bytes: row.get(3)?,
                created_at: row.get(4)?,
            })
        })
        .map_err(|e| e.to_string())?;

    let mut out = Vec::new();
    for r in rows {
        out.push(r.map_err(|e| e.to_string())?);
    }
    Ok(out)
}

#[tauri::command]
pub fn delete_backup(
    state: State<AppState>,
    id: String,
    backup_id: String,
) -> Result<(), String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    let backup: Backup = {
        let mut stmt = conn
            .prepare("SELECT id, server_id, path, size_bytes, created_at FROM backups WHERE id = ?1 AND server_id = ?2")
            .map_err(|e| e.to_string())?;
        stmt.query_row(rusqlite::params![backup_id, id], |row| {
            Ok(Backup {
                id: row.get(0)?,
                server_id: row.get(1)?,
                path: row.get(2)?,
                size_bytes: row.get(3)?,
                created_at: row.get(4)?,
            })
        })
        .map_err(|e| e.to_string())?
    };

    std::fs::remove_file(&backup.path).ok();

    conn.execute(
        "DELETE FROM backups WHERE id = ?1",
        rusqlite::params![backup_id],
    )
    .map_err(|e| e.to_string())?;

    Ok(())
}
