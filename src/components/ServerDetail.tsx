import React, { useState, useEffect, useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';
import type { ServerDetail as ServerDetailType } from '../types';
import { StatusDot } from './ui/StatusDot';
import { Button } from './ui/Button';
import { Tabs } from './ui/Tabs';
import { Spinner } from './ui/Spinner';
import { useToast } from './ui/Toast';
import ConsoleTab from './ConsoleTab';
import NetworkTab from './NetworkTab';
import StartupTab from './StartupTab';
import WorldTab from './WorldTab';
import ModsTab from './ModsTab';
import BackupsTab from './BackupsTab';

interface ServerDetailProps {
  serverId: string;
  onBack: () => void;
}

const tabs = [
  { id: 'console', label: 'Console' },
  { id: 'network', label: 'Network' },
  { id: 'startup', label: 'Startup' },
  { id: 'world', label: 'World' },
  { id: 'mods', label: 'Mods' },
  { id: 'backups', label: 'Backups' },
];

const ServerDetail: React.FC<ServerDetailProps> = ({ serverId, onBack }) => {
  const [server, setServer] = useState<ServerDetailType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('console');
  const { toast } = useToast();

  const fetchDetail = useCallback(async () => {
    try {
      const result = await invoke<ServerDetailType>('get_server_detail', { serverId });
      setServer(result);
      setError(null);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [serverId]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const handleStart = useCallback(async () => {
    try {
      await invoke('start_server', { serverId });
      fetchDetail();
    } catch {
      toast('Failed to start server', 'error');
    }
  }, [serverId, fetchDetail, toast]);

  const handleStop = useCallback(async () => {
    try {
      await invoke('stop_server', { serverId });
      fetchDetail();
    } catch {
      toast('Failed to stop server', 'error');
    }
  }, [serverId, fetchDetail, toast]);

  const handleRestart = useCallback(async () => {
    try {
      await invoke('restart_server', { serverId });
      fetchDetail();
    } catch {
      toast('Failed to restart server', 'error');
    }
  }, [serverId, fetchDetail, toast]);

  if (loading) return <Spinner />;

  if (error || !server) {
    return (
      <div className="server-detail">
        <div className="server-detail-header">
          <Button variant="ghost" onClick={onBack}>
            ← Back
          </Button>
        </div>
        <div className="server-detail-body">
          <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
            {error || 'Server not found'}
          </div>
        </div>
      </div>
    );
  }

  const formatUptime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) return `${h}h ${m}m`;
    if (m > 0) return `${m}m ${s}s`;
    return `${s}s`;
  };

  return (
    <div className="server-detail" data-accent={server.game}>
      <div className="server-detail-header">
        <Button variant="ghost" onClick={onBack}>
          ← Back
        </Button>
        <StatusDot status={server.status} />
        <div className="server-detail-info">
          <div className="server-detail-name">{server.name}</div>
          <div className="server-detail-meta">
            <span>{server.version} · {server.loader}</span>
            {server.status === 'running' && <span>Uptime: {formatUptime(server.uptime_seconds)}</span>}
            <span>Players: {server.players_online}/{server.players_max}</span>
          </div>
        </div>
        <div className="server-detail-actions">
          {(server.status === 'stopped' || server.status === 'crashed') && (
            <Button variant="primary" size="sm" onClick={handleStart}>
              Start
            </Button>
          )}
          {server.status === 'running' && (
            <Button variant="danger" size="sm" onClick={handleStop}>
              Stop
            </Button>
          )}
          {server.status === 'running' && (
            <Button variant="secondary" size="sm" onClick={handleRestart}>
              Restart
            </Button>
          )}
          {server.status === 'starting' && (
            <Button variant="secondary" size="sm" disabled>
              Starting...
            </Button>
          )}
        </div>
      </div>

      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      <div className="server-detail-body">
        {activeTab === 'console' && <ConsoleTab serverId={serverId} />}
        {activeTab === 'network' && <NetworkTab server={server} />}
        {activeTab === 'startup' && <StartupTab server={server} onUpdate={fetchDetail} />}
        {activeTab === 'world' && <WorldTab server={server} />}
        {activeTab === 'mods' && <ModsTab server={server} />}
        {activeTab === 'backups' && <BackupsTab server={server} />}
      </div>
    </div>
  );
};

export default ServerDetail;
