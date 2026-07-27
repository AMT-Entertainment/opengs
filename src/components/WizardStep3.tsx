import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import type { LoaderType, LoaderInfo } from '../types';
import { Spinner } from './ui/Spinner';

interface WizardStep3Props {
  value: LoaderType;
  onChange: (loader: LoaderType) => void;
}

const defaultLoaders: LoaderInfo[] = [
  { id: 'vanilla', name: 'Vanilla', description: 'No mods, pure game experience', available: true },
  { id: 'fabric', name: 'Fabric', description: 'Lightweight mod loader', available: true },
  { id: 'forge', name: 'Forge', description: 'Popular mod loader with large mod ecosystem', available: true },
  { id: 'neoforge', name: 'NeoForge', description: 'Modern fork of Forge', available: true },
  { id: 'quilt', name: 'Quilt', description: 'Modular mod loader, Fabric-compatible', available: true },
  { id: 'paper', name: 'Paper', description: 'High-performance Minecraft server software', available: true },
];

const WizardStep3: React.FC<WizardStep3Props> = ({ value, onChange }) => {
  const [loaders, setLoaders] = useState<LoaderInfo[]>(defaultLoaders);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    invoke<LoaderInfo[]>('get_loaders')
      .then((result) => {
        if (result && result.length > 0) setLoaders(result);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;

  return (
    <div>
      <div className="wizard-title">Choose Mod Loader</div>
      <div className="wizard-subtitle">Select how you want to run your server</div>
      <div className="loader-list">
        {loaders.map((loader) => (
          <div
            key={loader.id}
            className={`loader-item ${value === loader.id ? 'selected' : ''} ${!loader.available ? 'disabled' : ''}`}
            onClick={() => loader.available && onChange(loader.id as LoaderType)}
            style={!loader.available ? { opacity: 0.4, cursor: 'not-allowed' } : undefined}
          >
            <div className="loader-item-radio" />
            <div>
              <div className="loader-item-name">{loader.name}</div>
              <div className="loader-item-desc">{loader.description}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default WizardStep3;
