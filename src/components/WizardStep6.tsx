import React from 'react';
import type { CreateServerConfig } from '../types';

interface WizardStep6Props {
  config: CreateServerConfig;
}

const gameLabels: Record<string, string> = {
  minecraft: 'Minecraft',
  valheim: 'Valheim',
  terraria: 'Terraria',
  satisfactory: 'Satisfactory',
  palworld: 'Palworld',
  enshrouded: 'Enshrouded',
};

const loaderLabels: Record<string, string> = {
  vanilla: 'Vanilla',
  fabric: 'Fabric',
  forge: 'Forge',
  neoforge: 'NeoForge',
  quilt: 'Quilt',
  paper: 'Paper',
};

const WizardStep6: React.FC<WizardStep6Props> = ({ config }) => {
  return (
    <div>
      <div className="wizard-title">Summary</div>
      <div className="wizard-subtitle">Review your server configuration before creating</div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="card">
          <div className="section-title">Game</div>
          <div style={{ fontSize: 14 }}>{gameLabels[config.game] || config.game}</div>
        </div>

        <div className="card">
          <div className="section-title">Version</div>
          <div style={{ fontSize: 14 }}>{config.version}</div>
        </div>

        <div className="card">
          <div className="section-title">Loader</div>
          <div style={{ fontSize: 14 }}>{loaderLabels[config.loader] || config.loader}</div>
        </div>

        <div className="card">
          <div className="section-title">Server Name</div>
          <div style={{ fontSize: 14 }}>{config.name || 'Unnamed Server'}</div>
        </div>

        <div className="card">
          <div className="section-title">Memory</div>
          <div style={{ fontSize: 14 }}>{config.ram_mb} MB ({Math.round(config.ram_mb / 1024)} GB)</div>
        </div>

        <div className="card">
          <div className="section-title">Network</div>
          <div style={{ fontSize: 14, textTransform: 'capitalize' }}>
            {config.network_method}
            {config.upnp_enabled ? ' · UPnP Enabled' : ''}
          </div>
        </div>
      </div>
    </div>
  );
};

export default WizardStep6;
