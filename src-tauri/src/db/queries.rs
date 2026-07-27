use rusqlite::{params, Connection, Result as SqlResult};

#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct ServerSummary {
    pub id: String,
    pub name: String,
    pub game_slug: String,
    pub version: String,
    pub loader: Option<String>,
    pub status: String,
    pub address: Option<String>,
    pub player_count: Option<i32>,
    pub created_at: String,
}

#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct ServerDetail {
    pub id: String,
    pub name: String,
    pub game_slug: String,
    pub version: String,
    pub loader: Option<String>,
    pub loader_version: Option<String>,
    pub ram_mb: i32,
    pub port: i32,
    pub server_dir: String,
    pub status: String,
    pub address: Option<String>,
    pub tunnel_type: Option<String>,
    pub tunnel_config: Option<String>,
    pub custom_domain: Option<String>,
    pub invite_message: Option<String>,
    pub auto_backup: bool,
    pub backup_interval: i32,
    pub created_at: String,
    pub updated_at: String,
}

pub fn list_servers(conn: &Connection) -> SqlResult<Vec<ServerSummary>> {
    let mut stmt = conn.prepare(
        "SELECT id, name, game_slug, version, loader, status, address, created_at FROM servers ORDER BY created_at DESC",
    )?;
    let rows = stmt.query_map([], |row| {
        Ok(ServerSummary {
            id: row.get(0)?,
            name: row.get(1)?,
            game_slug: row.get(2)?,
            version: row.get(3)?,
            loader: row.get(4)?,
            status: row.get(5)?,
            address: row.get(6)?,
            player_count: None,
            created_at: row.get(7)?,
        })
    })?;
    let mut out = Vec::new();
    for r in rows {
        out.push(r?);
    }
    Ok(out)
}

pub fn get_server(conn: &Connection, id: &str) -> SqlResult<Option<ServerDetail>> {
    let mut stmt = conn.prepare(
        "SELECT id, name, game_slug, version, loader, loader_version, ram_mb, port, \
                server_dir, status, address, tunnel_type, tunnel_config, custom_domain, \
                invite_message, auto_backup, backup_interval, created_at, updated_at \
         FROM servers WHERE id = ?1",
    )?;
    let mut rows = stmt.query_map(params![id], |row| {
        Ok(ServerDetail {
            id: row.get(0)?,
            name: row.get(1)?,
            game_slug: row.get(2)?,
            version: row.get(3)?,
            loader: row.get(4)?,
            loader_version: row.get(5)?,
            ram_mb: row.get(6)?,
            port: row.get(7)?,
            server_dir: row.get(8)?,
            status: row.get(9)?,
            address: row.get(10)?,
            tunnel_type: row.get(11)?,
            tunnel_config: row.get(12)?,
            custom_domain: row.get(13)?,
            invite_message: row.get(14)?,
            auto_backup: row.get::<_, i32>(15)? != 0,
            backup_interval: row.get(16)?,
            created_at: row.get(17)?,
            updated_at: row.get(18)?,
        })
    })?;
    match rows.next() {
        Some(r) => Ok(Some(r?)),
        None => Ok(None),
    }
}

pub fn insert_server(conn: &Connection, server: &ServerDetail) -> SqlResult<()> {
    conn.execute(
        "INSERT INTO servers (id, name, game_slug, version, loader, loader_version, ram_mb, port, \
                            server_dir, status, address, tunnel_type, tunnel_config, custom_domain, \
                            invite_message, auto_backup, backup_interval, created_at, updated_at) \
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19)",
        params![
            server.id, server.name, server.game_slug, server.version,
            server.loader, server.loader_version, server.ram_mb, server.port,
            server.server_dir, server.status, server.address, server.tunnel_type,
            server.tunnel_config, server.custom_domain, server.invite_message,
            server.auto_backup as i32, server.backup_interval,
            server.created_at, server.updated_at,
        ],
    )?;
    Ok(())
}

pub fn update_server_status(conn: &Connection, id: &str, status: &str) -> SqlResult<()> {
    conn.execute(
        "UPDATE servers SET status = ?1, updated_at = datetime('now') WHERE id = ?2",
        params![status, id],
    )?;
    Ok(())
}

pub fn update_server_address(conn: &Connection, id: &str, address: &str) -> SqlResult<()> {
    conn.execute(
        "UPDATE servers SET address = ?1, updated_at = datetime('now') WHERE id = ?2",
        params![address, id],
    )?;
    Ok(())
}

pub fn update_server_config(conn: &Connection, id: &str, config: &ServerDetail) -> SqlResult<()> {
    conn.execute(
        "UPDATE servers SET name=?1, version=?2, loader=?3, loader_version=?4, ram_mb=?5, \
                           port=?6, tunnel_type=?7, tunnel_config=?8, custom_domain=?9, \
                           invite_message=?10, auto_backup=?11, backup_interval=?12, \
                           updated_at = datetime('now') WHERE id=?13",
        params![
            config.name, config.version, config.loader, config.loader_version,
            config.ram_mb, config.port, config.tunnel_type, config.tunnel_config,
            config.custom_domain, config.invite_message,
            config.auto_backup as i32, config.backup_interval, id,
        ],
    )?;
    Ok(())
}

pub fn delete_server(conn: &Connection, id: &str) -> SqlResult<()> {
    conn.execute("DELETE FROM servers WHERE id = ?1", params![id])?;
    Ok(())
}
