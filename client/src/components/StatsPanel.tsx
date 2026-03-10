import React from 'react';
import { formatNumber, formatTime } from '../game/format';

interface Props {
  totalClicks: number;
  lifetimeHash: number;
  totalBuildingsPurchased: number;
  clickValue: number;
  bestHashPerSec: number;
  totalPrestiges: number;
  sessionStartedAt: number;
  now: number;
}

const StatsPanel: React.FC<Props> = ({
  totalClicks,
  lifetimeHash,
  totalBuildingsPurchased,
  clickValue,
  bestHashPerSec,
  totalPrestiges,
  sessionStartedAt,
  now,
}) => {
  const sessionDuration = Math.max(0, (now - sessionStartedAt) / 1000);

  return (
    <div className="stats-panel">
      <h3 className="stats-panel__title">통계</h3>
      <div className="stats-grid">
        <div className="stat-row">
          <span className="stat-label">세션 시간</span>
          <span className="stat-value">{formatTime(sessionDuration)}</span>
        </div>
        <div className="stat-row">
          <span className="stat-label">총 클릭 수</span>
          <span className="stat-value">{formatNumber(totalClicks)}</span>
        </div>
        <div className="stat-row">
          <span className="stat-label">누적 해시</span>
          <span className="stat-value">{formatNumber(lifetimeHash)}</span>
        </div>
        <div className="stat-row">
          <span className="stat-label">구매한 건물 수</span>
          <span className="stat-value">{formatNumber(totalBuildingsPurchased)}</span>
        </div>
        <div className="stat-row">
          <span className="stat-label">현재 클릭 값</span>
          <span className="stat-value">{formatNumber(clickValue)}</span>
        </div>
        <div className="stat-row">
          <span className="stat-label">최고 해시/초</span>
          <span className="stat-value">{formatNumber(bestHashPerSec)}</span>
        </div>
        <div className="stat-row">
          <span className="stat-label">총 프레스티지 횟수</span>
          <span className="stat-value">{totalPrestiges}</span>
        </div>
      </div>
    </div>
  );
};

export default StatsPanel;
