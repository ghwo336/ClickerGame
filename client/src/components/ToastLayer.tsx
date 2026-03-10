import React, { useState, useEffect } from 'react';
import type { Toast } from '../game/types';

interface Props {
  subscribe: (fn: () => void) => () => void;
  getToasts: () => Toast[];
  reduceMotion: boolean;
}

const ToastLayer: React.FC<Props> = ({ subscribe, getToasts, reduceMotion }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    const update = () => setToasts(getToasts());
    const unsub = subscribe(update);
    update();
    return unsub;
  }, [subscribe, getToasts]);

  if (toasts.length === 0) return null;

  return (
    <div className="toast-layer" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${reduceMotion ? 'toast--instant' : ''}`}>
          {t.text}
        </div>
      ))}
    </div>
  );
};

export default ToastLayer;
