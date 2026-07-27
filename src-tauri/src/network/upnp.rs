pub fn detect_upnp() -> Result<String, String> {
    log::info!("UPnP detection would run here using oxy-upnp-igd");
    log::info!("oxy-upnp-igd is not yet added to dependencies");
    Err("UPnP not available - playit.gg tunnel recommended".into())
}
