import type { BuildingDef, BuildingId, BuildingUpgradeDef, UpgradeDef, GameState } from './types';

export const SAVE_KEY = 'hashFactorySaveV1';
export const AUTOSAVE_INTERVAL = 5000;
export const MAX_OFFLINE_SECONDS = 14400;
export const OFFLINE_REWARD_RATE = 0.6;
export const PRESTIGE_THRESHOLD = 100000;
export const SHARD_BONUS = 0.05;
export const BUILDING_COST_EXPONENT = 1.15;

// 피버타임 상수
export const FEVER_CLICK_THRESHOLD = 20;
export const FEVER_CLICK_WINDOW = 5000;
export const FEVER_DURATION = 10000;
export const FEVER_COOLDOWN = 30000;
export const FEVER_CLICK_MULTIPLIER = 5;
export const FEVER_PASSIVE_MULTIPLIER = 3;

export const BUILDINGS: BuildingDef[] = [
  { id: 'personalNode', name: '개인 노드', description: '집에서 해시를 채굴하는 소형 장치.', baseCost: 10, baseProduction: 0.2 },
  { id: 'gpuRig', name: 'GPU 장비', description: '병렬 GPU 코어로 해시를 연산합니다.', baseCost: 100, baseProduction: 1 },
  { id: 'validatorServer', name: '검증 서버', description: '블록을 검증하는 전용 서버.', baseCost: 1100, baseProduction: 8 },
  { id: 'dataCenter', name: '데이터 센터', description: '해시 생산 하드웨어로 가득한 창고.', baseCost: 12000, baseProduction: 47 },
  { id: 'rollupCluster', name: '롤업 클러스터', description: '레이어-2 롤업 일괄 처리기.', baseCost: 130000, baseProduction: 260 },
  { id: 'mainnetCore', name: '메인넷 코어', description: '메인넷의 핵심 인프라.', baseCost: 1500000, baseProduction: 1400 },
  { id: 'quantumFarm', name: '양자 농장', description: '양자 얽힘 해시 생성기.', baseCost: 18000000, baseProduction: 7800 },
];

export const BUILDINGS_MAP: Record<BuildingId, BuildingDef> = Object.fromEntries(
  BUILDINGS.map((b) => [b.id, b])
) as Record<BuildingId, BuildingDef>;

export const UPGRADES: UpgradeDef[] = [
  {
    id: 'mechanicalSwitch',
    name: '기계식 스위치',
    description: '향상된 스위치로 클릭 파워 2배. (x2 클릭)',
    cost: 50,
    unlockCondition: (s: GameState) => s.totalClicks >= 25,
    apply: (s: GameState) => ({ ...s, clickMultiplier: s.clickMultiplier * 2 }),
  },
  {
    id: 'macroInput',
    name: '매크로 입력',
    description: '자동 매크로가 기본 클릭에 +3 추가.',
    cost: 250,
    unlockCondition: (s: GameState) => s.totalClicks >= 200,
    apply: (s: GameState) => ({ ...s, flatClickBonus: s.flatClickBonus + 3 }),
  },
  {
    id: 'optimizedLoop',
    name: '최적화 루프',
    description: '최적화된 해시 루프로 클릭 파워 2배. (x2 클릭)',
    cost: 1000,
    unlockCondition: (s: GameState) => s.lifetimeHash >= 1000,
    apply: (s: GameState) => ({ ...s, clickMultiplier: s.clickMultiplier * 2 }),
  },
  {
    id: 'autoSync',
    name: '자동 동기화',
    description: '오프라인 해시 누적을 활성화합니다.',
    cost: 5000,
    unlockCondition: (s: GameState) => s.lifetimeHash >= 5000,
    apply: (s: GameState) => ({ ...s, unlockedOfflineReward: true }),
  },
  {
    id: 'streamProcessor',
    name: '스트림 프로세서',
    description: '모든 자동 생산량 x1.25.',
    cost: 20000,
    unlockCondition: (s: GameState) => s.buildings.gpuRig >= 1,
    apply: (s: GameState) => ({ ...s, globalPassiveMultiplier: s.globalPassiveMultiplier * 1.25 }),
  },
  {
    id: 'loadBalancer',
    name: '로드 밸런서',
    description: '모든 자동 생산량 x1.25.',
    cost: 100000,
    unlockCondition: (s: GameState) => s.buildings.validatorServer >= 1,
    apply: (s: GameState) => ({ ...s, globalPassiveMultiplier: s.globalPassiveMultiplier * 1.25 }),
  },
];

export const UPGRADES_MAP: Record<string, UpgradeDef> = Object.fromEntries(
  UPGRADES.map((u) => [u.id, u])
) as Record<string, UpgradeDef>;

export const BUILDING_UPGRADES: BuildingUpgradeDef[] = BUILDINGS.flatMap((b) => [
  {
    buildingId: b.id,
    level: 1 as const,
    name: `${b.name} Mk.II`,
    description: `${b.name} 생산량 2배.`,
    unlockOwned: 10,
    costMultiplier: 25,
  },
  {
    buildingId: b.id,
    level: 2 as const,
    name: `${b.name} Mk.III`,
    description: `${b.name} 생산량 추가 2배.`,
    unlockOwned: 25,
    costMultiplier: 120,
  },
]);
