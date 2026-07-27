import React, { useState } from 'react';
import type { GameSlug } from '../types';

interface GameOption {
  slug: GameSlug;
  name: string;
  icon: string;
}

const games: GameOption[] = [
  { slug: 'minecraft', name: 'Minecraft', icon: '⛏' },
  { slug: 'valheim', name: 'Valheim', icon: '🛡' },
  { slug: 'terraria', name: 'Terraria', icon: '🗡' },
  { slug: 'satisfactory', name: 'Satisfactory', icon: '🏭' },
  { slug: 'palworld', name: 'Palworld', icon: '🔵' },
  { slug: 'enshrouded', name: 'Enshrouded', icon: '🌑' },
];

interface WizardStep1Props {
  value: GameSlug;
  onChange: (game: GameSlug) => void;
}

const WizardStep1: React.FC<WizardStep1Props> = ({ value, onChange }) => {
  const [search, setSearch] = useState('');

  const filtered = games.filter((g) => g.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <div className="wizard-title">Choose a Game</div>
      <div className="wizard-subtitle">Select the game you want to host a server for</div>
      <div className="search-bar">
        <input
          className="input-field"
          type="text"
          placeholder="Search games..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <div className="game-grid">
        {filtered.map((game) => (
          <div
            key={game.slug}
            className={`game-card ${value === game.slug ? 'selected' : ''}`}
            onClick={() => onChange(game.slug)}
          >
            <div className="game-card-icon">{game.icon}</div>
            <div className="game-card-name">{game.name}</div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div style={{ gridColumn: '1 / -1', textAlign: 'center', color: 'var(--text-muted)', padding: 20 }}>
            No games found
          </div>
        )}
      </div>
    </div>
  );
};

export default WizardStep1;
