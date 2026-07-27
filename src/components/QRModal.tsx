import React, { useEffect, useRef, useCallback } from 'react';
import QRCode from 'qrcode';
import { Button } from './ui/Button';

interface QRModalProps {
  address: string;
  serverName: string;
  onClose: () => void;
}

const QRModal: React.FC<QRModalProps> = ({ address, serverName, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [message, setMessage] = React.useState('');

  useEffect(() => {
    if (canvasRef.current && address) {
      QRCode.toCanvas(canvasRef.current, address, {
        width: 256,
        margin: 2,
        color: { dark: '#000000', light: '#ffffff' },
      });
    }
  }, [address]);

  const handleCopyLink = useCallback(() => {
    navigator.clipboard.writeText(address);
  }, [address]);

  const handleShare = useCallback(() => {
    const shareText = message
      ? `Join my ${serverName} server!\n${address}\n\n${message}`
      : `Join my ${serverName} server!\n${address}`;
    navigator.clipboard.writeText(shareText);
  }, [address, serverName, message]);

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
          <div className="qr-url">{address}</div>
          <textarea
            className="qr-message-input"
            placeholder="Add a message (optional)"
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
