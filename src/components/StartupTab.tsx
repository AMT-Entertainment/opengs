import React, { useState, useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';
import type { ServerDetail } from '../types';
import { Slider } from './ui/Slider';
import { Input } from './ui/Input';
import { Collapsible } from './ui/Collapsible';
import { Button } from './ui/Button';
import { useToast } from './ui/Toast';

interface StartupTabProps {
  server: ServerDetail;
  onUpdate: () => void;
}

const StartupTab: React.FC<StartupTabProps> = ({ server, onUpdate }) => {
  const [ramMb, setRamMb] = useState(server.ram_mb);
  const [javaPath, setJavaPath] = useState(server.java_path || '');
  const [jvmArgs, setJvmArgs] = useState(server.jvm_args || '');
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const [propsText, setPropsText] = useState(
    Object.entries(server.server_properties || {})
      .map(([k, v]) => `${k}=${v}`)
      .join('\n')
  );

  const handleSave = useCallback(async () => {
    setSaving(true);
    try {
      const props: Record<string, string> = {};
      propsText.split('\n').forEach((line) => {
        const idx = line.indexOf('=');
        if (idx > 0) {
          props[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
        }
      });
      await invoke('update_startup_config', {
        serverId: server.id,
        ramMb,
        javaPath: javaPath || null,
        jvmArgs: jvmArgs || null,
        serverProperties: props,
      });
      toast('Startup configuration saved', 'success');
      onUpdate();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      toast(`Save failed: ${msg}`, 'error');
    } finally {
      setSaving(false);
    }
  }, [server.id, ramMb, javaPath, jvmArgs, propsText, toast, onUpdate]);

  return (
    <div>
      <div className="section">
        <Slider
          label="Memory (RAM)"
          min={512}
          max={32768}
          step={256}
          value={ramMb}
          onChange={setRamMb}
          markers={[
            { value: 1024, label: '1 GB' },
            { value: 4096, label: '4 GB' },
            { value: 8192, label: '8 GB' },
            { value: 16384, label: '16 GB' },
            { value: 32768, label: '32 GB' },
          ]}
        />
      </div>

      <div className="section">
        <Input label="Java Path" value={javaPath} onChange={setJavaPath} placeholder="Leave empty for auto-detect" />
      </div>

      <Collapsible title="JVM Arguments">
        <div style={{ paddingTop: 8 }}>
          <textarea
            className="editor-textarea"
            value={jvmArgs}
            onChange={(e) => setJvmArgs(e.target.value)}
            placeholder="-Xms1G -Xmx2G -XX:+UseG1GC"
            rows={4}
          />
        </div>
      </Collapsible>

      <Collapsible title="Server Properties" defaultOpen>
        <div className="section-desc" style={{ paddingTop: 8 }}>
          Edit server.properties values (key=value per line)
        </div>
        <textarea
          className="editor-textarea"
          value={propsText}
          onChange={(e) => setPropsText(e.target.value)}
          rows={10}
        />
      </Collapsible>

      <Button variant="primary" onClick={handleSave} loading={saving} style={{ marginTop: 8 }}>
        Save Changes
      </Button>
    </div>
  );
};

export default StartupTab;
