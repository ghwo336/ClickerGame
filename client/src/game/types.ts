export type BuildingId =
  | 'personalNode'
  | 'gpuRig'
  | 'validatorServer'
  | 'dataCenter'
  | 'rollupCluster'
  | 'mainnetCore'
  | 'quantumFarm';

export type UpgradeId =
  | 'mechanicalSwitch'
  | 'macroInput'
  | 'optimizedLoop'
  | 'autoSync'
  | 'streamProcessor'
  | 'loadBalancer';

export type BuildingUpgradeLevel = 0 | 1 | 2;

export interface BuildingDef {
  id: BuildingId;
  name: string;
  description: string;
  baseCost: number;
  baseProduction: number;
}

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  description: string;
  cost: number;
  unlockCondition: (state: GameState) => boolean;
  apply: (state: GameState) => GameState;
}

export interface BuildingUpgradeDef {
  buildingId: BuildingId;
  level: 1 | 2;
  name: string;
  description: string;
  unlockOwned: number;
  costMultiplier: number;
}

export interface Settings {
  reduceMotion: boolean;
  soundEnabled: boolean;
}

export interface FeverState {
  active: boolean;
  endsAt: number;
  cooldownEndsAt: number;
  gauge: number;
}

export interface GameState {
  hash: number;
  lifetimeHash: number;
  totalClicks: number;
  totalPrestiges: number;
  genesisShards: number;
  baseClick: number;
  flatClickBonus: number;
  clickMultiplier: number;
  globalPassiveMultiplier: number;
  unlockedOfflineReward: boolean;

  buildings: Record<BuildingId, number>;
  buildingUpgrades: Record<BuildingId, BuildingUpgradeLevel>;
  purchasedUpgrades: UpgradeId[];

  bestHashPerSec: number;
  totalBuildingsPurchased: number;
  sessionStartedAt: number;
  lastActiveAt: number;

  fever: FeverState;
  settings: Settings;
}

export interface Toast {
  id: number;
  text: string;
  expiresAt: number;
}

export type GameAction =
  | { type: 'CLICK' }
  | { type: 'BUY_BUILDING'; buildingId: BuildingId }
  | { type: 'BUY_UPGRADE'; upgradeId: UpgradeId }
  | { type: 'BUY_BUILDING_UPGRADE'; buildingId: BuildingId; level: 1 | 2 }
  | { type: 'TICK'; deltaTime: number }
  | { type: 'PRESTIGE' }
  | { type: 'APPLY_OFFLINE_REWARD'; reward: number }
  | { type: 'TOGGLE_SETTING'; key: keyof Settings }
  | { type: 'RESET_SAVE' }
  | { type: 'LOAD_STATE'; state: GameState }
  | { type: 'ACTIVATE_FEVER' }
  | { type: 'UPDATE_FEVER_GAUGE'; gauge: number };
