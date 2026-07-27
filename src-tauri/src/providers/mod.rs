pub mod minecraft_bedrock;
pub mod minecraft_java;
pub mod terraria;

use async_trait::async_trait;
use std::collections::HashMap;

#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct Version {
    pub id: String,
    pub display: String,
    pub version_type: String,
    pub released: String,
    pub recommended: bool,
    #[serde(default)]
    pub loader_compat: Vec<String>,
    pub download_size: Option<u64>,
}

#[derive(Debug, Clone, serde::Serialize)]
pub struct LoaderInfo {
    pub id: String,
    pub name: String,
    pub description: String,
    pub available: bool,
}

#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct ServerConfig {
    pub name: String,
    pub version: String,
    pub loader: Option<String>,
    pub loader_version: Option<String>,
    pub ram_mb: i32,
    pub port: i32,
    pub server_dir: String,
    pub game_slug: String,
    #[serde(default)]
    pub properties: HashMap<String, String>,
}

#[derive(Debug, thiserror::Error)]
pub enum ProviderError {
    #[error("Network error: {0}")]
    Network(#[from] reqwest::Error),
    #[error("IO error: {0}")]
    Io(#[from] std::io::Error),
    #[error("Parse error: {0}")]
    Parse(String),
    #[error("Unsupported version: {0}")]
    UnsupportedVersion(String),
    #[error("Download failed: {0}")]
    DownloadFailed(String),
}

#[async_trait]
pub trait GameProvider: Send + Sync {
    fn slug(&self) -> &'static str;
    fn name(&self) -> &'static str;

    async fn fetch_versions(&self) -> Result<Vec<Version>, ProviderError>;
    async fn download_server(
        &self,
        version: &str,
        loader: Option<&str>,
        loader_version: Option<&str>,
        dest: &std::path::Path,
    ) -> Result<(), ProviderError>;
    fn generate_config(&self, server_dir: &std::path::Path, config: &ServerConfig) -> Result<(), ProviderError>;
    fn start_command(&self, config: &ServerConfig) -> Vec<String>;
    fn cover_art_gradient(&self) -> (u8, u8, u8, u8, u8, u8);
}

pub fn get_providers() -> Vec<Box<dyn GameProvider>> {
    vec![
        Box::new(minecraft_java::MinecraftJavaProvider),
        Box::new(minecraft_bedrock::MinecraftBedrockProvider),
        Box::new(terraria::TerrariaProvider),
    ]
}

pub fn get_provider(slug: &str) -> Option<Box<dyn GameProvider>> {
    get_providers().into_iter().find(|p| p.slug() == slug)
}
