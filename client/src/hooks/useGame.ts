import { useReducer, useEffect, useRef, useCallback, useState } from 'react';
import type { GameState, GameAction, BuildingId, Toast } from '../game/types';
import type { AuthUser } from './useAuth';
import {
  getClickValue,
  getPassivePerSec,
  getBuildingCost,
  canPrestige,
  getPrestigeShardGain,
  getBuildingUpgradeCost,
  isFeverActive,
} from '../game/engine';
import {
  UPGRADES_MAP,
  BUILDINGS_MAP,
  MAX_OFFLINE_SECONDS,
  OFFLINE_REWARD_RATE,
  AUTOSAVE_INTERVAL,
  FEVER_CLICK_THRESHOLD,
  FEVER_CLICK_WINDOW,
  FEVER_DURATION,
  FEVER_COOLDOWN,
} from '../game/config';
import {
  createDefaultState,
  loadState,
  saveState,
  clearSave,
} from '../game/storage';
import { fetchCloudSave, saveCloudSave, deleteCloudSave } from '../game/cloud';

const CLOUD_SYNC_INTERVAL = 15000;

function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'CLICK': {
      const value = getClickValue(state);
      return {
        ...state,
        hash: state.hash + value,
        lifetimeHash: state.lifetimeHash + value,
        totalClicks: state.totalClicks + 1,
      };
    }

    case 'BUY_BUILDING': {
      const { buildingId } = action;
      const owned = state.buildings[buildingId];
      const cost = getBuildingCost(buildingId, owned);
      if (state.hash < cost) return state;
      return {
        ...state,
        hash: state.hash - cost,
        buildings: { ...state.buildings, [buildingId]: owned + 1 },
        totalBuildingsPurchased: state.totalBuildingsPurchased + 1,
      };
    }

    case 'BUY_UPGRADE': {
      const { upgradeId } = action;
      if (state.purchasedUpgrades.includes(upgradeId)) return state;
      const def = UPGRADES_MAP[upgradeId];
      if (!def) return state;
      if (state.hash < def.cost) return state;
      if (!def.unlockCondition(state)) return state;
      const applied = def.apply({ ...state, hash: state.hash - def.cost });
      return {
        ...applied,
        purchasedUpgrades: [...applied.purchasedUpgrades, upgradeId],
      };
    }

    case 'BUY_BUILDING_UPGRADE': {
      const { buildingId, level } = action;
      const currentLevel = state.buildingUpgrades[buildingId];
      if (level !== currentLevel + 1) return state;
      const cost = getBuildingUpgradeCost(buildingId, level);
      if (state.hash < cost) return state;
      const requiredOwned = level === 1 ? 10 : 25;
      if (state.buildings[buildingId] < requiredOwned) return state;
      return {
        ...state,
        hash: state.hash - cost,
        buildingUpgrades: {
          ...state.buildingUpgrades,
          [buildingId]: level as 0 | 1 | 2,
        },
      };
    }

    case 'TICK': {
      const dt = action.deltaTime;
      const now = Date.now();
      const pps = getPassivePerSec(state);
      const earned = pps * dt;
      const newHash = state.hash + earned;
      const newLifetime = state.lifetimeHash + earned;

      let fever = state.fever;
      if (fever.active && now >= fever.endsAt) {
        fever = { active: false, endsAt: 0, cooldownEndsAt: now + FEVER_COOLDOWN, gauge: 0 };
      }
      if (!fever.active && fever.cooldownEndsAt > 0 && now >= fever.cooldownEndsAt) {
        fever = { active: false, endsAt: 0, cooldownEndsAt: 0, gauge: 0 };
      }

      return {
        ...state,
        hash: newHash,
        lifetimeHash: newLifetime,
        bestHashPerSec: Math.max(state.bestHashPerSec, pps),
        lastActiveAt: now,
        fever: fever !== state.fever ? fever : state.fever,
      };
    }

    case 'ACTIVATE_FEVER': {
      const now = Date.now();
      if (state.fever.active) return state;
      if (state.fever.cooldownEndsAt > now) return state;
      return {
        ...state,
        fever: {
          active: true,
          endsAt: now + FEVER_DURATION,
          cooldownEndsAt: 0,
          gauge: FEVER_CLICK_THRESHOLD,
        },
      };
    }

    case 'UPDATE_FEVER_GAUGE': {
      if (state.fever.active) return state;
      return {
        ...state,
        fever: { ...state.fever, gauge: action.gauge },
      };
    }

    case 'PRESTIGE': {
      if (!canPrestige(state)) return state;
      const gained = getPrestigeShardGain(state);
      if (gained <= 0) return state;
      const defaults = createDefaultState();
      return {
        ...defaults,
        genesisShards: state.genesisShards + gained,
        lifetimeHash: state.lifetimeHash,
        totalPrestiges: state.totalPrestiges + 1,
        bestHashPerSec: state.bestHashPerSec,
        totalBuildingsPurchased: state.totalBuildingsPurchased,
        totalClicks: state.totalClicks,
        sessionStartedAt: state.sessionStartedAt,
        lastActiveAt: Date.now(),
        settings: { ...state.settings },
      };
    }

    case 'APPLY_OFFLINE_REWARD': {
      return {
        ...state,
        hash: state.hash + action.reward,
        lifetimeHash: state.lifetimeHash + action.reward,
      };
    }

    case 'TOGGLE_SETTING': {
      return {
        ...state,
        settings: {
          ...state.settings,
          [action.key]: !state.settings[action.key],
        },
      };
    }

    case 'RESET_SAVE': {
      clearSave();
      return createDefaultState();
    }

    case 'LOAD_STATE': {
      return action.state;
    }

    default:
      return state;
  }
}

