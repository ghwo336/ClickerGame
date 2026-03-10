import type { BuildingId, GameState } from './types';
import { BUILDINGS_MAP, BUILDING_COST_EXPONENT, SHARD_BONUS, PRESTIGE_THRESHOLD, FEVER_CLICK_MULTIPLIER, FEVER_PASSIVE_MULTIPLIER } from './config';

export function getBuildingCost(buildingId: BuildingId, owned: number): number {
  const def = BUILDINGS_MAP[buildingId];
  return Math.floor(def.baseCost * Math.pow(BUILDING_COST_EXPONENT, owned));
}

export function getPrestigeMultiplier(shards: number): number {
  return 1 + shards * SHARD_BONUS;
}

export function isFeverActive(state: GameState): boolean {
  return state.fever.active && Date.now() < state.fever.endsAt;
}

export function getClickValue(state: GameState): number {
  const pm = getPrestigeMultiplier(state.genesisShards);
  const base = (state.baseClick + state.flatClickBonus) * state.clickMultiplier * pm;
  return isFeverActive(state) ? base * FEVER_CLICK_MULTIPLIER : base;
}

export function getBuildingMultiplier(state: GameState, buildingId: BuildingId): number {
  const level = state.buildingUpgrades[buildingId];
  return Math.pow(2, level);
}

export function getPassivePerSec(state: GameState): number {
  const pm = getPrestigeMultiplier(state.genesisShards);
  let total = 0;
  for (const buildingId of Object.keys(state.buildings) as BuildingId[]) {
    const def = BUILDINGS_MAP[buildingId];
    if (!def) continue;
    const owned = state.buildings[buildingId];
    const bm = getBuildingMultiplier(state, buildingId);
    total += owned * def.baseProduction * bm;
  }
  const base = total * state.globalPassiveMultiplier * pm;
  return isFeverActive(state) ? base * FEVER_PASSIVE_MULTIPLIER : base;
}

export function canPrestige(state: GameState): boolean {
  return state.lifetimeHash >= PRESTIGE_THRESHOLD;
}

export function getPrestigeShardGain(state: GameState): number {
  if (state.lifetimeHash < PRESTIGE_THRESHOLD) return 0;
  const totalCap = Math.floor(Math.sqrt(state.lifetimeHash / PRESTIGE_THRESHOLD));
  return Math.max(0, totalCap - state.genesisShards);
}

export function getBuildingUpgradeCost(buildingId: BuildingId, level: 1 | 2): number {
  const def = BUILDINGS_MAP[buildingId];
  const multiplier = level === 1 ? 25 : 120;
  return Math.floor(def.baseCost * multiplier);
}
