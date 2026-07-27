import React from 'react';

export const Spinner: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div className={`spinner ${className}`}>
      <div className="spinner-dot" />
      <div className="spinner-dot" />
      <div className="spinner-dot" />
    </div>
  );
};
