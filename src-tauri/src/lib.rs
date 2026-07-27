mod commands;
mod db;
mod network;
mod providers;
mod state;

use state::AppState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    env_logger::init();

    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_process::init())
        .manage(AppState::new())
        .invoke_handler(tauri::generate_handler![
            commands::server::get_servers,
            commands::server::get_server,
            commands::server::create_server,
            commands::server::start_server,
            commands::server::stop_server,
            commands::server::restart_server,
            commands::server::delete_server,
            commands::server::send_command,
            commands::server::get_console_log,
            commands::versions::fetch_versions,
            commands::network::get_network_status,
            commands::network::setup_network,
            commands::backup::create_backup,
            commands::backup::restore_backup,
            commands::backup::get_backups,
            commands::backup::delete_backup,
            commands::mods::get_mods,
            commands::mods::add_mod,
            commands::mods::remove_mod,
            commands::mods::search_modrinth,
            commands::mods::install_modrinth_mod,
            commands::config::update_server_config,
            commands::config::get_resource_usage,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
