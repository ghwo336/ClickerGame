import React from 'react';
import { formatNumber, formatTime } from '../game/format';

interface Props {
  reward: number;
  seconds: number;
  onClaim: () => void;
  onDismiss: () => void;
}

const OfflineRewardModal: React.FC<Props> = ({ reward, seconds, onClaim, onDismiss }) => {
  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal__header">
          <h2>돌아오신 것을 환영합니다!</h2>
        </div>
        <div className="modal__body offline-reward-body">
          <p><strong>{formatTime(seconds)}</strong> 동안 자리를 비우셨습니다.</p>
          <p>채굴기가 생산한 해시:</p>
          <div className="offline-reward-amount">+{formatNumber(reward)} 해시</div>
          <p className="offline-reward-note">(오프라인 생산량의 60%, 최대 4시간)</p>
          <div className="offline-reward-actions">
            <button className="btn btn--primary" onClick={onClaim}>
              보상 받기
            </button>
            <button className="btn btn--secondary" onClick={onDismiss}>
              무시
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OfflineRewardModal;
