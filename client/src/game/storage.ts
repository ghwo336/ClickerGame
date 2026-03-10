import type { BuildingId, GameState, Settings, UpgradeId } from './types';
import { SAVE_KEY } from './config';

const DEFAULT_SETTINGS: Settings = {
  reduceMotion: false,
  soundEnabled: true,
};

export function createDefaultState(): GameState {
  const now = Date.now();
  return {
    hash: 0,
    lifetimeHash: 0,
    totalClicks: 0,
    totalPrestiges: 0,
    genesisShards: 0,
    baseClick: 1,
    flatClickBonus: 0,
    clickMultiplier: 1,
    globalPassiveMultiplier: 1,
    unlockedOfflineReward: false,
    buildings: {
      personalNode: 0,
      gpuRig: 0,
      validatorServer: 0,
      dataCenter: 0,
      rollupCluster: 0,
      mainnetCore: 0,
      quantumFarm: 0,
    },
    buildingUpgrades: {
      personalNode: 0,
      gpuRig: 0,
      validatorServer: 0,
      dataCenter: 0,
      rollupCluster: 0,
      mainnetCore: 0,
      quantumFarm: 0,
    },
    purchasedUpgrades: [],
    bestHashPerSec: 0,
    totalBuildingsPurchased: 0,
    sessionStartedAt: now,
    lastActiveAt: now,
    fever: { active: false, endsAt: 0, cooldownEndsAt: 0, gauge: 0 },
    settings: { ...DEFAULT_SETTINGS },
  };
}

const BUILDING_IDS: BuildingId[] = [
  'personalNode', 'gpuRig', 'validatorServer', 'dataCenter',
  'rollupCluster', 'mainnetCore', 'quantumFarm',
];

const UPGRADE_IDS = new Set<UpgradeId>([
  'mechanicalSwitch',
  'macroInput',
  'optimizedLoop',
  'autoSync',
  'streamProcessor',
  'loadBalancer',
]);

function isValidBuildingRecord(obj: unknown): obj is Record<BuildingId, number> {
  if (typeof obj !== 'object' || obj === null) return false;
  const rec = obj as Record<string, unknown>;
  return BUILDING_IDS.every((id) => typeof rec[id] === 'number');
}

export function sanitizeState(raw: unknown, options: { resetSession?: boolean } = {}): GameState | null {
  if (typeof raw !== 'object' || raw === null) return null;

  const parsed = raw as Record<string, any>;
  const defaults = createDefaultState();

  const safeNum = (v: unknown, fallback: number): number =>
    typeof v === 'number' && isFinite(v) ? v : fallback;
  const safeBool = (v: unknown, fallback: boolean): boolean =>
    typeof v === 'boolean' ? v : fallback;

  const buildings = isValidBuildingRecord(parsed.buildings)
    ? { ...parsed.buildings }
    : { ...defaults.buildings };

  const buildingUpgrades: Record<BuildingId, 0 | 1 | 2> = { ...defaults.buildingUpgrades };
  if (typeof parsed.buildingUpgrades === 'object' && parsed.buildingUpgrades !== null) {
    for (const id of BUILDING_IDS) {
      const val = parsed.buildingUpgrades[id];
      if (val === 0 || val === 1 || val === 2) {
        buildingUpgrades[id] = val;
      }
    }
  }

  const purchasedUpgrades = Array.isArray(parsed.purchasedUpgrades)
    ? parsed.purchasedUpgrades.filter(
        (u: unknown): u is UpgradeId => typeof u === 'string' && UPGRADE_IDS.has(u as UpgradeId)
      )
    : [];

  const settings: Settings = {
    reduceMotion: safeBool(parsed.settings?.reduceMotion, defaults.settings.reduceMotion),
    soundEnabled: safeBool(parsed.settings?.soundEnabled, defaults.settings.soundEnabled),
  };

  return {
    hash: safeNum(parsed.hash, 0),
    lifetimeHash: safeNum(parsed.lifetimeHash, 0),
    totalClicks: safeNum(parsed.totalClicks, 0),
    totalPrestiges: safeNum(parsed.totalPrestiges, 0),
    genesisShards: safeNum(parsed.genesisShards, 0),
    baseClick: safeNum(parsed.baseClick, 1),
    flatClickBonus: safeNum(parsed.flatClickBonus, 0),
    clickMultiplier: safeNum(parsed.clickMultiplier, 1),
    globalPassiveMultiplier: safeNum(parsed.globalPassiveMultiplier, 1),
    unlockedOfflineReward: safeBool(parsed.unlockedOfflineReward, false),
    buildings,
    buildingUpgrades,
    purchasedUpgrades,
    bestHashPerSec: safeNum(parsed.bestHashPerSec, 0),
    totalBuildingsPurchased: safeNum(parsed.totalBuildingsPurchased, 0),
    sessionStartedAt: options.resetSession === false
      ? safeNum(parsed.sessionStartedAt, Date.now())
      : Date.now(),
    lastActiveAt: safeNum(parsed.lastActiveAt, Date.now()),
    fever: { active: false, endsAt: 0, cooldownEndsAt: 0, gauge: 0 },
    settings,
  };
}

export function loadState(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return sanitizeState(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function createPersistedSnapshot(state: GameState): GameState {
  return { ...state, lastActiveAt: Date.now() };
}

export function saveState(state: GameState): GameState | null {
  try {
    const toSave = createPersistedSnapshot(state);
    localStorage.setItem(SAVE_KEY, JSON.stringify(toSave));
    return toSave;
  } catch {
    return null;
  }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // Silently fail
  }
}
