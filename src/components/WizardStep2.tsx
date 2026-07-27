import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import type { Version, GameSlug } from '../types';
import { Spinner } from './ui/Spinner';
import { Button } from './ui/Button';

interface WizardStep2Props {
  game: GameSlug;
  value: string;
  onChange: (version: string) => void;
}

const WizardStep2: React.FC<WizardStep2Props> = ({ game, value, onChange }) => {
  const [versions, setVersions] = useState<Version[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    if (!game) return;
    setLoading(true);
    invoke<Version[]>('get_versions', { game })
      .then((result) => {
        setVersions(result ?? []);
      })
      .catch(() => {
        setVersions([]);
      })
      .finally(() => setLoading(false));
  }, [game]);

  const recommended = versions.find((v) => v.recommended);
  const displayVersions = showAll ? versions : versions.slice(0, 10);

  if (loading) return <Spinner />;

  return (
    <div>
      <div className="wizard-title">Select Version</div>
      <div className="wizard-subtitle">Choose the game version for your server</div>

      {versions.length === 0 && !loading && (
        <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 20 }}>
          No versions available
        </div>
      )}

      {recommended && (
        <div className="section">
          <div className="section-title">Recommended</div>
          <div
            className={`version-item recommended ${value === recommended.id ? 'selected' : ''}`}
            onClick={() => onChange(recommended.id)}
          >
            <div>
              <div className="version-number">{recommended.display}</div>
              <div className="version-type">{recommended.version_type}</div>
            </div>
            <span style={{ fontSize: 11, color: 'var(--success)' }}>Recommended</span>
          </div>
        </div>
      )}

      <div className="section">
        <div className="section-title">All Versions</div>
        <div className="version-list">
          {displayVersions.map((v) => (
            <div
              key={v.id}
              className={`version-item ${value === v.id ? 'selected' : ''} ${v.recommended ? 'recommended' : ''}`}
              onClick={() => onChange(v.id)}
            >
              <div>
                <div className="version-number">{v.display}</div>
                <div className="version-type">{v.version_type}</div>
              </div>
            </div>
          ))}
        </div>
        {!showAll && versions.length > 10 && (
          <Button variant="ghost" onClick={() => setShowAll(true)} style={{ marginTop: 8 }}>
            Show all ({versions.length} versions)
          </Button>
        )}
      </div>
    </div>
  );
};

export default WizardStep2;
