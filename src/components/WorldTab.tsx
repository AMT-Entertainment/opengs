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
        <div className="section-title">Backups</div>
        {server.backups.length === 0 ? (
          <div style={{ fontSize: 13, color: 'var(--text-muted)', padding: '8px 0' }}>
            No backups yet
          </div>
        ) : (
          <div className="backup-list">
            {server.backups.slice().reverse().map((backup) => (
              <div key={backup.id} className="backup-item">
                <div className="backup-item-info">
                  <div className="backup-item-name">{backup.name}</div>
                  <div className="backup-item-date">{new Date(backup.created_at).toLocaleString()}</div>
                </div>
              </div>
            ))}
          </div>
        )}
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
            Schedule: {server.backup_schedule || 'Every 6 hours'}
          </div>
        )}
      </div>
    </div>
  );
};

export default WorldTab;
