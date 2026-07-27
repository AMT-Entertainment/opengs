import React, { useEffect, useRef, useCallback } from 'react';
import QRCode from 'qrcode';
import { Button } from './ui/Button';

interface QRModalProps {
  address: string;
  serverName: string;
  gameSlug?: string;
  version?: string;
  loader?: string;
  onClose: () => void;
}

const INVITE_BASE = 'https://AMT-Entertainment.github.io/opengs-invite/';

function buildInviteUrl(props: QRModalProps): string {
  const params = new URLSearchParams();
  if (props.gameSlug) params.set('game', props.gameSlug);
  params.set('name', props.serverName);
  params.set('addr', props.address);
  if (props.version) params.set('ver', props.version);
  if (props.loader) params.set('loader', props.loader);
  return `${INVITE_BASE}?${params.toString()}`;
}

const QRModal: React.FC<QRModalProps> = ({ address, serverName, onClose, gameSlug, version, loader }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [message, setMessage] = React.useState('');
  const inviteUrl = buildInviteUrl({ address, serverName, onClose, gameSlug, version, loader });

  useEffect(() => {
    if (canvasRef.current && inviteUrl) {
      QRCode.toCanvas(canvasRef.current, inviteUrl, {
        width: 256,
        margin: 2,
        color: { dark: '#ffffff', light: '#00000000' },
      });
    }
  }, [inviteUrl]);

  const handleCopyLink = useCallback(() => {
    navigator.clipboard.writeText(inviteUrl);
  }, [inviteUrl]);

  const handleShare = useCallback(() => {
    const fullMsg = message
      ? `${inviteUrl}\n\n${message}`
      : inviteUrl;
    navigator.clipboard.writeText(fullMsg);
  }, [inviteUrl, message]);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Share Server</h2>
          <Button variant="ghost" onClick={onClose}>
            ✕
          </Button>
        </div>
        <div className="qr-container">
          <canvas ref={canvasRef} className="qr-canvas" />
          <div className="qr-url">{inviteUrl}</div>
          <textarea
            className="qr-message-input"
            placeholder="Add a message for friends (optional)"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={2}
          />
          <div className="qr-actions">
            <Button variant="secondary" onClick={handleCopyLink} style={{ flex: 1 }}>
              Copy Link
            </Button>
            <Button variant="primary" onClick={handleShare} style={{ flex: 1 }}>
              Copy Invite
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QRModal;
