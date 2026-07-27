use crate::state::AppState;
use serde::Serialize;
use tauri::State;

#[derive(Debug, Clone, Serialize, serde::Deserialize)]
pub struct CachedVersions {
    pub game_slug: String,
    pub versions: Vec<crate::providers::Version>,
    pub fetched_at: String,
}

#[tauri::command]
pub async fn fetch_versions(
    state: State<'_, AppState>,
    game_slug: String,
) -> Result<Vec<crate::providers::Version>, String> {
    {
        let conn = state.db.lock().map_err(|e| e.to_string())?;
        let mut stmt = conn
            .prepare("SELECT version_data FROM version_cache WHERE game_slug = ?1")
            .map_err(|e| e.to_string())?;
        let result: Option<String> = stmt
            .query_row(rusqlite::params![game_slug], |row| row.get(0))
            .ok();

        if let Some(json) = result {
            if let Ok(cached) = serde_json::from_str::<CachedVersions>(&json) {
                let now = chrono::Utc::now();
                let fetched = chrono::NaiveDateTime::parse_from_str(
                    &cached.fetched_at,
                    "%Y-%m-%d %H:%M:%S",
                )
                .unwrap_or(chrono::NaiveDateTime::MIN);
                let fetched_utc = fetched.and_utc();
                if (now - fetched_utc).num_minutes() < 30 {
                    return Ok(cached.versions);
                }
            }
        }
    }

    let provider = crate::providers::get_provider(&game_slug)
        .ok_or_else(|| format!("Unknown game: {}", game_slug))?;

    let versions = provider.fetch_versions().await.map_err(|e| e.to_string())?;

    let cached = CachedVersions {
        game_slug: game_slug.clone(),
        versions: versions.clone(),
        fetched_at: chrono::Utc::now().format("%Y-%m-%d %H:%M:%S").to_string(),
    };

    let json = serde_json::to_string(&cached).map_err(|e| e.to_string())?;

    {
        let conn = state.db.lock().map_err(|e| e.to_string())?;
        conn.execute(
            "INSERT OR REPLACE INTO version_cache (game_slug, version_data, fetched_at) VALUES (?1, ?2, datetime('now'))",
            rusqlite::params![game_slug, json],
        )
        .map_err(|e| e.to_string())?;
    }

    Ok(versions)
}
