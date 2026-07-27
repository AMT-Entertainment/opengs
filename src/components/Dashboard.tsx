import React, { useEffect, useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';
import type { ServerSummary, AppAction } from '../types';
import { Spinner } from './ui/Spinner';
import { Button } from './ui/Button';
import ServerCard from './ServerCard';

interface DashboardProps {
  servers: ServerSummary[];
  loading: boolean;
  error: string | null;
  onSelectServer: (id: string) => void;
  onCreateServer: () => void;
  dispatch: React.Dispatch<AppAction>;
}

const Dashboard: React.FC<DashboardProps> = ({
  servers,
  loading,
  error,
  onSelectServer,
  onCreateServer,
  dispatch,
}) => {
  const fetchServers = useCallback(async () => {
    dispatch({ type: 'SET_SERVERS_LOADING', loading: true });
    try {
      const result = await invoke<ServerSummary[]>('get_servers');
      dispatch({ type: 'SET_SERVERS', servers: result ?? [] });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      dispatch({ type: 'SET_SERVERS_ERROR', error: msg });
    }
  }, [dispatch]);

  useEffect(() => {
    fetchServers();
    const interval = setInterval(fetchServers, 5000);
    return () => clearInterval(interval);
  }, [fetchServers]);

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1 className="dashboard-title">OpenGS</h1>
        <Button variant="primary" onClick={onCreateServer}>
          + New
        </Button>
      </div>
      <div className="dashboard-grid">
        {loading && servers.length === 0 && (
          <div className="dashboard-empty">
            <Spinner />
          </div>
        )}
        {error && servers.length === 0 && (
          <div className="dashboard-empty">
            <div className="dashboard-empty-text">Failed to load servers</div>
            <div className="dashboard-empty-sub">{error}</div>
            <Button variant="secondary" onClick={fetchServers}>
              Retry
            </Button>
          </div>
        )}
        {!loading && !error && servers.length === 0 && (
          <div className="dashboard-empty">
            <div className="dashboard-empty-icon">◈</div>
            <div className="dashboard-empty-text">No servers yet</div>
            <div className="dashboard-empty-sub">Create your first game server to get started</div>
            <Button variant="primary" onClick={onCreateServer}>
              + Create Server
            </Button>
          </div>
        )}
        {servers.map((server) => (
          <ServerCard key={server.id} server={server} onClick={() => onSelectServer(server.id)} />
        ))}
      </div>
    </div>
  );
};

export default Dashboard;
