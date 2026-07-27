import React from 'react';
import { Input } from './ui/Input';
import { Collapsible } from './ui/Collapsible';

interface WizardStep5Props {
  method: string;
  upnp: boolean;
  onMethodChange: (method: string) => void;
  onUpnpChange: (upnp: boolean) => void;
  customDomain?: string;
  onCustomDomainChange: (domain: string) => void;
  playitToken?: string;
  onPlayitTokenChange: (token: string) => void;
}

const methods = [
  { id: 'playit', label: 'playit.gg', desc: 'Free tunnel, auto-configured' },
  { id: 'direct', label: 'Direct IP', desc: 'Use your public IP address' },
  { id: 'upnp', label: 'UPnP', desc: 'Auto port forwarding' },
  { id: 'custom', label: 'Custom Domain', desc: 'Bring your own domain' },
];

const WizardStep5: React.FC<WizardStep5Props> = ({
  method,
  upnp,
  onMethodChange,
  onUpnpChange,
  customDomain,
  onCustomDomainChange,
  playitToken,
  onPlayitTokenChange,
}) => {
  return (
    <div>
      <div className="wizard-title">Network Setup</div>
      <div className="wizard-subtitle">Configure how players connect to your server</div>

      <div className="section">
        <div className="section-title">Connection Method</div>
        <div className="method-selector">
          {methods.map((m) => (
            <div
              key={m.id}
              className={`method-option ${method === m.id ? 'active' : ''}`}
              onClick={() => onMethodChange(m.id)}
            >
              <div style={{ fontWeight: 600, marginBottom: 2 }}>{m.label}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{m.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {method === 'playit' && (
        <div className="section">
          <Input
            label="playit.gg Token (optional)"
            value={playitToken ?? ''}
            onChange={onPlayitTokenChange}
            placeholder="Leave empty for auto-setup"
          />
        </div>
      )}

      <Collapsible title="UPnP Settings">
        <div style={{ paddingTop: 8 }}>
          <div
            className="toggle-row"
            onClick={() => onUpnpChange(!upnp)}
            style={{ cursor: 'pointer' }}
          >
            <span className="toggle-label">Enable UPnP</span>
            <div className={`toggle ${upnp ? 'on' : ''}`}>
              <div className="toggle-knob" />
            </div>
          </div>
        </div>
      </Collapsible>

      <Collapsible title="Custom Domain">
        <div style={{ paddingTop: 8 }}>
          <Input
            label="Domain"
            value={customDomain ?? ''}
            onChange={onCustomDomainChange}
            placeholder="mc.example.com"
          />
        </div>
      </Collapsible>
    </div>
  );
};

export default WizardStep5;