export interface OfflineRewardInfo {
  reward: number;
  seconds: number;
}

export type CloudSyncStatus = 'local' | 'syncing' | 'saved' | 'error';

interface UseGameOptions {
  user: AuthUser | null;
  authLoading: boolean;
}

function computeOfflineReward(state: GameState | null): OfflineRewardInfo | null {
  if (!state || !state.unlockedOfflineReward || state.lastActiveAt <= 0) {
    return null;
  }

  const elapsed = (Date.now() - state.lastActiveAt) / 1000;
  if (elapsed <= 10) {
    return null;
  }

  const offlineSeconds = Math.min(elapsed, MAX_OFFLINE_SECONDS);
  const reward = getPassivePerSec(state) * offlineSeconds * OFFLINE_REWARD_RATE;
  if (reward <= 0) {
    return null;
  }

  return { reward, seconds: offlineSeconds };
}

function choosePreferredState(localState: GameState | null, remoteState: GameState | null) {
  if (!remoteState) {
    return { state: localState ?? createDefaultState(), source: 'local' as const };
  }
  if (!localState) {
    return { state: remoteState, source: 'remote' as const };
  }

  if (remoteState.lastActiveAt > localState.lastActiveAt) {
    return { state: remoteState, source: 'remote' as const };
  }
  if (localState.lastActiveAt > remoteState.lastActiveAt) {
    return { state: localState, source: 'local' as const };
  }
  if (remoteState.lifetimeHash > localState.lifetimeHash) {
    return { state: remoteState, source: 'remote' as const };
  }

  return { state: localState, source: 'local' as const };
}

