import React, { useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';
import type { ServerDetail } from '../types';
import { Button } from './ui/Button';
import { useToast } from './ui/Toast';

interface WorldTabProps {
  server: ServerDetail;
}

const WorldTab: React.FC<WorldTabProps> = ({ server }) => {
  const { toast } = useToast();

  const handleDownload = useCallback(async () => {
    try {
      await invoke('download_world', { serverId: server.id });
      toast('World download started', 'success');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      toast(`Download failed: ${msg}`, 'error');
    }
  }, [server.id, toast]);

  const handleReset = useCallback(async () => {
    try {
      await invoke('reset_world', { serverId: server.id });
      toast('World has been reset', 'success');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      toast(`Reset failed: ${msg}`, 'error');
    }
  }, [server.id, toast]);

  return (
    <div>
      <div className="section">
        <div className="section-title">World</div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Button variant="secondary" onClick={handleDownload}>
            Download World
          </Button>
          <Button variant="danger" onClick={handleReset}>
            Reset World
          </Button>
        </div>
      </div>

      <div className="section">
        <div
          className="toggle-row"
          style={{ cursor: 'pointer' }}
          onClick={() => {
            invoke('toggle_auto_backup', { serverId: server.id }).catch(() => {});
          }}
        >
          <span className="toggle-label">Auto-backup</span>
          <div className={`toggle ${server.auto_backup ? 'on' : ''}`}>
            <div className="toggle-knob" />
          </div>
        </div>
        {server.auto_backup && (
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
            Interval: every {server.backup_interval} minutes
          </div>
        )}
      </div>
    </div>
  );
};

export default WorldTab;
