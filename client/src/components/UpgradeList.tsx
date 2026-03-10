import React from 'react';
import type { GameState, BuildingId, UpgradeId } from '../game/types';
import { UPGRADES, BUILDING_UPGRADES, BUILDINGS_MAP } from '../game/config';
import { getBuildingUpgradeCost } from '../game/engine';
import { formatNumber } from '../game/format';

interface Props {
  state: GameState;
  onBuyUpgrade: (id: UpgradeId) => void;
  onBuyBuildingUpgrade: (buildingId: BuildingId, level: 1 | 2) => void;
  canPrestige: boolean;
  prestigeShardGain: number;
  onPrestige: () => void;
}

const UpgradeList: React.FC<Props> = ({
  state,
  onBuyUpgrade,
  onBuyBuildingUpgrade,
  canPrestige,
  prestigeShardGain,
  onPrestige,
}) => {
  return (
    <div className="upgrade-list">
      {/* 프레스티지 섹션 */}
      <div className="upgrade-section">
        <h3 className="upgrade-section__title">프레스티지</h3>
        {canPrestige ? (
          <button
            className={`upgrade-card upgrade-card--prestige ${prestigeShardGain > 0 ? 'upgrade-card--available' : 'upgrade-card--locked'}`}
            onClick={() => prestigeShardGain > 0 && onPrestige()}
            disabled={prestigeShardGain <= 0}
          >
            <div className="upgrade-card__name">제네시스 리셋</div>
            <div className="upgrade-card__desc">
              진행 상황을 초기화하고 제네시스 파편 {prestigeShardGain}개를 획득합니다.
              각 파편은 모든 생산량에 +5% 보너스를 줍니다.
            </div>
            {prestigeShardGain <= 0 && (
              <div className="upgrade-card__reason">파편을 얻으려면 더 많은 누적 해시가 필요합니다</div>
            )}
          </button>
        ) : (
          <div className="upgrade-card upgrade-card--locked upgrade-card--prestige">
            <div className="upgrade-card__name">제네시스 리셋</div>
            <div className="upgrade-card__desc">누적 해시 100K 달성 시 프레스티지가 해금됩니다.</div>
            <div className="upgrade-card__reason">
              누적 해시 {formatNumber(100000 - state.lifetimeHash)} 더 필요
            </div>
          </div>
        )}
      </div>

      {/* 일반 업그레이드 */}
      <div className="upgrade-section">
        <h3 className="upgrade-section__title">업그레이드</h3>
        {UPGRADES.map((def) => {
          const purchased = state.purchasedUpgrades.includes(def.id);
          const unlocked = def.unlockCondition(state);
          const canAfford = state.hash >= def.cost;

          if (purchased) {
            return (
              <div key={def.id} className="upgrade-card upgrade-card--purchased">
                <div className="upgrade-card__name">{def.name} &#10003;</div>
                <div className="upgrade-card__desc">{def.description}</div>
              </div>
            );
          }

          if (!unlocked) return null;

          return (
            <button
              key={def.id}
              className={`upgrade-card ${canAfford ? 'upgrade-card--available' : 'upgrade-card--locked'}`}
              onClick={() => canAfford && onBuyUpgrade(def.id)}
              disabled={!canAfford}
            >
              <div className="upgrade-card__name">{def.name}</div>
              <div className="upgrade-card__desc">{def.description}</div>
              <div className="upgrade-card__cost">비용: {formatNumber(def.cost)} H</div>
              {!canAfford && (
                <div className="upgrade-card__reason">
                  해시 {formatNumber(def.cost - state.hash)} 더 필요
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* 건물 업그레이드 */}
      <div className="upgrade-section">
        <h3 className="upgrade-section__title">건물 업그레이드</h3>
        {BUILDING_UPGRADES.map((def) => {
          const currentLevel = state.buildingUpgrades[def.buildingId];
          const owned = state.buildings[def.buildingId];
          const cost = getBuildingUpgradeCost(def.buildingId, def.level);
          const canAfford = state.hash >= cost;
          const meetsOwned = owned >= def.unlockOwned;
          const isNextLevel = def.level === currentLevel + 1;

          if (def.level <= currentLevel) {
            return (
              <div key={`${def.buildingId}-${def.level}`} className="upgrade-card upgrade-card--purchased">
                <div className="upgrade-card__name">{def.name} &#10003;</div>
                <div className="upgrade-card__desc">{def.description}</div>
              </div>
            );
          }

          if (!isNextLevel || !meetsOwned) {
            if (owned === 0) return null;
            return (
              <div key={`${def.buildingId}-${def.level}`} className="upgrade-card upgrade-card--locked">
                <div className="upgrade-card__name">{def.name}</div>
                <div className="upgrade-card__desc">{def.description}</div>
                <div className="upgrade-card__reason">
                  {!isNextLevel
                    ? `${BUILDINGS_MAP[def.buildingId].name} Mk.${def.level === 2 ? 'II' : 'I'} 먼저 구매 필요`
                    : `${BUILDINGS_MAP[def.buildingId].name} ${def.unlockOwned}개 필요 (현재 ${owned}개)`}
                </div>
              </div>
            );
          }

          return (
            <button
              key={`${def.buildingId}-${def.level}`}
              className={`upgrade-card ${canAfford ? 'upgrade-card--available' : 'upgrade-card--locked'}`}
              onClick={() => canAfford && onBuyBuildingUpgrade(def.buildingId, def.level)}
              disabled={!canAfford}
            >
              <div className="upgrade-card__name">{def.name}</div>
              <div className="upgrade-card__desc">{def.description}</div>
              <div className="upgrade-card__cost">비용: {formatNumber(cost)} H</div>
              {!canAfford && (
                <div className="upgrade-card__reason">
                  해시 {formatNumber(cost - state.hash)} 더 필요
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default UpgradeList;
