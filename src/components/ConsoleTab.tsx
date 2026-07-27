import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useConsole } from '../hooks/useConsole';
import { Button } from './ui/Button';

interface ConsoleTabProps {
  serverId: string;
}

const ConsoleTab: React.FC<ConsoleTabProps> = ({ serverId }) => {
  const { lines, clear, sendCommand } = useConsole(serverId);
  const [input, setInput] = useState('');
  const [autoScroll, setAutoScroll] = useState(true);
  const outputRef = useRef<HTMLDivElement>(null);

  const handleSend = useCallback(() => {
    if (!input.trim()) return;
    sendCommand(input);
    setInput('');
  }, [input, sendCommand]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend]
  );

  useEffect(() => {
    if (autoScroll && outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [lines, autoScroll]);

  return (
    <div>
      <div className="section">
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 4, marginBottom: 8 }}>
          <div
            className="toggle-row"
            style={{ gap: 8, cursor: 'pointer', marginRight: 'auto', padding: 0 }}
            onClick={() => setAutoScroll(!autoScroll)}
          >
            <span className="toggle-label" style={{ fontSize: 12 }}>Auto-scroll</span>
            <div className={`toggle ${autoScroll ? 'on' : ''}`} style={{ width: 28, height: 16 }}>
              <div className="toggle-knob" style={{ width: 12, height: 12 }} />
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={clear}>
            Clear
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              const text = lines.map((l) => l.text).join('\n');
              navigator.clipboard.writeText(text);
            }}
          >
            Copy
          </Button>
        </div>
        <div className="console-output" ref={outputRef}>
          {lines.length === 0 && (
            <div style={{ color: 'var(--text-dim)', fontFamily: 'var(--font)' }}>
              Server console output will appear here...
            </div>
          )}
          {lines.map((line, i) => (
            <div key={i} className={`console-line ${line.level}`}>
              {line.text}
            </div>
          ))}
        </div>
      </div>
      <div className="console-input-row">
        <input
          className="input-field"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Enter command..."
        />
        <Button variant="primary" onClick={handleSend} disabled={!input.trim()}>
          Send
        </Button>
      </div>
    </div>
  );
};

export default ConsoleTab;
