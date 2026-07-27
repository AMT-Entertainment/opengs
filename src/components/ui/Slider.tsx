import React, { useCallback } from 'react';

interface Marker {
  value: number;
  label: string;
}

interface SliderProps {
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
  label?: string;
  markers?: Marker[];
}

export const Slider: React.FC<SliderProps> = ({ min, max, step, value, onChange, label, markers }) => {
  const pct = ((value - min) / (max - min)) * 100;

  const handleTrackClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const val = Math.round((min + x * (max - min)) / step) * step;
      onChange(Math.max(min, Math.min(max, val)));
    },
    [min, max, step, onChange]
  );

  return (
    <div className="slider-root">
      {(label || value !== undefined) && (
        <div className="slider-header">
          <span>{label ?? ''}</span>
          <span>{value}</span>
        </div>
      )}
      <div className="slider-track" onClick={handleTrackClick}>
        <div className="slider-fill" style={{ width: `${pct}%` }} />
        <div className="slider-thumb" style={{ left: `${pct}%` }} />
      </div>
      {markers && (
        <div className="slider-markers">
          {markers.map((m) => (
            <span key={m.value} className="slider-marker">
              {m.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
