import React, { useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';
import type { ServerSummary } from '../types';
import { StatusDot } from './ui/StatusDot';
import { Button } from './ui/Button';

const gameColors: Record<string, string> = {
  minecraft: 'linear-gradient(135deg, #22c55e, #16a34a)',
  valheim: 'linear-gradient(135deg, #eab308, #ca8a04)',
  terraria: 'linear-gradient(135deg, #6366f1, #4f46e5)',
  satisfactory: 'linear-gradient(135deg, #f59e0b, #d97706)',
  palworld: 'linear-gradient(135deg, #ec4899, #db2777)',
  enshrouded: 'linear-gradient(135deg, #a855f7, #9333ea)',
};

interface ServerCardProps {
  server: ServerSummary;
  onClick: () => void;
}

const ServerCard: React.FC<ServerCardProps> = ({ server, onClick }) => {
  const handleStartStop = useCallback(
    async (e: React.MouseEvent) => {
      e.stopPropagation();
      try {
        if (server.status === 'running') {
          await invoke('stop_server', { serverId: server.id });
        } else {
          await invoke('start_server', { serverId: server.id });
        }
      } catch {
        // silently fail
      }
    },
    [server.id, server.status]
  );

  const handleCopyIp = useCallback(
    async (e: React.MouseEvent) => {
      e.stopPropagation();
      if (server.address) {
        try {
          await navigator.clipboard.writeText(`${server.address}:${server.port ?? ''}`);
        } catch {
          // silently fail
        }
      }
    },
    [server.address, server.port]
  );

  return (
    <div className="card server-card fade-in" onClick={onClick}>
      <div
        className="server-card-cover accent-bg"
        style={{ background: gameColors[server.game] || gameColors.minecraft }}
      >
        <StatusDot status={server.status} />
      </div>
      <div className="server-card-body">
        <div className="server-card-top">
          <div className="server-card-name">{server.name}</div>
        </div>
        <div className="server-card-meta">
          {server.version} · {server.loader}
        </div>
        <div className="server-card-stats">
          <span>Players: {server.players_online}/{server.players_max}</span>
          {server.address && (
            <span>
              {server.address}:{server.port}
            </span>
          )}
        </div>
        <div className="server-card-actions">
          <Button size="sm" variant={server.status === 'running' ? 'danger' : 'primary'} onClick={handleStartStop}>
            {server.status === 'running' ? 'Stop' : 'Start'}
          </Button>
          {server.address && (
            <Button size="sm" variant="secondary" onClick={handleCopyIp}>
              Copy IP
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ServerCard;
