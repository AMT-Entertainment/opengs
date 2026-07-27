import React, { useState, useEffect, useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';
import type { ServerDetail, ModrinthResult, ModInfo } from '../types';
import { Button } from './ui/Button';
import { Collapsible } from './ui/Collapsible';
import { Input } from './ui/Input';
import { useToast } from './ui/Toast';

interface ModsTabProps {
  server: ServerDetail;
}

const ModsTab: React.FC<ModsTabProps> = ({ server }) => {
  const { toast } = useToast();
  const [mods, setMods] = useState<ModInfo[]>([]);
  const [modrinthQuery, setModrinthQuery] = useState('');
  const [modrinthResults, setModrinthResults] = useState<ModrinthResult[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    invoke<ModInfo[]>('get_mods', { serverId: server.id })
      .then((result) => setMods(result ?? []))
      .catch(() => {});
  }, [server.id]);

  const handleSearchModrinth = useCallback(async () => {
    if (!modrinthQuery.trim()) return;
    setSearching(true);
    try {
      const results = await invoke<ModrinthResult[]>('search_modrinth', {
        query: modrinthQuery,
        game: server.game_slug,
        loader: server.loader,
        version: server.version,
      });
      setModrinthResults(results ?? []);
    } catch {
      toast('Search failed', 'error');
    } finally {
      setSearching(false);
    }
  }, [modrinthQuery, server.game_slug, server.loader, server.version, toast]);

  const handleRemoveMod = useCallback(
    async (filename: string) => {
      try {
        await invoke('remove_mod', { serverId: server.id, filename });
        toast('Mod removed', 'success');
        setMods((prev) => prev.filter((m) => m.filename !== filename));
      } catch {
        toast('Failed to remove mod', 'error');
      }
    },
    [server.id, toast]
  );

  const handleInstallMod = useCallback(
    async (projectId: string, versionId: string) => {
      try {
        await invoke('install_mod', { serverId: server.id, projectId, versionId });
        toast('Mod installed', 'success');
        const result = await invoke<ModInfo[]>('get_mods', { serverId: server.id });
        setMods(result ?? []);
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : String(e);
        toast(`Failed to install mod: ${msg}`, 'error');
      }
    },
    [server.id, toast]
  );

  return (
    <div>
      <div className="section">
        <div className="section-title">
          Installed Mods ({mods.length})
        </div>
        {mods.length === 0 ? (
          <div style={{ fontSize: 13, color: 'var(--text-muted)', padding: '8px 0' }}>
            No mods installed
          </div>
        ) : (
          <div className="mod-list">
            {mods.map((mod) => (
              <div key={mod.filename} className="mod-item">
                <div>
                  <div className="mod-item-name">{mod.name}</div>
                  <div className="mod-item-version">{mod.version}</div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => handleRemoveMod(mod.filename)}>
                  Remove
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <Collapsible title="Browse Modrinth">
        <div style={{ display: 'flex', gap: 8, paddingTop: 8 }}>
          <input
            className="input-field"
            type="text"
            value={modrinthQuery}
            onChange={(e) => setModrinthQuery(e.target.value)}
            placeholder="Search mods..."
            onKeyDown={(e) => e.key === 'Enter' && handleSearchModrinth()}
            style={{ flex: 1 }}
          />
          <Button variant="primary" onClick={handleSearchModrinth} loading={searching}>
            Search
          </Button>
        </div>
        {modrinthResults.length > 0 && (
          <div className="mod-list" style={{ marginTop: 12 }}>
            {modrinthResults.map((mod) => (
              <div key={mod.project_id} className="mod-item">
                <div>
                  <div className="mod-item-name">{mod.title}</div>
                  <div className="mod-item-version" style={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {mod.description}
                  </div>
                </div>
                {mod.versions.length > 0 && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleInstallMod(mod.project_id, mod.versions[0])}
                  >
                    Install
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
        {modrinthResults.length === 0 && modrinthQuery && !searching && (
          <div style={{ fontSize: 13, color: 'var(--text-muted)', padding: '8px 0' }}>
            No results found
          </div>
        )}
      </Collapsible>
    </div>
  );
};

export default ModsTab;
