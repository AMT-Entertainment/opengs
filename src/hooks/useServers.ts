import { useEffect, useState, useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { listen, UnlistenFn } from '@tauri-apps/api/event';
import type { ServerSummary, ServerStatus } from '../types';

export function useServers() {
  const [servers, setServers] = useState<ServerSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchServers = useCallback(async () => {
    try {
      const result = await invoke<ServerSummary[]>('get_servers');
      setServers(result ?? []);
      setError(null);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  const refresh = useCallback(() => {
    setLoading(true);
    fetchServers();
  }, [fetchServers]);

  useEffect(() => {
    fetchServers();
    const interval = setInterval(fetchServers, 5000);

    let unlisten: UnlistenFn | undefined;

    (async () => {
      unlisten = await listen<{ server_id: string; status: ServerStatus; players_online?: number }>(
        'server_status',
        (event) => {
          setServers((prev) =>
            prev.map((s) =>
              s.id === event.payload.server_id
                ? { ...s, status: event.payload.status, players_online: event.payload.players_online ?? s.players_online }
                : s
            )
          );
        }
      );
    })();

    return () => {
      clearInterval(interval);
      if (unlisten) unlisten();
    };
  }, [fetchServers]);

  return { servers, loading, error, refresh };
}
