import React, { useState } from 'react';
import { Input } from './ui/Input';
import { Slider } from './ui/Slider';
import { Collapsible } from './ui/Collapsible';

interface WizardStep4Props {
  name: string;
  ramMb: number;
  onNameChange: (name: string) => void;
  onRamChange: (ram: number) => void;
}

const WizardStep4: React.FC<WizardStep4Props> = ({ name, ramMb, onNameChange, onRamChange }) => {
  const [javaPath, setJavaPath] = useState('');
  const [jvmArgs, setJvmArgs] = useState('');

  return (
    <div>
      <div className="wizard-title">Server Settings</div>
      <div className="wizard-subtitle">Configure your server name and resources</div>

      <div className="section">
        <Input label="Server Name" value={name} onChange={onNameChange} placeholder="My Awesome Server" />
      </div>

      <div className="section">
        <Slider
          label="Memory (RAM)"
          min={1024}
          max={16384}
          step={256}
          value={ramMb}
          onChange={onRamChange}
          markers={[
            { value: 1024, label: '1 GB' },
            { value: 4096, label: '4 GB' },
            { value: 8192, label: '8 GB' },
            { value: 16384, label: '16 GB' },
          ]}
        />
      </div>

      <Collapsible title="Advanced Settings">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingTop: 8 }}>
          <Input
            label="Java Path (optional)"
            value={javaPath}
            onChange={setJavaPath}
            placeholder="Leave empty for auto-detect"
          />
          <Input
            label="JVM Arguments (optional)"
            value={jvmArgs}
            onChange={setJvmArgs}
            placeholder="-Xms1G -Xmx2G"
            multiline
            rows={3}
          />
        </div>
      </Collapsible>
    </div>
  );
};

export default WizardStep4;
