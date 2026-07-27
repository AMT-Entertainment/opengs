use crate::db;
use rusqlite::Connection;
use std::collections::HashMap;
use std::process::{Child, ChildStdin};
use std::sync::{Arc, Mutex};
use tokio::sync::mpsc;

pub struct ChildHandle {
    pub child: Arc<Mutex<Child>>,
    pub stdin: Option<Arc<Mutex<ChildStdin>>>,
    pub stdout_tx: mpsc::Sender<String>,
    pub started_at: chrono::DateTime<chrono::Utc>,
}

pub struct TunnelHandle {
    pub child: Arc<Mutex<Child>>,
    pub address: Option<String>,
}

pub struct AppState {
    pub db: Mutex<Connection>,
    pub processes: Mutex<HashMap<String, ChildHandle>>,
    pub tunnels: Mutex<HashMap<String, TunnelHandle>>,
    pub data_dir: String,
}

impl AppState {
    pub fn new() -> Self {
        let data_dir = Self::default_data_dir();
        std::fs::create_dir_all(&data_dir).ok();
        std::fs::create_dir_all(format!("{}/servers", data_dir)).ok();
        std::fs::create_dir_all(format!("{}/backups", data_dir)).ok();
        std::fs::create_dir_all(format!("{}/playit", data_dir)).ok();

        let db_path = format!("{}/opengs.db", data_dir);
        let conn = Connection::open(&db_path).expect("Failed to open database");
        db::schema::initialize(&conn).expect("Failed to initialize database");

        AppState {
            db: Mutex::new(conn),
            processes: Mutex::new(HashMap::new()),
            tunnels: Mutex::new(HashMap::new()),
            data_dir,
        }
    }

    fn default_data_dir() -> String {
        if let Ok(home) = std::env::var("HOME") {
            format!("{}/.opengs", home)
        } else if let Ok(appdata) = std::env::var("APPDATA") {
            format!("{}/OpenGS", appdata)
        } else {
            "./opengs_data".to_string()
        }
    }
}
