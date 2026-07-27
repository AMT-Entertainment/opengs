use super::{GameProvider, ProviderError, ServerConfig, Version};
use async_trait::async_trait;
use std::path::Path;

pub struct TerrariaProvider;

#[async_trait]
impl GameProvider for TerrariaProvider {
    fn slug(&self) -> &'static str {
        "terraria"
    }

    fn name(&self) -> &'static str {
        "Terraria"
    }

    async fn fetch_versions(&self) -> Result<Vec<Version>, ProviderError> {
        let html = reqwest::get("https://terraria.org/api/get/dedicated-servers")
            .await?
            .text()
            .await?;

        let mut versions = Vec::new();
        let marker = "terraria-server-";
        let mut start = 0;
        while let Some(pos) = html[start..].find(marker) {
            let abs_pos = start + pos + marker.len();
            let end = html[abs_pos..]
                .find(".zip")
                .or_else(|| html[abs_pos..].find(".tar.gz"))
                .unwrap_or(html[abs_pos..].len().min(20));
            let version_str = &html[abs_pos..abs_pos + end];
            let id = version_str
                .trim_end_matches(".zip")
                .trim_end_matches(".tar.gz")
                .to_string();
            if !id.is_empty() {
                versions.push(Version {
                    id: id.clone(),
                    display: id,
                    version_type: "release".into(),
                    released: String::new(),
                    recommended: true,
                    loader_compat: vec!["tmodloader".into()],
                    download_size: None,
                });
            }
            start = abs_pos + end;
        }

        if versions.is_empty() {
            versions.push(Version {
                id: "1449".into(),
                display: "1.4.4.9".into(),
                version_type: "release".into(),
                released: String::new(),
                recommended: true,
                loader_compat: vec!["tmodloader".into()],
                download_size: None,
            });
        }

        Ok(versions)
    }

    async fn download_server(
        &self,
        version: &str,
        loader: Option<&str>,
        _loader_version: Option<&str>,
        dest: &Path,
    ) -> Result<(), ProviderError> {
        if loader == Some("tmodloader") {
            let url = format!(
                "https://github.com/tModLoader/tModLoader/releases/download/v2024.09.3.1/tModLoader.zip"
            );
            let response = reqwest::get(&url).await?;
            let bytes = response.bytes().await?;
            let zip_path = dest.with_extension("zip");
            std::fs::write(&zip_path, bytes).map_err(ProviderError::Io)?;
            let file = std::fs::File::open(&zip_path).map_err(ProviderError::Io)?;
            let mut archive = zip::ZipArchive::new(file)
                .map_err(|e| ProviderError::Parse(format!("invalid zip: {}", e)))?;
            archive.extract(dest)
                .map_err(|e| ProviderError::Parse(format!("extract error: {}", e)))?;
            std::fs::remove_file(&zip_path).ok();
        } else {
            let url = format!(
                "https://terraria.org/api/download/pc-dedicated-server/terraria-server-{}.zip",
                version
            );
            let response = reqwest::get(&url).await?;
            let bytes = response.bytes().await?;
            let zip_path = dest.with_extension("zip");
            std::fs::write(&zip_path, bytes).map_err(ProviderError::Io)?;
            let file = std::fs::File::open(&zip_path).map_err(ProviderError::Io)?;
            let mut archive = zip::ZipArchive::new(file)
                .map_err(|e| ProviderError::Parse(format!("invalid zip: {}", e)))?;
            archive.extract(dest)
                .map_err(|e| ProviderError::Parse(format!("extract error: {}", e)))?;
            std::fs::remove_file(&zip_path).ok();

            let server_dir = dest;
            let linux_dir = server_dir.join(format!("{}/Linux", version));
            if linux_dir.exists() {
                for entry in std::fs::read_dir(&linux_dir).map_err(ProviderError::Io)? {
                    let entry = entry.map_err(ProviderError::Io)?;
                    let target = server_dir.join(entry.file_name());
                    std::fs::rename(entry.path(), &target).ok();
                }
                std::fs::remove_dir_all(
                    server_dir.join(version.trim_end_matches(".zip")),
                )
                .ok();
            }
        }
        Ok(())
    }

    fn generate_config(&self, server_dir: &Path, config: &ServerConfig) -> Result<(), ProviderError> {
        std::fs::create_dir_all(server_dir).map_err(ProviderError::Io)?;

        let cfg_path = server_dir.join("serverconfig.txt");
        let mut content = String::new();
        content.push_str(&format!("port={}\n", config.port));
        content.push_str("maxplayers=8\n");
        content.push_str("worldpath=./Worlds\n");
        content.push_str("worldname=World1\n");
        content.push_str("autocreate=3\n");
        content.push_str("difficulty=0\n");
        content.push_str("password=\n");
        content.push_str("motd=Terraria Server\n");
        content.push_str("language=en-US\n");
        content.push_str("secure=1\n");
        content.push_str("upnp=0\n");
        for (k, v) in &config.properties {
            content.push_str(&format!("{}={}\n", k, v));
        }
        std::fs::write(&cfg_path, content).map_err(ProviderError::Io)?;

        std::fs::create_dir_all(server_dir.join("Worlds")).map_err(ProviderError::Io)?;

        Ok(())
    }

    fn start_command(&self, config: &ServerConfig) -> Vec<String> {
        let binary = if cfg!(target_os = "windows") {
            "TerrariaServer.exe"
        } else {
            "./TerrariaServer"
        };
        vec![
            binary.into(),
            "-config".into(),
            "serverconfig.txt".into(),
            "-port".into(),
            config.port.to_string(),
            "-autocreate".into(),
            "3".into(),
        ]
    }

    fn cover_art_gradient(&self) -> (u8, u8, u8, u8, u8, u8) {
        (255, 193, 7, 245, 124, 0)
    }
}
