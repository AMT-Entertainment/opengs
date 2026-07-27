import React, { useState } from 'react';
import type { ServerDetail } from '../types';
import { Button } from './ui/Button';
import { Collapsible } from './ui/Collapsible';
import { Input } from './ui/Input';
import QRModal from './QRModal';

interface NetworkTabProps {
  server: ServerDetail;
}

const NetworkTab: React.FC<NetworkTabProps> = ({ server }) => {
  const [showQR, setShowQR] = useState(false);
  const [method, setMethod] = useState(server.network_status.method || 'playit');
  const address = server.network_status.address
    ? `${server.network_status.address}:${server.network_status.port ?? 25565}`
    : 'Not available';

  const handleCopy = () => {
    navigator.clipboard.writeText(address);
  };

  return (
    <div>
      <div className="section">
        <div className="section-title">Server Address</div>
        <div className="address-display">
          <span className="address-text">{address}</span>
          <Button variant="ghost" size="sm" onClick={handleCopy}>
            Copy
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setShowQR(true)}>
            QR
          </Button>
        </div>
      </div>

      <div className="section">
        <div className="section-title">Connection Method</div>
        <div className="method-selector">
          {['playit', 'direct', 'upnp', 'custom'].map((m) => (
            <div
              key={m}
              className={`method-option ${method === m ? 'active' : ''}`}
              onClick={() => setMethod(m)}
            >
              {m.charAt(0).toUpperCase() + m.slice(1)}
            </div>
          ))}
        </div>
      </div>

      <Collapsible title="Custom Domain">
        <div style={{ paddingTop: 8 }}>
          <Input label="Domain" value="" onChange={() => {}} placeholder="mc.example.com" />
        </div>
      </Collapsible>

      <Collapsible title="Ports">
        <div style={{ paddingTop: 8, fontSize: 13, color: 'var(--text-muted)' }}>
          Game port: {server.port ?? 25565}
        </div>
      </Collapsible>

      <Collapsible title="UPnP Details">
        <div style={{ paddingTop: 8, fontSize: 13, color: 'var(--text-muted)' }}>
          Status: {server.network_status.upnp_status || 'Not configured'}
        </div>
      </Collapsible>

      {showQR && (
        <QRModal
          address={address}
          serverName={server.name}
          gameSlug={server.game_slug}
          version={server.version}
          loader={server.loader || undefined}
          onClose={() => setShowQR(false)}
        />
      )}
    </div>
  );
};

export default NetworkTab;
