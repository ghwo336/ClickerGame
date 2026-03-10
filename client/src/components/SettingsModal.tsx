import React, { useState } from 'react';
import type { Settings } from '../game/types';

interface Props {
  settings: Settings;
  accountLabel: string;
  saveModeLabel: string;
  onToggle: (key: keyof Settings) => void;
  onReset: () => void;
  onForceSave: () => void;
  onClose: () => void;
}

const SettingsModal: React.FC<Props> = ({
  settings,
  accountLabel,
  saveModeLabel,
  onToggle,
  onReset,
  onForceSave,
  onClose,
}) => {
  const [confirmingReset, setConfirmingReset] = useState(false);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal__header">
          <h2>설정</h2>
          <button className="modal__close" onClick={onClose} aria-label="닫기">
            &#10005;
          </button>
        </div>

        <div className="modal__body">
          <div className="settings-summary">
            <div className="settings-summary__item">
              <span>계정</span>
              <strong>{accountLabel}</strong>
            </div>
            <div className="settings-summary__item">
              <span>저장 방식</span>
              <strong>{saveModeLabel}</strong>
            </div>
          </div>

          <label className="setting-row">
            <span>모션 줄이기</span>
            <input
              type="checkbox"
              checked={settings.reduceMotion}
              onChange={() => onToggle('reduceMotion')}
            />
          </label>

          <label className="setting-row">
            <span>효과음</span>
            <input
              type="checkbox"
              checked={settings.soundEnabled}
              onChange={() => onToggle('soundEnabled')}
            />
          </label>

          <div className="setting-actions">
            <button className="btn btn--secondary" onClick={onForceSave}>
              지금 저장
            </button>

            {!confirmingReset ? (
              <button className="btn btn--danger" onClick={() => setConfirmingReset(true)}>
                저장 초기화
              </button>
            ) : (
              <div className="reset-confirm">
                <span>정말 초기화하시겠습니까? 되돌릴 수 없습니다.</span>
                <button
                  className="btn btn--danger"
                  onClick={() => {
                    onReset();
                    setConfirmingReset(false);
                    onClose();
                  }}
                >
                  네, 초기화
                </button>
                <button className="btn btn--secondary" onClick={() => setConfirmingReset(false)}>
                  취소
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
