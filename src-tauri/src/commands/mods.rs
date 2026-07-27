use crate::state::AppState;
use serde::{Deserialize, Serialize};
use tauri::State;
use tauri_plugin_dialog::DialogExt;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ModInfo {
    pub name: String,
    pub version: String,
    pub enabled: bool,
    pub size_bytes: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ModrinthResult {
    pub mod_id: String,
    pub title: String,
    pub description: String,
    pub author: String,
    pub download_url: Option<String>,
    pub versions: Vec<String>,
}

#[tauri::command]
pub fn get_mods(state: State<AppState>, id: String) -> Result<Vec<ModInfo>, String> {
    let detail = {
        let conn = state.db.lock().map_err(|e| e.to_string())?;
        crate::db::queries::get_server(&conn, &id)
            .map_err(|e| e.to_string())?
            .ok_or_else(|| format!("Server {} not found", id))?
    };

    let mods_dir = std::path::Path::new(&detail.server_dir).join("mods");
    if !mods_dir.exists() {
        return Ok(Vec::new());
    }

    let mut mods = Vec::new();
    for entry in std::fs::read_dir(&mods_dir).map_err(|e| e.to_string())? {
        let entry = entry.map_err(|e| e.to_string())?;
        let path = entry.path();
        if path.extension().map(|e| e == "jar").unwrap_or(false) {
            let name = path
                .file_stem()
                .unwrap_or_default()
                .to_string_lossy()
                .to_string();
            let size = std::fs::metadata(&path).ok().map(|m| m.len() as i64);
            mods.push(ModInfo {
                name,
                version: "unknown".into(),
                enabled: true,
                size_bytes: size,
            });
        }
    }

    Ok(mods)
}

#[tauri::command]
pub async fn add_mod(
    app_handle: tauri::AppHandle,
    state: State<'_, AppState>,
    id: String,
) -> Result<ModInfo, String> {
    let detail = {
        let conn = state.db.lock().map_err(|e| e.to_string())?;
        crate::db::queries::get_server(&conn, &id)
            .map_err(|e| e.to_string())?
            .ok_or_else(|| format!("Server {} not found", id))?
    };

    let file = app_handle
        .dialog()
        .file()
        .add_filter("Mod", &["jar"])
        .blocking_pick_file();

    match file {
        Some(path) => {
            let mods_dir = std::path::Path::new(&detail.server_dir).join("mods");
            std::fs::create_dir_all(&mods_dir).map_err(|e| e.to_string())?;
            let source = path
                .as_path()
                .ok_or_else(|| "Invalid file path".to_string())?;
            let file_name = source
                .file_name()
                .ok_or_else(|| "Invalid file name".to_string())?;
            let dest = mods_dir.join(file_name);
            std::fs::copy(source, &dest).map_err(|e| e.to_string())?;
            let file_name = dest
                .file_stem()
                .unwrap_or_default()
                .to_string_lossy()
                .to_string();
            let size = std::fs::metadata(&dest).ok().map(|m| m.len() as i64);
            Ok(ModInfo {
                name: file_name,
                version: "unknown".into(),
                enabled: true,
                size_bytes: size,
            })
        }
        None => Err("File selection cancelled".into()),
    }
}

#[tauri::command]
pub fn remove_mod(state: State<AppState>, id: String, mod_name: String) -> Result<(), String> {
    let detail = {
        let conn = state.db.lock().map_err(|e| e.to_string())?;
        crate::db::queries::get_server(&conn, &id)
            .map_err(|e| e.to_string())?
            .ok_or_else(|| format!("Server {} not found", id))?
    };

    let mods_dir = std::path::Path::new(&detail.server_dir).join("mods");
    for entry in std::fs::read_dir(&mods_dir).map_err(|e| e.to_string())? {
        let entry = entry.map_err(|e| e.to_string())?;
        let path = entry.path();
        if path
            .file_stem()
            .map(|s| s == mod_name.as_str())
            .unwrap_or(false)
        {
            std::fs::remove_file(&path).map_err(|e| e.to_string())?;
            return Ok(());
        }
    }

    Err(format!("Mod '{}' not found", mod_name))
}

#[tauri::command]
pub async fn search_modrinth(
    query: String,
    _version: String,
) -> Result<Vec<ModrinthResult>, String> {
    let url = format!(
        "https://api.modrinth.com/v2/search?query={}&facets=[[\"project_type:mod\"]]&limit=20",
        urlencoding(&query)
    );

    let resp: serde_json::Value = reqwest::get(&url)
        .await
        .map_err(|e| e.to_string())?
        .json()
        .await
        .map_err(|e| e.to_string())?;

    let hits = resp["hits"]
        .as_array()
        .ok_or_else(|| "Invalid response".to_string())?;

    let mut results = Vec::new();
    for hit in hits {
        let versions: Vec<String> = hit["versions"]
            .as_array()
            .map(|arr| {
                arr.iter()
                    .filter_map(|v| v.as_str().map(|s| s.to_string()))
                    .collect()
            })
            .unwrap_or_default();

        results.push(ModrinthResult {
            mod_id: hit["project_id"].as_str().unwrap_or("").to_string(),
            title: hit["title"].as_str().unwrap_or("").to_string(),
            description: hit["description"].as_str().unwrap_or("").to_string(),
            author: hit["author"].as_str().unwrap_or("").to_string(),
            download_url: hit["icon_url"].as_str().map(|s| s.to_string()),
            versions,
        });
    }

    Ok(results)
}

#[tauri::command]
pub async fn install_modrinth_mod(
    state: State<'_, AppState>,
    id: String,
    mod_id: String,
) -> Result<ModInfo, String> {
    let detail = {
        let conn = state.db.lock().map_err(|e| e.to_string())?;
        crate::db::queries::get_server(&conn, &id)
            .map_err(|e| e.to_string())?
            .ok_or_else(|| format!("Server {} not found", id))?
    };

    let version_url = format!("https://api.modrinth.com/v2/project/{}/version", mod_id);
    let versions: serde_json::Value = reqwest::get(&version_url)
        .await
        .map_err(|e| e.to_string())?
        .json()
        .await
        .map_err(|e| e.to_string())?;

    let latest = versions
        .as_array()
        .and_then(|arr| arr.first())
        .ok_or_else(|| "No versions found".to_string())?;

    let files = latest["files"]
        .as_array()
        .ok_or_else(|| "No files found".to_string())?;

    let file = files
        .first()
        .ok_or_else(|| "No downloadable file".to_string())?;

    let download_url = file["url"]
        .as_str()
        .ok_or_else(|| "No download URL".to_string())?;
    let filename = file["filename"]
        .as_str()
        .ok_or_else(|| "No filename".to_string())?;

    let mods_dir = std::path::Path::new(&detail.server_dir).join("mods");
    std::fs::create_dir_all(&mods_dir).map_err(|e| e.to_string())?;

    let dest = mods_dir.join(filename);
    let response = reqwest::get(download_url)
        .await
        .map_err(|e| e.to_string())?;
    let bytes = response.bytes().await.map_err(|e| e.to_string())?;
    std::fs::write(&dest, bytes).map_err(|e| e.to_string())?;

    let file_name = dest
        .file_stem()
        .unwrap_or_default()
        .to_string_lossy()
        .to_string();
    let size = std::fs::metadata(&dest).ok().map(|m| m.len() as i64);

    let version_str = latest["version_number"]
        .as_str()
        .unwrap_or("unknown")
        .to_string();

    Ok(ModInfo {
        name: file_name,
        version: version_str,
        enabled: true,
        size_bytes: size,
    })
}

fn urlencoding(s: &str) -> String {
    s.as_bytes()
        .iter()
        .map(|&c| match c {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                (c as char).to_string()
            }
            b' ' => "+".to_string(),
            _ => format!("%{:02X}", c),
        })
        .collect()
}
