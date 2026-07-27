import React, { useState, useEffect, useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';
import type { ServerDetail, Backup } from '../types';
import { Button } from './ui/Button';
import { useToast } from './ui/Toast';

interface BackupsTabProps {
  server: ServerDetail;
}

const formatSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
};

const BackupsTab: React.FC<BackupsTabProps> = ({ server }) => {
  const { toast } = useToast();
  const [backups, setBackups] = useState<Backup[]>([]);

  useEffect(() => {
    invoke<Backup[]>('get_backups', { serverId: server.id })
      .then((result) => setBackups(result ?? []))
      .catch(() => {});
  }, [server.id]);

  const handleCreateBackup = useCallback(async () => {
    try {
      await invoke('create_backup', { serverId: server.id });
      toast('Backup created', 'success');
      const result = await invoke<Backup[]>('get_backups', { serverId: server.id });
      setBackups(result ?? []);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      toast(`Backup failed: ${msg}`, 'error');
    }
  }, [server.id, toast]);

  const handleRestore = useCallback(
    async (backupId: string) => {
      try {
        await invoke('restore_backup', { serverId: server.id, backupId });
        toast('Backup restored', 'success');
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : String(e);
        toast(`Restore failed: ${msg}`, 'error');
      }
    },
    [server.id, toast]
  );

  const handleDownload = useCallback(
    async (backupId: string) => {
      try {
        await invoke('download_backup', { serverId: server.id, backupId });
        toast('Backup download started', 'success');
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : String(e);
        toast(`Download failed: ${msg}`, 'error');
      }
    },
    [server.id, toast]
  );

  const handleDelete = useCallback(
    async (backupId: string) => {
      try {
        await invoke('delete_backup', { serverId: server.id, backupId });
        toast('Backup deleted', 'success');
        setBackups((prev) => prev.filter((b) => b.id !== backupId));
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : String(e);
        toast(`Delete failed: ${msg}`, 'error');
      }
    },
    [server.id, toast]
  );

  return (
    <div>
      <div className="section">
        <div className="section-title">Backup Schedule</div>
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

      <div className="section">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div className="section-title" style={{ margin: 0 }}>
            Backups ({backups.length})
          </div>
          <Button variant="primary" size="sm" onClick={handleCreateBackup}>
            Create Backup
          </Button>
        </div>
        {backups.length === 0 ? (
          <div style={{ fontSize: 13, color: 'var(--text-muted)', padding: '8px 0' }}>
            No backups yet
          </div>
        ) : (
          <div className="backup-list">
            {[...backups].reverse().map((backup) => (
              <div key={backup.id} className="backup-item">
                <div className="backup-item-info">
                  <div className="backup-item-name">{backup.path.split('/').pop() || backup.id}</div>
                  <div className="backup-item-date">
                    {new Date(backup.created_at).toLocaleString()} · {formatSize(backup.size_bytes)}
                  </div>
                </div>
                <div className="backup-item-actions">
                  <Button variant="ghost" size="sm" onClick={() => handleRestore(backup.id)}>
                    Restore
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDownload(backup.id)}>
                    Download
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(backup.id)}>
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default BackupsTab;
