use super::{GameProvider, ProviderError, ServerConfig, Version};
use async_trait::async_trait;
use std::path::Path;

pub struct MinecraftBedrockProvider;

#[async_trait]
impl GameProvider for MinecraftBedrockProvider {
    fn slug(&self) -> &'static str {
        "minecraft-bedrock"
    }

    fn name(&self) -> &'static str {
        "Minecraft: Bedrock Edition"
    }

    async fn fetch_versions(&self) -> Result<Vec<Version>, ProviderError> {
        let html = reqwest::get(
            "https://www.minecraft.net/en-us/download/server/bedrock",
        )
        .await?
        .text()
        .await?;

        let marker = "bedrock-server-";
        let mut versions = Vec::new();
        let mut start = 0;
        while let Some(pos) = html[start..].find(marker) {
            let abs_pos = start + pos + marker.len();
            let end = html[abs_pos..]
                .find(".zip")
                .unwrap_or(html[abs_pos..].len().min(20));
            let version_str = &html[abs_pos..abs_pos + end];
            let id = version_str.trim_end_matches(".zip").to_string();
            if !id.is_empty() && id.chars().next().unwrap_or(' ').is_ascii_digit() {
                versions.push(Version {
                    id: id.clone(),
                    display: id,
                    version_type: "release".into(),
                    released: String::new(),
                    recommended: true,
                    loader_compat: Vec::new(),
                    download_size: None,
                });
            }
            start = abs_pos + end;
        }

        if versions.is_empty() {
            versions.push(Version {
                id: "1.21.30.03".into(),
                display: "1.21.30.03".into(),
                version_type: "release".into(),
                released: String::new(),
                recommended: true,
                loader_compat: Vec::new(),
                download_size: None,
            });
        }

        Ok(versions)
    }

    async fn download_server(
        &self,
        version: &str,
        _loader: Option<&str>,
        _loader_version: Option<&str>,
        dest: &Path,
    ) -> Result<(), ProviderError> {
        let url = format!(
            "https://minecraft.azureedge.net/bin-linux/bedrock-server-{}.zip",
            version
        );
        let response = reqwest::get(&url).await?;
        let bytes = response.bytes().await?;
        let zip_path = dest.with_extension("zip");
        std::fs::write(&zip_path, bytes).map_err(ProviderError::Io)?;

        let file = std::fs::File::open(&zip_path).map_err(ProviderError::Io)?;
        let mut archive = zip::ZipArchive::new(file).map_err(|e| {
            ProviderError::Parse(format!("invalid zip: {}", e))
        })?;
        archive
            .extract(dest)
            .map_err(|e| ProviderError::Parse(format!("extract error: {}", e)))?;
        std::fs::remove_file(&zip_path).ok();
        Ok(())
    }

    fn generate_config(&self, server_dir: &Path, config: &ServerConfig) -> Result<(), ProviderError> {
        std::fs::create_dir_all(server_dir).map_err(ProviderError::Io)?;

        let props_path = server_dir.join("server.properties");
        let mut props = String::new();
        props.push_str(&format!("server-port={}\n", config.port));
        props.push_str("server-name=Dedicated Server\n");
        props.push_str("gamemode=survival\n");
        props.push_str("difficulty=easy\n");
        props.push_str("max-players=10\n");
        props.push_str("online-mode=true\n");
        props.push_str("white-list=false\n");
        props.push_str("view-distance=32\n");
        props.push_str("tick-distance=4\n");
        props.push_str("player-idle-timeout=30\n");
        props.push_str("allow-cheats=false\n");
        for (k, v) in &config.properties {
            props.push_str(&format!("{}={}\n", k, v));
        }
        std::fs::write(&props_path, props).map_err(ProviderError::Io)?;

        let allowlist_path = server_dir.join("allowlist.json");
        std::fs::write(allowlist_path, "[]\n").map_err(ProviderError::Io)?;

        let permissions_path = server_dir.join("permissions.json");
        std::fs::write(permissions_path, "[]\n").map_err(ProviderError::Io)?;

        Ok(())
    }

    fn start_command(&self, _config: &ServerConfig) -> Vec<String> {
        if cfg!(target_os = "windows") {
            vec!["bedrock_server.exe".into()]
        } else {
            vec!["./bedrock_server".into()]
        }
    }

    fn cover_art_gradient(&self) -> (u8, u8, u8, u8, u8, u8) {
        (33, 150, 243, 13, 71, 161)
    }
}
