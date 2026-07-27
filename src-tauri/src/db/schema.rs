use rusqlite::Connection;

pub fn initialize(conn: &Connection) -> Result<(), rusqlite::Error> {
    conn.execute_batch(
        "
        CREATE TABLE IF NOT EXISTS servers (
            id              TEXT PRIMARY KEY,
            name            TEXT NOT NULL,
            game_slug       TEXT NOT NULL,
            version         TEXT NOT NULL,
            loader          TEXT,
            loader_version  TEXT,
            ram_mb          INTEGER NOT NULL DEFAULT 4096,
            port            INTEGER NOT NULL,
            server_dir      TEXT NOT NULL,
            status          TEXT NOT NULL DEFAULT 'stopped',
            address         TEXT,
            tunnel_type     TEXT DEFAULT 'playit',
            tunnel_config   TEXT,
            custom_domain   TEXT,
            invite_message  TEXT DEFAULT '',
            auto_backup     INTEGER DEFAULT 1,
            backup_interval INTEGER DEFAULT 360,
            created_at      TEXT NOT NULL DEFAULT (datetime('now')),
            updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS backups (
            id              TEXT PRIMARY KEY,
            server_id       TEXT NOT NULL REFERENCES servers(id) ON DELETE CASCADE,
            path            TEXT NOT NULL,
            size_bytes      INTEGER NOT NULL,
            created_at      TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS version_cache (
            game_slug       TEXT PRIMARY KEY,
            version_data    TEXT NOT NULL,
            fetched_at      TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE INDEX IF NOT EXISTS idx_servers_status ON servers(status);
        CREATE INDEX IF NOT EXISTS idx_backups_server_id ON backups(server_id);
        ",
    )?;
    Ok(())
}
