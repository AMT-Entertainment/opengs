import React from 'react';

interface ButtonProps {
  children: React.ReactNode;
  onClick?: (e: React.MouseEvent) => void;
  variant?: 'primary' | 'danger' | 'secondary' | 'ghost' | 'icon';
  disabled?: boolean;
  loading?: boolean;
  className?: string;
  type?: 'button' | 'submit' | 'reset';
  size?: 'sm' | 'md' | 'lg';
  style?: React.CSSProperties;
}

const variantClass: Record<string, string> = {
  primary: 'btn-primary',
  danger: 'btn-danger',
  secondary: 'btn-secondary',
  ghost: 'btn-ghost',
  icon: 'btn-icon',
};

const sizeClass: Record<string, string> = {
  sm: 'btn-sm',
  md: '',
  lg: 'btn-lg',
};

export const Button: React.FC<ButtonProps> = ({
  children,
  onClick,
  variant = 'secondary',
  disabled = false,
  loading = false,
  className = '',
  type = 'button',
  size = 'md',
  style,
}) => {
  return (
    <button
      type={type}
      className={`btn ${variantClass[variant] || ''} ${sizeClass[size] || ''} ${className}`}
      onClick={onClick}
      disabled={disabled || loading}
      style={style}
    >
      {loading ? (
        <span className="spinner" style={{ padding: 0, gap: 3 }}>
          <span className="spinner-dot" style={{ width: 5, height: 5 }} />
          <span className="spinner-dot" style={{ width: 5, height: 5 }} />
          <span className="spinner-dot" style={{ width: 5, height: 5 }} />
        </span>
      ) : (
        children
      )}
    </button>
  );
};