export function useGame({ user, authLoading }: UseGameOptions) {
  const loadedLocalRef = useRef<GameState | null>();
  if (loadedLocalRef.current === undefined) {
    loadedLocalRef.current = loadState();
  }

  const loadedLocal = loadedLocalRef.current;
  const initialState = loadedLocal ?? createDefaultState();

  const [state, dispatch] = useReducer(gameReducer, initialState);
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>('local');
  const [cloudError, setCloudError] = useState<string | null>(null);

  const stateRef = useRef(state);
  stateRef.current = state;

  const persistedSnapshotRef = useRef<GameState | null>(loadedLocal);
  const offlineRewardRef = useRef<OfflineRewardInfo | null>(computeOfflineReward(loadedLocal));
  const clickTimestampsRef = useRef<number[]>([]);
  const toastsRef = useRef<Toast[]>([]);
  const toastIdRef = useRef(0);
  const toastListenersRef = useRef<Set<() => void>>(new Set());
  const cloudHydratedUserIdRef = useRef<string | null>(null);

  const addToast = useCallback((text: string) => {
    const id = ++toastIdRef.current;
    toastsRef.current = [...toastsRef.current, { id, text, expiresAt: Date.now() + 3000 }];
    toastListenersRef.current.forEach((fn) => fn());
  }, []);

  const setOfflineRewardState = useCallback((nextState: GameState | null) => {
    offlineRewardRef.current = computeOfflineReward(nextState);
  }, []);

  const subscribeToasts = useCallback((fn: () => void) => {
    toastListenersRef.current.add(fn);
    return () => {
      toastListenersRef.current.delete(fn);
    };
  }, []);

  const getToasts = useCallback(() => {
    const now = Date.now();
    const filtered = toastsRef.current.filter((t) => t.expiresAt > now);
    if (filtered.length !== toastsRef.current.length) {
      toastsRef.current = filtered;
    }
    return filtered;
  }, []);

  const persistLocalState = useCallback((targetState: GameState) => {
    const snapshot = saveState(targetState);
    if (snapshot) {
      persistedSnapshotRef.current = snapshot;
    }
    return snapshot;
  }, []);

  const syncCloudState = useCallback(
    async (targetState: GameState, options: { silent?: boolean } = {}) => {
      if (!user) {
        return false;
      }

      const localSnapshot = persistLocalState(targetState) ?? targetState;

      try {
        setCloudStatus('syncing');
        setCloudError(null);
        await saveCloudSave(localSnapshot);
        setCloudStatus('saved');
        return true;
      } catch (error) {
        setCloudStatus('error');
        setCloudError(error instanceof Error ? error.message : '클라우드 저장에 실패했습니다.');
        if (!options.silent) {
          addToast('클라우드 저장 실패');
        }
        return false;
      }
    },
    [addToast, persistLocalState, user]
  );

  useEffect(() => {
    let lastTime = performance.now();
    let rafId: number;

    const tick = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      const dt = Math.min(rawDt, 1);
      lastTime = now;
      if (dt > 0) {
        dispatch({ type: 'TICK', deltaTime: dt });
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      persistLocalState(stateRef.current);
    }, AUTOSAVE_INTERVAL);
    return () => clearInterval(interval);
  }, [persistLocalState]);

  useEffect(() => {
    const handler = () => {
      persistLocalState(stateRef.current);
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [persistLocalState]);

  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      if (toastsRef.current.some((t) => t.expiresAt <= now)) {
        toastsRef.current = toastsRef.current.filter((t) => t.expiresAt > now);
        toastListenersRef.current.forEach((fn) => fn());
      }
    }, 500);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (!user) {
      cloudHydratedUserIdRef.current = null;
      setCloudStatus('local');
      setCloudError(null);
      return;
    }

    if (cloudHydratedUserIdRef.current === user.id) {
      return;
    }

    let cancelled = false;
    setCloudStatus('syncing');
    setCloudError(null);

    void (async () => {
      try {
        const remoteSave = await fetchCloudSave();
        if (cancelled) {
          return;
        }

        const localSnapshot = persistedSnapshotRef.current;
        const merged = choosePreferredState(localSnapshot, remoteSave?.state ?? null);

        dispatch({ type: 'LOAD_STATE', state: merged.state });
        persistLocalState(merged.state);
        setOfflineRewardState(merged.state);
        cloudHydratedUserIdRef.current = user.id;
        setCloudStatus('saved');

        if (!remoteSave || merged.source === 'local') {
          const synced = await syncCloudState(merged.state, { silent: true });
          if (!cancelled && synced) {
            addToast(remoteSave ? '클라우드 저장과 동기화 완료' : '클라우드 저장 생성 완료');
          }
          return;
        }

        addToast('클라우드 저장 불러오기 완료');
      } catch (error) {
        if (cancelled) {
          return;
        }

        setCloudStatus('error');
        setCloudError(error instanceof Error ? error.message : '클라우드 저장을 불러오지 못했습니다.');
        addToast('클라우드 저장 불러오기 실패');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [addToast, authLoading, persistLocalState, setOfflineRewardState, syncCloudState, user]);

  useEffect(() => {
    if (!user || cloudHydratedUserIdRef.current !== user.id || cloudStatus !== 'saved') {
      return;
    }

    const interval = setInterval(() => {
      void syncCloudState(stateRef.current, { silent: true });
    }, CLOUD_SYNC_INTERVAL);

    return () => clearInterval(interval);
  }, [cloudStatus, syncCloudState, user]);

  const checkFever = useCallback(() => {
    const s = stateRef.current;
    const now = Date.now();

    if (s.fever.active || (s.fever.cooldownEndsAt > 0 && now < s.fever.cooldownEndsAt)) {
      return;
    }

    clickTimestampsRef.current.push(now);
    clickTimestampsRef.current = clickTimestampsRef.current.filter(
      (t) => now - t <= FEVER_CLICK_WINDOW
    );

    const count = clickTimestampsRef.current.length;
    const gauge = Math.min(count, FEVER_CLICK_THRESHOLD);
    dispatch({ type: 'UPDATE_FEVER_GAUGE', gauge });

    if (count >= FEVER_CLICK_THRESHOLD) {
      clickTimestampsRef.current = [];
      dispatch({ type: 'ACTIVATE_FEVER' });
      addToast('피버타임! x5 클릭 x3 생산');
      playFeverSound(stateRef.current.settings.soundEnabled);
    }
  }, [addToast]);

  const clickValue = getClickValue(state);
  const passivePerSec = getPassivePerSec(state);
  const prestigeShardGain = getPrestigeShardGain(state);
  const canDoPrestige = canPrestige(state);
  const feverActive = isFeverActive(state);

  const doClick = useCallback(() => {
    dispatch({ type: 'CLICK' });
    const cv = getClickValue(stateRef.current);
    addToast(`+${formatQuick(cv)} 해시`);
    playClickSound(stateRef.current.settings.soundEnabled);
    checkFever();
  }, [addToast, checkFever]);

  const buyBuilding = useCallback((buildingId: BuildingId) => {
    const s = stateRef.current;
    const cost = getBuildingCost(buildingId, s.buildings[buildingId]);
    if (s.hash >= cost) {
      dispatch({ type: 'BUY_BUILDING', buildingId });
      const name = BUILDINGS_MAP[buildingId].name;
      addToast(`${name} 건설 완료`);
    }
  }, [addToast]);

  const buyUpgrade = useCallback((upgradeId: string) => {
    const s = stateRef.current;
    const def = UPGRADES_MAP[upgradeId];
    if (def && s.hash >= def.cost && !s.purchasedUpgrades.includes(upgradeId as any)) {
      dispatch({ type: 'BUY_UPGRADE', upgradeId: upgradeId as any });
      addToast(`업그레이드: ${def.name}`);
    }
  }, [addToast]);

  const buyBuildingUpgrade = useCallback((buildingId: BuildingId, level: 1 | 2) => {
    const s = stateRef.current;
    const cost = getBuildingUpgradeCost(buildingId, level);
    if (s.hash >= cost) {
      dispatch({ type: 'BUY_BUILDING_UPGRADE', buildingId, level });
      addToast(`${BUILDINGS_MAP[buildingId].name} Mk.${level === 1 ? 'II' : 'III'} 업그레이드 완료`);
    }
  }, [addToast]);

  const doPrestige = useCallback(() => {
    dispatch({ type: 'PRESTIGE' });
    addToast('프레스티지! 제네시스 파편 획득');
  }, [addToast]);

  const applyOfflineReward = useCallback((reward: number) => {
    dispatch({ type: 'APPLY_OFFLINE_REWARD', reward });
    offlineRewardRef.current = null;
  }, []);

  const dismissOfflineReward = useCallback(() => {
    offlineRewardRef.current = null;
  }, []);

  const toggleSetting = useCallback((key: 'reduceMotion' | 'soundEnabled') => {
    dispatch({ type: 'TOGGLE_SETTING', key });
  }, []);

  const resetSave = useCallback(() => {
    dispatch({ type: 'RESET_SAVE' });
    clickTimestampsRef.current = [];
    offlineRewardRef.current = null;
    persistedSnapshotRef.current = null;
    setCloudError(null);
    setCloudStatus(user ? 'syncing' : 'local');
    addToast('저장 데이터 초기화 완료');

    if (user) {
      void deleteCloudSave()
        .then(() => {
          setCloudStatus('saved');
          addToast('클라우드 저장 초기화 완료');
        })
        .catch((error) => {
          setCloudStatus('error');
          setCloudError(error instanceof Error ? error.message : '클라우드 저장 삭제에 실패했습니다.');
          addToast('클라우드 저장 초기화 실패');
        });
    }
  }, [addToast, user]);

  const forceSave = useCallback(() => {
    persistLocalState(stateRef.current);

    if (!user) {
      addToast('로컬 저장 완료');
      return;
    }

    void syncCloudState(stateRef.current).then((synced) => {
      if (synced) {
        addToast('클라우드 저장 완료');
      }
    });
  }, [addToast, persistLocalState, syncCloudState, user]);

  return {
    state,
    dispatch,
    clickValue,
    passivePerSec,
    prestigeShardGain,
    canDoPrestige,
    feverActive,
    doClick,
    buyBuilding,
    buyUpgrade,
    buyBuildingUpgrade,
    doPrestige,
    applyOfflineReward,
    dismissOfflineReward,
    toggleSetting,
    resetSave,
    forceSave,
    addToast,
    subscribeToasts,
    getToasts,
    offlineReward: offlineRewardRef.current,
    cloudStatus,
    cloudError,
  };
}

function formatQuick(n: number): string {
  if (n < 1000) return n.toFixed(1);
  if (n < 1_000_000) return (n / 1000).toFixed(1) + 'K';
  return (n / 1_000_000).toFixed(1) + 'M';
}

let audioCtx: AudioContext | null = null;

function playClickSound(enabled: boolean) {
  if (!enabled) return;
  try {
    if (!audioCtx) audioCtx = new AudioContext();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.type = 'square';
    osc.frequency.setValueAtTime(800, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(400, audioCtx.currentTime + 0.05);
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.08);
    osc.start(audioCtx.currentTime);
    osc.stop(audioCtx.currentTime + 0.08);
  } catch {
    // Web Audio 사용 불가
  }
}

function playFeverSound(enabled: boolean) {
  if (!enabled) return;
  try {
    if (!audioCtx) audioCtx = new AudioContext();
    const now = audioCtx.currentTime;

    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      const osc = audioCtx!.createOscillator();
      const gain = audioCtx!.createGain();
      osc.connect(gain);
      gain.connect(audioCtx!.destination);
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now + i * 0.08);
      gain.gain.setValueAtTime(0.1, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.15);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.15);
    });
  } catch {
    // Web Audio 사용 불가
  }
}
