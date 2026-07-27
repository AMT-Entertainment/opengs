import React from 'react';

interface CardProps {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  accentColor?: string;
}

export const Card: React.FC<CardProps> = ({ children, onClick, className = '', accentColor }) => {
  return (
    <div
      className={`card ${onClick ? 'card-clickable' : ''} ${accentColor ? 'card-accent' : ''} ${className}`}
      onClick={onClick}
      style={accentColor ? { borderLeftColor: accentColor } : undefined}
    >
      {children}
    </div>
  );
};
