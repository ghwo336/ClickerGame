import React from 'react';
import type { GameState, BuildingId } from '../game/types';
import { BUILDINGS } from '../game/config';
import { getBuildingCost, getBuildingMultiplier } from '../game/engine';
import { formatNumber } from '../game/format';

interface Props {
  state: GameState;
  onBuy: (id: BuildingId) => void;
}

const BuildingList: React.FC<Props> = ({ state, onBuy }) => {
  return (
    <div className="building-list">
      {BUILDINGS.map((def) => {
        const owned = state.buildings[def.id];
        const cost = getBuildingCost(def.id, owned);
        const canAfford = state.hash >= cost;
        const bm = getBuildingMultiplier(state, def.id);
        const prodEach = def.baseProduction * bm;

        return (
          <button
            key={def.id}
            className={`building-card ${canAfford ? 'building-card--available' : 'building-card--locked'}`}
            onClick={() => canAfford && onBuy(def.id)}
            disabled={!canAfford}
          >
            <div className="building-card__header">
              <span className="building-card__name">{def.name}</span>
              <span className="building-card__owned">{owned}</span>
            </div>
            <div className="building-card__desc">{def.description}</div>
            <div className="building-card__footer">
              <span className="building-card__cost">
                비용: {formatNumber(cost)} H
              </span>
              <span className="building-card__prod">
                개당 +{formatNumber(prodEach)}/초
              </span>
            </div>
            {!canAfford && (
              <div className="building-card__reason">
                해시 {formatNumber(cost - state.hash)} 더 필요
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
};

export default BuildingList;
