import React, { useState } from 'react';

interface CollapsibleProps {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  onToggle?: (open: boolean) => void;
}

export const Collapsible: React.FC<CollapsibleProps> = ({ title, children, defaultOpen = false, onToggle }) => {
  const [open, setOpen] = useState(defaultOpen);

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    onToggle?.(next);
  };

  return (
    <div>
      <div className="collapsible-header" onClick={handleToggle} role="button" tabIndex={0}>
        <span>{title}</span>
        <span className={`collapsible-chevron ${open ? 'open' : ''}`}>▼</span>
      </div>
      {open && <div className="collapsible-body">{children}</div>}
    </div>
  );
};
