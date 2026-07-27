import React, { useState, useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';
import type { CreateServerConfig, GameSlug, LoaderType, AppAction } from '../types';
import { Button } from './ui/Button';
import { useToast } from './ui/Toast';
import WizardStep1 from './WizardStep1';
import WizardStep2 from './WizardStep2';
import WizardStep3 from './WizardStep3';
import WizardStep4 from './WizardStep4';
import WizardStep5 from './WizardStep5';
import WizardStep6 from './WizardStep6';

const TOTAL_STEPS = 6;

interface CreateWizardProps {
  onComplete: () => void;
  onCancel: () => void;
  dispatch: React.Dispatch<AppAction>;
}

const CreateWizard: React.FC<CreateWizardProps> = ({ onComplete, onCancel, dispatch }) => {
  const [step, setStep] = useState(0);
  const { toast } = useToast();

  const [config, setConfig] = useState<CreateServerConfig>({
    game: '' as GameSlug,
    version: '',
    loader: 'vanilla',
    name: '',
    ram_mb: 2048,
    network_method: 'playit',
    upnp_enabled: false,
  });

  const updateConfig = useCallback(<K extends keyof CreateServerConfig>(key: K, value: CreateServerConfig[K]) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleNext = useCallback(() => {
    setStep((s) => Math.min(s + 1, TOTAL_STEPS - 1));
  }, []);

  const handleBack = useCallback(() => {
    setStep((s) => Math.max(s - 1, 0));
  }, []);

  const handleCreate = useCallback(async () => {
    try {
      await invoke('create_server', { config });
      toast('Server created successfully', 'success');
      dispatch({ type: 'SET_VIEW', view: 'dashboard' });
      onComplete();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      toast(`Failed to create server: ${msg}`, 'error');
    }
  }, [config, toast, onComplete, dispatch]);

  return (
    <div className="wizard">
      <div className="wizard-header">
        <Button variant="ghost" onClick={onCancel}>
          ← Back
        </Button>
        <span style={{ fontSize: 14, fontWeight: 600 }}>New Server</span>
        <div className="wizard-steps">
          {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
            <div
              key={i}
              className={`wizard-step-dot ${i === step ? 'active' : ''} ${i < step ? 'done' : ''}`}
            />
          ))}
        </div>
      </div>

      <div className="wizard-body">
        {step === 0 && <WizardStep1 value={config.game} onChange={(v) => updateConfig('game', v)} />}
        {step === 1 && <WizardStep2 game={config.game} value={config.version} onChange={(v) => updateConfig('version', v)} />}
        {step === 2 && <WizardStep3 value={config.loader} onChange={(v) => updateConfig('loader', v)} />}
        {step === 3 && (
          <WizardStep4
            name={config.name}
            ramMb={config.ram_mb}
            onNameChange={(v) => updateConfig('name', v)}
            onRamChange={(v) => updateConfig('ram_mb', v)}
          />
        )}
        {step === 4 && (
          <WizardStep5
            method={config.network_method}
            upnp={config.upnp_enabled}
            onMethodChange={(v) => updateConfig('network_method', v)}
            onUpnpChange={(v) => updateConfig('upnp_enabled', v)}
            customDomain={config.custom_domain}
            onCustomDomainChange={(v) => updateConfig('custom_domain', v)}
            playitToken={config.playit_token}
            onPlayitTokenChange={(v) => updateConfig('playit_token', v)}
          />
        )}
        {step === 5 && <WizardStep6 config={config} />}
      </div>

      <div className="wizard-footer">
        <Button variant="ghost" onClick={handleBack} disabled={step === 0}>
          Previous
        </Button>
        {step < TOTAL_STEPS - 1 ? (
          <Button
            variant="primary"
            onClick={handleNext}
            disabled={
              (step === 0 && !config.game) ||
              (step === 1 && !config.version) ||
              (step === 3 && !config.name.trim())
            }
          >
            Next
          </Button>
        ) : (
          <Button variant="primary" onClick={handleCreate}>
            Create Server
          </Button>
        )}
      </div>
    </div>
  );
};

export default CreateWizard;
