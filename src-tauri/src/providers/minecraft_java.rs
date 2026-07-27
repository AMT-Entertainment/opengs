use super::{GameProvider, ProviderError, ServerConfig, Version};
use async_trait::async_trait;
use std::path::Path;

pub struct MinecraftJavaProvider;

#[async_trait]
impl GameProvider for MinecraftJavaProvider {
    fn slug(&self) -> &'static str {
        "minecraft-java"
    }

    fn name(&self) -> &'static str {
        "Minecraft: Java Edition"
    }

    async fn fetch_versions(&self) -> Result<Vec<Version>, ProviderError> {
        let resp = reqwest::get("https://launchermeta.mojang.com/mc/game/version_manifest_v2.json")
            .await?
            .json::<serde_json::Value>()
            .await?;

        let versions = resp["versions"]
            .as_array()
            .ok_or_else(|| ProviderError::Parse("missing versions array".into()))?;

        let latest_stable = resp["latest"]["release"]
            .as_str()
            .unwrap_or("")
            .to_string();
        let latest_snapshot = resp["latest"]["snapshot"]
            .as_str()
            .unwrap_or("")
            .to_string();

        let mut out = Vec::new();
        for v in versions {
            let id = v["id"].as_str().unwrap_or("").to_string();
            let vtype = v["type"].as_str().unwrap_or("release").to_string();
            let released = v["releaseTime"].as_str().unwrap_or("").to_string();
            let recommended = id == latest_stable || id == latest_snapshot;

            let mut loader_compat = Vec::new();
            let _major: &str = &id.rsplitn(2, '.').last().unwrap_or(&id);
            if id.contains('.') {
                if let Some(ver) = semver_parse(&id) {
                    if ver >= (1, 0, 0) {
                        loader_compat.push("fabric".into());
                    }
                    if ver >= (1, 0, 0) && ver < (1, 13, 0) {
                        loader_compat.push("forge".into());
                    }
                    if ver >= (1, 13, 0) {
                        loader_compat.push("forge".into());
                    }
                    if ver >= (1, 16, 5) {
                        loader_compat.push("paper".into());
                    }
                }
            }
            out.push(Version {
                id: id.clone(),
                display: id,
                version_type: vtype,
                released,
                recommended,
                loader_compat,
                download_size: None,
            });
        }
        Ok(out)
    }

    async fn download_server(
        &self,
        version: &str,
        loader: Option<&str>,
        _loader_version: Option<&str>,
        dest: &Path,
    ) -> Result<(), ProviderError> {
        match loader {
            Some("fabric") => {
                let manifest_url = format!(
                    "https://meta.fabricmc.net/v2/versions/loader/{}/0.16.9/server/json",
                    version
                );
                let manifest: serde_json::Value = reqwest::get(&manifest_url).await?.json().await?;
                let url = manifest["downloads"]["server"]["url"]
                    .as_str()
                    .ok_or_else(|| ProviderError::Parse("no fabric server url".into()))?;
                download_to(url, dest).await?;
            }
            Some("forge") => {
                let installer_url = format!(
                    "https://maven.minecraftforge.net/net/minecraftforge/forge/{version}-{version}/forge-{version}-{version}-installer.jar",
                    version = version
                );
                let installer_path = dest.with_extension("installer.jar");
                download_to(&installer_url, &installer_path).await?;
                let status = std::process::Command::new("java")
                    .args([
                        "-jar",
                        installer_path.to_str().unwrap_or(""),
                        "--installServer",
                        dest.parent().unwrap_or(Path::new(".")).to_str().unwrap_or(""),
                    ])
                    .status()
                    .map_err(|e| ProviderError::Io(e))?;
                if !status.success() {
                    return Err(ProviderError::DownloadFailed("Forge installer failed".into()));
                }
                std::fs::copy(
                    dest.parent().unwrap_or(Path::new(".")).join("forge-server.jar"),
                    dest,
                )
                .map_err(ProviderError::Io)?;
            }
            Some("paper") => {
                let url = format!(
                    "https://api.papermc.io/v2/projects/paper/versions/{version}/builds",
                    version = version
                );
                let builds: serde_json::Value = reqwest::get(&url).await?.json().await?;
                let build = builds["builds"]
                    .as_array()
                    .and_then(|arr| arr.last())
                    .and_then(|b| b["build"].as_i64())
                    .unwrap_or(0);
                let dl = format!(
                    "https://api.papermc.io/v2/projects/paper/versions/{version}/builds/{build}/downloads/paper-{version}-{build}.jar"
                );
                download_to(&dl, dest).await?;
            }
            _ => {
                let manifest_url =
                    "https://launchermeta.mojang.com/mc/game/version_manifest_v2.json";
                let manifest: serde_json::Value =
                    reqwest::get(manifest_url).await?.json().await?;
                let versions = manifest["versions"].as_array().ok_or_else(|| {
                    ProviderError::Parse("missing versions array".into())
                })?;
                let target = versions
                    .iter()
                    .find(|v| v["id"].as_str() == Some(version))
                    .ok_or_else(|| ProviderError::UnsupportedVersion(version.into()))?;
                let detail_url = target["url"]
                    .as_str()
                    .ok_or_else(|| ProviderError::Parse("no url in version".into()))?;
                let detail: serde_json::Value =
                    reqwest::get(detail_url).await?.json().await?;
                let jar_url = detail["downloads"]["server"]["url"]
                    .as_str()
                    .ok_or_else(|| ProviderError::Parse("no server download url".into()))?;
                download_to(jar_url, dest).await?;
            }
        }
        Ok(())
    }

    fn generate_config(&self, server_dir: &Path, config: &ServerConfig) -> Result<(), ProviderError> {
        std::fs::create_dir_all(server_dir).map_err(ProviderError::Io)?;

        let props_path = server_dir.join("server.properties");
        let mut props = String::new();
        props.push_str(&format!("server-port={}\n", config.port));
        props.push_str("online-mode=true\n");
        props.push_str("motd=A Minecraft Server\n");
        props.push_str("max-players=20\n");
        props.push_str("difficulty=normal\n");
        props.push_str("gamemode=survival\n");
        props.push_str("pvp=true\n");
        props.push_str("level-type=default\n");
        props.push_str("enable-command-block=false\n");
        props.push_str("spawn-animals=true\n");
        props.push_str("spawn-monsters=true\n");
        props.push_str("spawn-npcs=true\n");
        for (k, v) in &config.properties {
            props.push_str(&format!("{}={}\n", k, v));
        }
        std::fs::write(&props_path, props).map_err(ProviderError::Io)?;

        let eula_path = server_dir.join("eula.txt");
        std::fs::write(eula_path, "eula=true\n").map_err(ProviderError::Io)?;

        Ok(())
    }

    fn start_command(&self, config: &ServerConfig) -> Vec<String> {
        vec![
            "java".into(),
            format!("-Xms{}M", config.ram_mb),
            format!("-Xmx{}M", config.ram_mb),
            "-jar".into(),
            "server.jar".into(),
            "nogui".into(),
        ]
    }

    fn cover_art_gradient(&self) -> (u8, u8, u8, u8, u8, u8) {
        (76, 175, 80, 27, 94, 32)
    }
}

fn semver_parse(s: &str) -> Option<(i32, i32, i32)> {
    let parts: Vec<&str> = s.split('.').collect();
    if parts.len() >= 2 {
        let major = parts[0].parse().ok()?;
        let minor = parts[1].parse().ok()?;
        let patch = if parts.len() > 2 {
            parts[2].parse().unwrap_or(0)
        } else {
            0
        };
        Some((major, minor, patch))
    } else {
        None
    }
}

async fn download_to(url: &str, dest: &Path) -> Result<(), ProviderError> {
    let response = reqwest::get(url).await?;
    let bytes = response.bytes().await?;
    std::fs::write(dest, bytes).map_err(ProviderError::Io)?;
    Ok(())
}
