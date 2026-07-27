import { useEffect, useState, useCallback, useRef } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { listen, UnlistenFn } from '@tauri-apps/api/event';

export interface ConsoleLine {
  text: string;
  level: 'info' | 'warn' | 'error' | 'success';
  timestamp: number;
}

export function useConsole(serverId: string | null) {
  const [lines, setLines] = useState<ConsoleLine[]>([]);
  const maxLines = useRef(1000);

  useEffect(() => {
    if (!serverId) return;

    let unlisten: UnlistenFn | undefined;

    (async () => {
      unlisten = await listen<{ text: string; level: string }>(
        'console_output',
        (event) => {
          if (event.payload.text.startsWith(`[${serverId}]`) || true) {
            setLines((prev) => {
              const level = (['info', 'warn', 'error', 'success'].includes(event.payload.level)
                ? event.payload.level
                : 'info') as ConsoleLine['level'];
              const next = [...prev, { text: event.payload.text, level, timestamp: Date.now() }];
              return next.length > maxLines.current ? next.slice(next.length - maxLines.current) : next;
            });
          }
        }
      );
    })();

    return () => {
      if (unlisten) unlisten();
    };
  }, [serverId]);

  const clear = useCallback(() => {
    setLines([]);
  }, []);

  const sendCommand = useCallback(
    async (command: string) => {
      if (!serverId || !command.trim()) return;
      try {
        await invoke('send_command', { serverId, command: command.trim() });
      } catch {
        // silently fail
      }
    },
    [serverId]
  );

  return { lines, clear, sendCommand };
}
