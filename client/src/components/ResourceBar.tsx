import React from 'react';
import { formatNumber } from '../game/format';

interface Props {
  hash: number;
  hashPerSec: number;
  clickValue: number;
  genesisShards: number;
  onOpenSettings: () => void;
  authControls?: React.ReactNode;
}

const ResourceBar: React.FC<Props> = ({
  hash,
  hashPerSec,
  clickValue,
  genesisShards,
  onOpenSettings,
  authControls,
}) => {
  return (
    <header className="resource-bar">
      <div className="resource-bar__items">
        <div className="resource-item resource-item--primary">
          <span className="resource-label">해시</span>
          <span className="resource-value">{formatNumber(hash)}</span>
        </div>
        <div className="resource-item">
          <span className="resource-label">해시/초</span>
          <span className="resource-value">{formatNumber(hashPerSec)}</span>
        </div>
        <div className="resource-item">
          <span className="resource-label">클릭</span>
          <span className="resource-value">{formatNumber(clickValue)}</span>
        </div>
        {genesisShards > 0 && (
          <div className="resource-item resource-item--shard">
            <span className="resource-label">파편</span>
            <span className="resource-value">{formatNumber(genesisShards)}</span>
          </div>
        )}
      </div>
      <div className="resource-bar__actions">
        {authControls}
        <button className="resource-bar__settings-btn" onClick={onOpenSettings} aria-label="설정">
          &#9881;
        </button>
      </div>
    </header>
  );
};

export default ResourceBar;
