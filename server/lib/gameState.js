const BUILDING_IDS = [
  'personalNode',
  'gpuRig',
  'validatorServer',
  'dataCenter',
  'rollupCluster',
  'mainnetCore',
  'quantumFarm',
];

const UPGRADE_IDS = new Set([
  'mechanicalSwitch',
  'macroInput',
  'optimizedLoop',
  'autoSync',
  'streamProcessor',
  'loadBalancer',
]);

function createDefaultState() {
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
    settings: { reduceMotion: false, soundEnabled: true },
  };
}

function isObject(value) {
  return typeof value === 'object' && value !== null;
}

function safeNumber(value, fallback) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function safeBoolean(value, fallback) {
  return typeof value === 'boolean' ? value : fallback;
}

function sanitizeGameState(input) {
  if (!isObject(input)) {
    return null;
  }

  const defaults = createDefaultState();
  const state = input;

  const buildings = { ...defaults.buildings };
  const buildingUpgrades = { ...defaults.buildingUpgrades };

  if (isObject(state.buildings)) {
    for (const id of BUILDING_IDS) {
      buildings[id] = Math.max(0, Math.floor(safeNumber(state.buildings[id], buildings[id])));
    }
  }

  if (isObject(state.buildingUpgrades)) {
    for (const id of BUILDING_IDS) {
      const level = state.buildingUpgrades[id];
      if (level === 0 || level === 1 || level === 2) {
        buildingUpgrades[id] = level;
      }
    }
  }

  const purchasedUpgrades = Array.isArray(state.purchasedUpgrades)
    ? state.purchasedUpgrades.filter((value) => typeof value === 'string' && UPGRADE_IDS.has(value))
    : [];

  return {
    hash: Math.max(0, safeNumber(state.hash, defaults.hash)),
    lifetimeHash: Math.max(0, safeNumber(state.lifetimeHash, defaults.lifetimeHash)),
    totalClicks: Math.max(0, Math.floor(safeNumber(state.totalClicks, defaults.totalClicks))),
    totalPrestiges: Math.max(0, Math.floor(safeNumber(state.totalPrestiges, defaults.totalPrestiges))),
    genesisShards: Math.max(0, safeNumber(state.genesisShards, defaults.genesisShards)),
    baseClick: Math.max(1, safeNumber(state.baseClick, defaults.baseClick)),
    flatClickBonus: Math.max(0, safeNumber(state.flatClickBonus, defaults.flatClickBonus)),
    clickMultiplier: Math.max(1, safeNumber(state.clickMultiplier, defaults.clickMultiplier)),
    globalPassiveMultiplier: Math.max(
      1,
      safeNumber(state.globalPassiveMultiplier, defaults.globalPassiveMultiplier)
    ),
    unlockedOfflineReward: safeBoolean(
      state.unlockedOfflineReward,
      defaults.unlockedOfflineReward
    ),
    buildings,
    buildingUpgrades,
    purchasedUpgrades,
    bestHashPerSec: Math.max(0, safeNumber(state.bestHashPerSec, defaults.bestHashPerSec)),
    totalBuildingsPurchased: Math.max(
      0,
      Math.floor(safeNumber(state.totalBuildingsPurchased, defaults.totalBuildingsPurchased))
    ),
    sessionStartedAt: safeNumber(state.sessionStartedAt, defaults.sessionStartedAt),
    lastActiveAt: safeNumber(state.lastActiveAt, defaults.lastActiveAt),
    fever: {
      active: false,
      endsAt: 0,
      cooldownEndsAt: 0,
      gauge: 0,
    },
    settings: {
      reduceMotion: safeBoolean(state.settings?.reduceMotion, defaults.settings.reduceMotion),
      soundEnabled: safeBoolean(state.settings?.soundEnabled, defaults.settings.soundEnabled),
    },
  };
}

module.exports = {
  sanitizeGameState,
  createDefaultState,
};
