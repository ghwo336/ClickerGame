import React, { useRef, useCallback, useEffect, useState } from 'react';
import { formatNumber } from '../game/format';
import { getClickValue } from '../game/engine';
import type { GameState } from '../game/types';

interface FloatingText {
  id: number;
  value: string;
  x: number;
  y: number;
}

interface Props {
  state: GameState;
  onClickCore: () => void;
  reduceMotion: boolean;
}

let floatId = 0;

const CoreButton: React.FC<Props> = ({ state, onClickCore, reduceMotion }) => {
  const btnRef = useRef<HTMLButtonElement>(null);
  const [floats, setFloats] = useState<FloatingText[]>([]);
  const [pulse, setPulse] = useState(false);

  const handleClick = useCallback(
    (e: React.MouseEvent | React.TouchEvent) => {
      onClickCore();

      if (!reduceMotion) {
        setPulse(true);
        setTimeout(() => setPulse(false), 150);
      }

      const cv = getClickValue(state);
      let x = 50;
      let y = 30;
      if (btnRef.current) {
        const rect = btnRef.current.getBoundingClientRect();
        if ('clientX' in e) {
          x = ((e.clientX - rect.left) / rect.width) * 100;
          y = ((e.clientY - rect.top) / rect.height) * 100;
        } else if (e.touches && e.touches.length > 0) {
          x = ((e.touches[0].clientX - rect.left) / rect.width) * 100;
          y = ((e.touches[0].clientY - rect.top) / rect.height) * 100;
        }
      }

      const id = ++floatId;
      const text = `+${formatNumber(cv)}`;
      setFloats((prev) => [...prev, { id, value: text, x, y }]);
      setTimeout(() => {
        setFloats((prev) => prev.filter((f) => f.id !== id));
      }, reduceMotion ? 100 : 800);
    },
    [onClickCore, state, reduceMotion]
  );

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        if (
          document.activeElement === btnRef.current ||
          document.activeElement === document.body
        ) {
          e.preventDefault();
          onClickCore();
          const cv = getClickValue(state);
          if (!reduceMotion) {
            setPulse(true);
            setTimeout(() => setPulse(false), 150);
          }
          const id = ++floatId;
          setFloats((prev) => [...prev, { id, value: `+${formatNumber(cv)}`, x: 50, y: 40 }]);
          setTimeout(() => setFloats((prev) => prev.filter((f) => f.id !== id)), reduceMotion ? 100 : 800);
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClickCore, state, reduceMotion]);

  return (
    <div className="core-button-wrapper">
      <button
        ref={btnRef}
        className={`core-button ${pulse ? 'core-button--pulse' : ''}`}
        onClick={handleClick}
        onTouchEnd={(e) => {
          e.preventDefault();
          handleClick(e);
        }}
        aria-label="해시 채굴"
      >
        <div className="core-button__icon">&#x2B22;</div>
        <div className="core-button__label">채굴</div>
      </button>
      <div className="floating-text-container" aria-hidden="true">
        {floats.map((f) => (
          <span
            key={f.id}
            className={`floating-text ${reduceMotion ? 'floating-text--instant' : ''}`}
            style={{ left: `${f.x}%`, top: `${f.y}%` }}
          >
            {f.value}
          </span>
        ))}
      </div>
    </div>
  );
};

export default CoreButton;
