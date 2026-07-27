import React from 'react';
import type { ServerStatus } from '../../types';

interface StatusDotProps {
  status: ServerStatus | 'unknown';
}

export const StatusDot: React.FC<StatusDotProps> = ({ status }) => {
  return <span className={`status-dot ${status}`} title={status} />;
};
