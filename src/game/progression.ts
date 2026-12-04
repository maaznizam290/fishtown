import {
  ActiveOceanEvent,
  CampaignChapterDef,
  CarTier,
  CommunityBuildingDef,
  FishPondDef,
  FishSpecies,
  FishingStyle,
  GameSettings,
  LevelArchetype,
  LevelConfig,
  LevelTask,
  OceanEventType,
  SaveState,
  ShipTier,
  StoreDef,
  WeatherMode,
  WorkerDef,
} from './types';

export const SAVE_STORAGE_KEY = 'fishtown_save_v5';
export const SETTINGS_STORAGE_KEY = 'fishtown_settings_v1';

export const CHAPTER_DEFS: CampaignChapterDef[] = [
  { id: 1, title: 'A Harbor to Call Home', subtitle: 'Master your coastal skiff, first catches & pier trade', startLevel: 1, endLevel: 10, accentColor: '#0ea5e9', artVariant: 'harbor' },
  { id: 2, title: 'The Fish Market Boom', subtitle: 'Build boardwalk stalls, fish ponds & grow your crew', startLevel: 11, endLevel: 20, accentColor: '#f59e0b', artVariant: 'tidehaven' },
  { id: 3, title: 'Expand the Harbor', subtitle: 'Navigate deeper currents, fuel runs & sushi counters', startLevel: 21, endLevel: 30, accentColor: '#10b981', artVariant: 'harbor' },
  { id: 4, title: 'Secrets of the Coast', subtitle: 'Unlock luxury vessels, swordfish runs & ocean events', startLevel: 31, endLevel: 40, accentColor: '#6366f1', artVariant: 'storm' },
  { id: 5, title: 'Stormy Seas', subtitle: 'Brave towering sea stacks, rogue waves & whirlpools', startLevel: 41, endLevel: 50, accentColor: '#0284c7', artVariant: 'storm' },
  { id: 6, title: 'The Business of Fishing', subtitle: 'Operate seafood canneries & drive-thru takeaway fleets', startLevel: 51, endLevel: 60, accentColor: '#ec4899', artVariant: 'tidehaven' },
  { id: 7, title: 'The Island Network', subtitle: 'Chart paired reef gates & command multi-boat crews', startLevel: 61, endLevel: 70, accentColor: '#14b8a6', artVariant: 'harbor' },
  { id: 8, title: 'The Advanced Fisher', subtitle: 'Outmaneuver stalking sharks & slalom sea hazards', startLevel: 71, endLevel: 80, accentColor: '#f97316', artVariant: 'storm' },
  { id: 9, title: 'Restore the Living Coast', subtitle: 'Build harbor lighthouses, nurseries & clean ocean slicks', startLevel: 81, endLevel: 90, accentColor: '#22c55e', artVariant: 'tidehaven' },
  { id: 10, title: 'The Great Tidehaven', subtitle: 'Sail the Grand Cruise Liner & land the Golden Leviathan', startLevel: 91, endLevel: 100, accentColor: '#eab308', artVariant: 'tidehaven' },
];

export function getChapterForLevel(level: number): CampaignChapterDef {
  const clamped = Math.max(1, Math.min(100, level));
  const idx = Math.min(CHAPTER_DEFS.length - 1, Math.floor((clamped - 1) / 10));
  return CHAPTER_DEFS[idx];
}

export const FISH_SPECIES: FishSpecies[] = [
  { id: 'sardine', name: 'Silver Sardine', rarity: 'Common', baseValue: 18, weightKg: 0.4, speed: 1.0, pullStrength: 0.7, minLevel: 1, color: '#93c5fd', accentColor: '#1e40af', multiStage: false },
  { id: 'mackerel', name: 'Coastal Mackerel', rarity: 'Common', baseValue: 28, weightKg: 1.2, speed: 1.2, pullStrength: 0.9, minLevel: 2, color: '#5eead4', accentColor: '#0f766e', multiStage: false },
  { id: 'snapper', name: 'Coral Snapper', rarity: 'Uncommon', baseValue: 48, weightKg: 2.5, speed: 1.35, pullStrength: 1.1, minLevel: 5, color: '#fca5a5', accentColor: '#dc2626', multiStage: false },
  { id: 'salmon', name: 'King Salmon', rarity: 'Uncommon', baseValue: 85, weightKg: 5.5, speed: 1.55, pullStrength: 1.35, minLevel: 16, color: '#fdba74', accentColor: '#ea580c', multiStage: false },
  { id: 'tuna', name: 'Yellowfin Tuna', rarity: 'Rare', baseValue: 150, weightKg: 18, speed: 1.85, pullStrength: 1.65, minLevel: 22, color: '#fcd34d', accentColor: '#1d4ed8', multiStage: true },
  { id: 'swordfish', name: 'Atlantic Swordfish', rarity: 'Rare', baseValue: 290, weightKg: 42, speed: 2.15, pullStrength: 1.95, minLevel: 36, color: '#60a5fa', accentColor: '#1e3a8a', multiStage: true },
  { id: 'marlin', name: 'Blue Marlin', rarity: 'Epic', baseValue: 520, weightKg: 85, speed: 2.4, pullStrength: 2.25, minLevel: 46, color: '#38bdf8', accentColor: '#312e81', multiStage: true },
  { id: 'bluefin', name: 'Emperor Bluefin', rarity: 'Epic', baseValue: 950, weightKg: 160, speed: 2.65, pullStrength: 2.55, minLevel: 61, color: '#818cf8', accentColor: '#1e1b4b', multiStage: true },
  { id: 'leviathan', name: 'Golden Leviathan', rarity: 'Legendary', baseValue: 2200, weightKg: 320, speed: 2.9, pullStrength: 2.9, minLevel: 86, color: '#fbbf24', accentColor: '#b45309', multiStage: true },
];

export const CAR_TIERS: CarTier[] = [
  { tier: 0, name: 'Coastal Hatchback', cost: 0, speed: 15, color: '#f97316', description: 'Reliable compact car for your home-to-pier commute.' },
  { tier: 1, name: 'Beach Pickup Truck', cost: 140, speed: 20, color: '#0ea5e9', description: 'Sturdy surf pickup with coastal rack and faster acceleration.' },
  { tier: 2, name: 'Harbor Sport Coupe', cost: 680, speed: 26, color: '#ef4444', description: 'Low-poly turbo coupe that cuts commute time in half.' },
  { tier: 3, name: 'Tycoon Coastal SUV', cost: 2900, speed: 33, color: '#eab308', description: 'Flagship executive cruiser with metallic trim and peak speed.' },
];

export const SHIP_TIERS: ShipTier[] = [
  { tier: 0, name: 'Wooden Fishing Skiff', cost: 0, minLevel: 1, speed: 12, basketBonus: 0, fuelMax: 100, hullColor: '#b45309', accentColor: '#fde68a', description: 'Classic wooden harbor boat for calm coastal waters.' },
  { tier: 1, name: 'Coastal Trawler', cost: 260, minLevel: 6, speed: 15, basketBonus: 3, fuelMax: 145, hullColor: '#0284c7', accentColor: '#f8fafc', description: 'Steel-hulled trawler with cabin shelter, +3 basket slots & larger fuel tank.' },
  { tier: 2, name: 'Sport Yacht Fisher', cost: 1350, minLevel: 18, speed: 19, basketBonus: 6, fuelMax: 195, hullColor: '#f8fafc', accentColor: '#0f172a', description: 'Twin-engine sport yacht built for deep ocean currents.' },
  { tier: 3, name: 'Mini Luxury Fishing Ship', cost: 5200, minLevel: 36, speed: 23, basketBonus: 10, fuelMax: 260, hullColor: '#ffffff', accentColor: '#f59e0b', description: 'Multi-deck luxury vessel with lounge deck, sonar, and +10 basket slots.' },
  { tier: 4, name: 'Grand Cruise Fishing Liner', cost: 22000, minLevel: 86, speed: 28, basketBonus: 16, fuelMax: 380, hullColor: '#f8fafc', accentColor: '#d97706', description: 'Ocean-conquering 3-tier cruise fishing liner with massive capacity.' },
];

export const STORE_DEFS: StoreDef[] = [
  { id: 'fish_stall', name: 'Boardwalk Fish Stall', baseCost: 110, minLevel: 2, incomeMultiplierBonus: 0.25, passivePerSec: 4, plotPosition: { x: -20, z: -15 }, color: '#ef4444', description: 'Sell fish directly here (+15% counter bonus), +25% market price & steady sales.' },
  { id: 'seafood_grill', name: 'Harbor Seafood Grill', baseCost: 480, minLevel: 10, incomeMultiplierBonus: 0.4, passivePerSec: 16, plotPosition: { x: -9, z: -15 }, color: '#f97316', description: 'Sizzling dockside grill where you can sell catches & boost prices +40% per tier.' },
  { id: 'sushi_bar', name: 'Coastal Sushi Bar', baseCost: 1850, minLevel: 22, incomeMultiplierBonus: 0.65, passivePerSec: 42, plotPosition: { x: 11, z: -15 }, color: '#10b981', description: 'Premium sashimi counter turning Tuna & Marlin catches into huge profits.' },
  { id: 'cannery_store', name: 'FishTown Cannery Store', baseCost: 6200, minLevel: 38, incomeMultiplierBonus: 1.0, passivePerSec: 115, plotPosition: { x: 23, z: -15 }, color: '#3b82f6', description: 'Seaside cannery doubling market throughput, store sales & empire income.' },
];

export const POND_DEFS: FishPondDef[] = [
  {
    id: 'coastal_hatchery',
    name: 'Coastal Hatchery Fish Pond',
    baseCost: 90,
    minLevel: 4,
    passivePerSec: 3,
    rareLuckBonus: 0.14,
    plotPosition: { x: -34, z: -15 },
    color: '#06b6d4',
    description: 'Shoreline stone fish pond breeding Silver Sardines & Snapper (+3$/s & +14% rare bite chance).',
  },
  {
    id: 'tuna_nursery',
    name: 'Tuna Nursery Lagoon Pond',
    baseCost: 580,
    minLevel: 14,
    passivePerSec: 12,
    rareLuckBonus: 0.24,
    plotPosition: { x: 34, z: -15 },
    color: '#0284c7',
    description: 'Deep-bay breeding basin raising prized Tuna (+12$/s & +24% rare fish luck).',
  },
  {
    id: 'pearl_lagoon_pond',
    name: 'Pearl Oyster & Crab Pond',
    baseCost: 2100,
    minLevel: 28,
    passivePerSec: 34,
    rareLuckBonus: 0.36,
    plotPosition: { x: -34, z: -2 },
    color: '#14b8a6',
    description: 'Tidal reef sanctuary pond cultivating king crabs & pearls (+34$/s & +36% rare luck).',
  },
];

export const COMMUNITY_DEFS: CommunityBuildingDef[] = [
  {
    id: 'crew_cottages',
    name: "Fishermen's Crew Cottages",
    baseCost: 70,
    minLevel: 3,
    communityMembersGain: 4,
    passivePerSec: 2,
    plotPosition: { x: -15, z: -34 },
    color: '#f97316',
    description: 'Cozy coastal cottages deploying active Pier/Boat Fishers & a Market Counter Clerk (+4 fishers).',
  },
  {
    id: 'guild_hall',
    name: "Fisherman's Guild Hall",
    baseCost: 320,
    minLevel: 8,
    communityMembersGain: 6,
    passivePerSec: 7,
    plotPosition: { x: 14, z: -34 },
    color: '#eab308',
    description: 'Community hall coordinating team hauls and adding +6 fisherfolk.',
  },
  {
    id: 'boatyard_dock',
    name: 'Community Boatyard Workshop',
    baseCost: 1100,
    minLevel: 18,
    communityMembersGain: 8,
    passivePerSec: 18,
    plotPosition: { x: 32, z: -34 },
    color: '#3b82f6',
    description: 'Shared shipwright workshop supporting +8 marine engineers and crew.',
  },
  {
    id: 'radio_lighthouse',
    name: 'Harbor Signal Lighthouse',
    baseCost: 2600,
    minLevel: 26,
    communityMembersGain: 10,
    passivePerSec: 42,
    plotPosition: { x: 40, z: -13 },
    color: '#f43f5e',
    description: 'Coastal beacon boosting Ocean Dynamic Event payouts by +25% and adding +10 spotters.',
  },
];

export const WORKER_DEFS: WorkerDef[] = [
  { id: 'deckhand_leo', name: 'Deckhand Leo', role: 'Pier Skiff Fisher', cost: 110, minLevel: 5, incomePerSec: 6, boatColor: '#f59e0b' },
  { id: 'captain_maya', name: 'Captain Maya', role: 'Trawler Skipper', cost: 920, minLevel: 18, incomePerSec: 18, boatColor: '#06b6d4' },
  { id: 'crew_harbor', name: 'Harbor Trawl Crew', role: 'Automated Net Fleet', cost: 3800, minLevel: 38, incomePerSec: 55, boatColor: '#10b981' },
  { id: 'fleet_admiral', name: 'Admiral Vance', role: 'Deep-Sea Fleet Captain', cost: 13500, minLevel: 62, incomePerSec: 155, boatColor: '#6366f1' },
];

const ARCHETYPE_SEQUENCE: LevelArchetype[] = [
  'CLASSIC_ROD',
  'SALVAGE_SWEEP',
  'COMMUNITY_BUILD',
  'FISH_POND_HATCHERY',
  'TEAM_REGATTA_COOP',
  'CAST_NET_FRENZY',
  'DYNAMIC_EVENT_RESPONDER',
  'VIP_CHEF_DELIVERY',
  'CRAB_TRAP_HAUL',
  'DEEP_JIG_EXPEDITION',
  'SEA_RESCUE',
  'NIGHT_LANTERN_FRENZY',
  'BUOY_PATROL_RUN',
  'MARKET_RUSH_TYCOON',
];

const ARCHETYPE_META: Record<
  LevelArchetype,
  { title: string; twist: string; fishingStyle: FishingStyle; defaultWeather: WeatherMode }
> = {
  CLASSIC_ROD: {
    title: 'Precision Rod & Bobber',
    twist: 'Cast your baited hook, read the bobber, and reel catches cleanly without snapping.',
    fishingStyle: 'BOBBER_REEL',
    defaultWeather: 'Calm Sunny',
  },
  SALVAGE_SWEEP: {
    title: 'Floating Salvage Sweep',
    twist: 'Steer your boat across the bay to scoop bobbing salvage crates for instant bonus cash.',
    fishingStyle: 'BOBBER_REEL',
    defaultWeather: 'Breezy Currents',
  },
  COMMUNITY_BUILD: {
    title: 'Build Fisherman Community',
    twist: 'Construct or expand Crew Cottages, Guild Hall, or Boatyard in the Shop & sail to supply town!',
    fishingStyle: 'BOBBER_REEL',
    defaultWeather: 'Calm Sunny',
  },
  FISH_POND_HATCHERY: {
    title: 'Coastal Fish Pond Hatchery',
    twist: 'Build or upgrade a shoreline Fish Pond to breed rare stock, then haul a fresh ocean catch!',
    fishingStyle: 'CAST_NET',
    defaultWeather: 'Golden Sunset',
  },
  TEAM_REGATTA_COOP: {
    title: 'Team Crew Expedition',
    twist: 'Recruit or expand your Fisherman Team in the Shop and sail out alongside your NPC boats!',
    fishingStyle: 'BOBBER_REEL',
    defaultWeather: 'Breezy Currents',
  },
  CAST_NET_FRENZY: {
    title: 'Cast-Net Swarm Challenge',
    twist: 'Chase the Golden Frenzy Ring and time Cast-Net throws to scoop fish schools together!',
    fishingStyle: 'CAST_NET',
    defaultWeather: 'Golden Sunset',
  },
  DYNAMIC_EVENT_RESPONDER: {
    title: 'Ocean Dynamic Event Alert',
    twist: 'Respond to timed Rare Tuna Schools, Oil Spill Cleanups, or Sunken Treasure Hunts at sea!',
    fishingStyle: 'DEEP_JIG',
    defaultWeather: 'Breezy Currents',
  },
  VIP_CHEF_DELIVERY: {
    title: 'VIP Harbor Chef Commute',
    twist: 'Pick up the Harbor Chef by Home in your car, drop them at Pier Parking, then land fresh fish.',
    fishingStyle: 'BOBBER_REEL',
    defaultWeather: 'Calm Sunny',
  },
  CRAB_TRAP_HAUL: {
    title: 'Reef Crab Trap Hauling',
    twist: 'Navigate near the rocky reefs to haul red-and-white Crab Trap Buoys straight into your basket.',
    fishingStyle: 'CAST_NET',
    defaultWeather: 'Breezy Currents',
  },
  DEEP_JIG_EXPEDITION: {
    title: 'Deep-Sea Depth Jigging',
    twist: 'Use Depth Jigging underwater—hold & sink your lure inside the moving target depth band!',
    fishingStyle: 'DEEP_JIG',
    defaultWeather: 'Breezy Currents',
  },
  SEA_RESCUE: {
    title: 'Foggy Sea Rescue Mission',
    twist: 'Follow flashing distress flares in harbor fog to rescue stranded dinghies and escort them home.',
    fishingStyle: 'BOBBER_REEL',
    defaultWeather: 'Dense Fog',
  },
  NIGHT_LANTERN_FRENZY: {
    title: 'Bioluminescent Night Run',
    twist: 'Sail by ship deck-lantern under night skies into the glowing Golden Frenzy school!',
    fishingStyle: 'DEEP_JIG',
    defaultWeather: 'Bioluminescent Night',
  },
  BUOY_PATROL_RUN: {
    title: 'Offshore Signal Buoy Patrol',
    twist: 'Chart a safe shipping lane by sailing through every amber Signal Buoy out in the bay.',
    fishingStyle: 'CAST_NET',
    defaultWeather: 'Stormy Seas',
  },
  MARKET_RUSH_TYCOON: {
    title: 'Chef Market Rush & Expansion',
    twist: 'Fulfill high-multiplier Market Rush orders and reinvest profits into fleet & coastal stores.',
    fishingStyle: 'DEEP_JIG',
    defaultWeather: 'Golden Sunset',
  },
};

export function getArchetypeForLevel(level: number): LevelArchetype {
  const lvl = Math.max(1, level);
  if (lvl <= ARCHETYPE_SEQUENCE.length) return ARCHETYPE_SEQUENCE[lvl - 1];
  const block = Math.floor((lvl - 1) / ARCHETYPE_SEQUENCE.length);
  const offset = (lvl - 1 + block * 3) % ARCHETYPE_SEQUENCE.length;
  const candidate = ARCHETYPE_SEQUENCE[offset];
  const prev = getArchetypeForLevel(lvl - 1);
  if (candidate === prev) {
    return ARCHETYPE_SEQUENCE[(offset + 1) % ARCHETYPE_SEQUENCE.length];
  }
  return candidate;
}

export function getRodUpgradeCost(rodLevel: number): number {
  return Math.round(65 * Math.pow(1.52, rodLevel - 1));
}

export function getBaitUpgradeCost(baitLevel: number): number {
  return Math.round(55 * Math.pow(1.48, baitLevel - 1));
}

export function getBasketUpgradeCost(basketLevel: number): number {
  return Math.round(80 * Math.pow(1.58, basketLevel - 1));
}

export function getBasketCapacity(state: SaveState): number {
  const ship = SHIP_TIERS[state.shipTier] ?? SHIP_TIERS[0];
  return 4 + (state.basketLevel - 1) * 2 + ship.basketBonus;
}

export function getFuelMax(state: SaveState): number {
  return (SHIP_TIERS[state.shipTier] ?? SHIP_TIERS[0]).fuelMax;
}

export function getStoreUpgradeCost(def: StoreDef, currentLevel: number): number {
  return Math.round(def.baseCost * Math.pow(1.85, currentLevel));
}

export function getPondUpgradeCost(def: FishPondDef, currentLevel: number): number {
  return Math.round(def.baseCost * Math.pow(1.75, currentLevel));
}

export function getCommunityUpgradeCost(def: CommunityBuildingDef, currentLevel: number): number {
  return Math.round(def.baseCost * Math.pow(1.72, currentLevel));
}

export function getCommunityPopulation(state: SaveState): number {
  let pop = 1; // Player
  for (const c of COMMUNITY_DEFS) {
    pop += (state.builtCommunity[c.id] || 0) * c.communityMembersGain;
  }
  for (const w of WORKER_DEFS) {
    pop += state.hiredWorkers[w.id] || 0;
  }
  return pop;
}

export function getCrewActivityCounts(state: SaveState): {
  catchers: number;
  counters: number;
  boats: number;
  pierFishers: number;
} {
  let commLevels = 0;
  for (const c of COMMUNITY_DEFS) {
    commLevels += state.builtCommunity[c.id] || 0;
  }
  let workerCount = 0;
  for (const w of WORKER_DEFS) {
    workerCount += state.hiredWorkers[w.id] || 0;
  }
  let builtStoreCount = 0;
  for (const s of STORE_DEFS) {
    if ((state.builtStores[s.id] || 0) > 0) builtStoreCount++;
  }

  const hasCrew = commLevels > 0 || workerCount > 0;
  const pierFishers = hasCrew ? (commLevels + workerCount >= 3 ? 2 : 1) : 0;
  const boats = Math.min(4, commLevels) + Math.min(4, workerCount);
  const counters = (hasCrew || builtStoreCount > 0 ? 1 : 0) + builtStoreCount;

  return {
    catchers: pierFishers + boats,
    counters,
    boats,
    pierFishers,
  };
}

export function getPondRareLuckBonus(state: SaveState): number {
  let bonus = 0;
  for (const p of POND_DEFS) {
    bonus += (state.builtPonds[p.id] || 0) * p.rareLuckBonus;
  }
  return bonus;
}

export function getMarketMultiplier(state: SaveState, levelConfig: LevelConfig): number {
  let storeMult = 1;
  for (const def of STORE_DEFS) {
    const lvl = state.builtStores[def.id] || 0;
    storeMult += lvl * def.incomeMultiplierBonus;
  }
  const baitBonus = 1 + (state.baitLevel - 1) * 0.12;
  return Number((storeMult * baitBonus * levelConfig.marketMultiplier).toFixed(2));
}

export function getPassiveIncomePerSec(state: SaveState): number {
  let total = 0;
  for (const w of WORKER_DEFS) {
    total += (state.hiredWorkers[w.id] || 0) * w.incomePerSec;
  }
  for (const s of STORE_DEFS) {
    const lvl = state.builtStores[s.id] || 0;
    if (lvl > 0) total += s.passivePerSec * lvl;
  }
  for (const p of POND_DEFS) {
    const lvl = state.builtPonds[p.id] || 0;
    if (lvl > 0) total += p.passivePerSec * lvl;
  }
  for (const c of COMMUNITY_DEFS) {
    const lvl = state.builtCommunity[c.id] || 0;
    if (lvl > 0) total += c.passivePerSec * lvl;
  }
  return total;
}

export function getEraForLevel(level: number): { era: string; eraShort: string } {
  if (level <= 15) return { era: 'Solo Fisherman', eraShort: 'Solo Era' };
  if (level <= 35) return { era: 'Crew & Deeper Waters', eraShort: 'Crew Era' };
  if (level <= 60) return { era: 'Mini Luxury Ship & Stores', eraShort: 'Luxury Era' };
  if (level <= 85) return { era: 'Fleet & Market Demand', eraShort: 'Fleet Era' };
  if (level <= 100) return { era: 'Grand Cruise Fishing Tycoon', eraShort: 'Grand Cruise' };
  return { era: 'Endless Ocean Legend', eraShort: 'Endless Mode' };
}

export function getUnlockSummaryForNextLevel(completedLevel: number): string {
  const next = completedLevel + 1;
  if (next === 2) return 'Unlocked: Coastal Mackerel, Boardwalk Fish Stall Store & Ocean Salvage Crates!';
  if (next === 3) return 'Unlocked: Fisherman Community Building (Crew Cottages)!';
  if (next === 4) return 'Unlocked: Coastal Fish Hatchery Pond along the shoreline!';
  if (next === 5) return 'Unlocked: Recruit Deckhand Leo to build your Fishing Team + Coral Snapper!';
  if (next === 6) return 'Unlocked: Coastal Trawler + Cast-Net Swarm Challenge!';
  if (next === 7) return 'Unlocked: Timed Ocean Dynamic Events (Rare Tuna School, Oil Spill, Treasure Hunt)!';
  if (next === 8) return 'Unlocked: Harbor Chef VIP Commute + Fisherman Guild Hall!';
  if (next === 10) return 'Unlocked: Harbor Seafood Grill Store & Swirling Ocean Whirlpools!';
  if (next === 14) return 'Unlocked: Tuna Nursery Lagoon Pond!';
  if (next === 16) return 'Era II Unlocked: Fuel Limits, King Salmon & Ocean Currents!';
  if (next === 22) return 'Unlocked: Coastal Sushi Bar Store, Yellowfin Tuna & Multi-Stage Reel Battles!';
  if (next === 36) return 'Era III Unlocked: Mini Luxury Fishing Ship, Storm Waves & Atlantic Swordfish!';
  if (next === 38) return 'Unlocked: FishTown Cannery Store construction!';
  if (next === 61) return 'Era IV Unlocked: Paired Reef Chokepoints, Live Market Demand & Sea Hazards!';
  if (next === 86) return 'Era V Unlocked: Grand Cruise Fishing Liner & Golden Leviathan!';
  if (completedLevel === 100) return 'You conquered all 100 levels of FishTown! Endless Mode is active!';
  const nextArch = getArchetypeForLevel(next);
  return `Next Activity: ${ARCHETYPE_META[nextArch].title} — ${ARCHETYPE_META[nextArch].twist}`;
}

export function getLevelConfig(level: number): LevelConfig {
  const lvl = Math.max(1, level);
  const { era, eraShort } = getEraForLevel(lvl);
  const archetype = getArchetypeForLevel(lvl);
  const meta = ARCHETYPE_META[archetype];

  const unlockedFish = FISH_SPECIES.filter((f) => f.minLevel <= lvl);
  const newestFish = unlockedFish[unlockedFish.length - 1];
  const rotatedFish = unlockedFish[(lvl * 3) % unlockedFish.length];

  const baseCashGoal = Math.round(40 * Math.pow(1.088, lvl - 1) + (lvl - 1) * 20);
  const catchGoal = Math.min(16, 2 + Math.floor((lvl - 1) / 7));

  let weather: WeatherMode = meta.defaultWeather;
  if (lvl >= 86 && archetype === 'CLASSIC_ROD') weather = 'Tempest Gale';
  else if (lvl >= 61 && weather === 'Calm Sunny') weather = 'Stormy Seas';

  let salvageCount = archetype === 'SALVAGE_SWEEP' ? Math.min(6, 3 + Math.floor(lvl / 20)) : 0;
  const crabTrapCount = archetype === 'CRAB_TRAP_HAUL' ? Math.min(6, 3 + Math.floor(lvl / 20)) : 0;
  const rescueCount = archetype === 'SEA_RESCUE' ? (lvl >= 40 ? 2 : 1) : 0;
  const buoyPatrolCount = archetype === 'BUOY_PATROL_RUN' ? Math.min(6, 3 + Math.floor(lvl / 25)) : 0;
  const hasVipChef = archetype === 'VIP_CHEF_DELIVERY';
  const hasFrenzyZone = archetype === 'CAST_NET_FRENZY' || archetype === 'NIGHT_LANTERN_FRENZY';

  const tasks: LevelTask[] = [];

  if (lvl === 1) {
    tasks.push(
      { id: 't_catch', type: 'CATCH_SPECIES', targetId: 'sardine', label: 'Catch 2 Silver Sardines', targetCount: 2 },
      { id: 't_trip', type: 'COMPLETE_TRIPS', label: 'Deliver & sell catch at Fish Market', targetCount: 1 },
    );
  } else if (lvl === 12) {
    tasks.push(
      { id: 't_store', type: 'BUILD_STORE', targetId: 'fish_stall', label: 'Build Boardwalk Fish Stall on coast', targetCount: 1 },
      { id: 't_catch', type: 'CATCH_ANY', label: 'Night-Jig 3 fish under harbor lanterns', targetCount: 3 },
      { id: 't_cash', type: 'SELL_EARN_CASH', label: `Earn $${baseCashGoal.toLocaleString()}`, targetCount: baseCashGoal },
    );
  } else if (lvl === 16) {
    tasks.push(
      { id: 't_hire', type: 'HIRE_WORKER', label: 'Recruit another Fishing Crew member', targetCount: 1 },
      { id: 't_catch', type: 'CATCH_SPECIES', targetId: 'salmon', label: 'Deep-Jig 2 King Salmon in currents', targetCount: 2 },
      { id: 't_cash', type: 'SELL_EARN_CASH', label: `Earn $${baseCashGoal.toLocaleString()}`, targetCount: baseCashGoal },
    );
  } else if (lvl === 36) {
    tasks.push(
      { id: 't_store', type: 'BUILD_STORE', targetId: 'seafood_grill', label: 'Build Harbor Seafood Grill', targetCount: 1 },
      { id: 't_catch', type: 'CATCH_SPECIES', targetId: 'swordfish', label: 'Land 2 Atlantic Swordfish', targetCount: 2 },
      { id: 't_cash', type: 'SELL_EARN_CASH', label: `Earn $${baseCashGoal.toLocaleString()}`, targetCount: baseCashGoal },
    );
  } else if (lvl === 61) {
    tasks.push(
      { id: 't_store', type: 'BUILD_STORE', targetId: 'cannery_store', label: 'Construct FishTown Cannery Store', targetCount: 1 },
      { id: 't_catch', type: 'CATCH_SPECIES', targetId: 'bluefin', label: 'Catch 2 Emperor Bluefin', targetCount: 2 },
      { id: 't_cash', type: 'SELL_EARN_CASH', label: `Earn $${baseCashGoal.toLocaleString()}`, targetCount: baseCashGoal },
    );
  } else if (lvl === 86) {
    tasks.push(
      { id: 't_catch', type: 'CATCH_SPECIES', targetId: 'leviathan', label: 'Land the legendary Golden Leviathan', targetCount: 1 },
      { id: 't_trip', type: 'COMPLETE_TRIPS', label: 'Complete 2 Grand Cruise deliveries', targetCount: 2 },
      { id: 't_cash', type: 'SELL_EARN_CASH', label: `Earn $${baseCashGoal.toLocaleString()}`, targetCount: baseCashGoal },
    );
  } else {
    switch (archetype) {
      case 'COMMUNITY_BUILD':
        tasks.push(
          { id: 't_comm', type: 'BUILD_COMMUNITY', label: 'Build or upgrade a Fisherman Community building', targetCount: 1 },
          { id: 't_catch', type: 'CATCH_ANY', label: `Catch ${catchGoal} fish for community feast`, targetCount: catchGoal },
          { id: 't_cash', type: 'SELL_EARN_CASH', label: `Earn $${baseCashGoal.toLocaleString()}`, targetCount: baseCashGoal },
        );
        break;
      case 'FISH_POND_HATCHERY':
        tasks.push(
          { id: 't_pond', type: 'BUILD_POND', label: 'Build or upgrade a Coastal Fish Pond', targetCount: 1 },
          { id: 't_trip', type: 'COMPLETE_TRIPS', label: 'Complete 1 Fish Market catch delivery', targetCount: 1 },
          { id: 't_cash', type: 'SELL_EARN_CASH', label: `Earn $${baseCashGoal.toLocaleString()}`, targetCount: baseCashGoal },
        );
        break;
      case 'TEAM_REGATTA_COOP':
        tasks.push(
          { id: 't_hire', type: 'HIRE_WORKER', label: 'Recruit a Fisher to build your Team', targetCount: 1 },
          { id: 't_catch', type: 'CATCH_SPECIES', targetId: newestFish.id, label: `Catch ${Math.max(2, Math.floor(catchGoal * 0.6))} ${newestFish.name}`, targetCount: Math.max(2, Math.floor(catchGoal * 0.6)) },
          { id: 't_cash', type: 'SELL_EARN_CASH', label: `Earn $${baseCashGoal.toLocaleString()}`, targetCount: baseCashGoal },
        );
        break;
      case 'DYNAMIC_EVENT_RESPONDER':
        tasks.push(
          { id: 't_event', type: 'COMPLETE_OCEAN_EVENT', label: 'Complete 1 Timed Ocean Dynamic Event', targetCount: 1 },
          { id: 't_catch', type: 'CATCH_ANY', label: `Haul ${catchGoal} fish at sea`, targetCount: catchGoal },
          { id: 't_cash', type: 'SELL_EARN_CASH', label: `Earn $${baseCashGoal.toLocaleString()}`, targetCount: baseCashGoal },
        );
        break;
      case 'SALVAGE_SWEEP':
        tasks.push(
          { id: 't_salvage', type: 'SALVAGE_CRATES', label: `Scoop ${salvageCount} Floating Salvage Crates`, targetCount: salvageCount },
          { id: 't_catch', type: 'CATCH_SPECIES', targetId: rotatedFish.id, label: `Catch ${Math.max(2, Math.floor(catchGoal * 0.6))} ${rotatedFish.name}`, targetCount: Math.max(2, Math.floor(catchGoal * 0.6)) },
          { id: 't_cash', type: 'SELL_EARN_CASH', label: `Earn $${baseCashGoal.toLocaleString()}`, targetCount: baseCashGoal },
        );
        break;
      case 'CAST_NET_FRENZY':
        tasks.push(
          { id: 't_catch', type: 'CATCH_ANY', label: `Cast-Net ${catchGoal + 1} fish (Golden Ring bonus!)`, targetCount: catchGoal + 1 },
          { id: 't_upg', type: 'UPGRADE_GEAR_OR_VEHICLE', label: 'Upgrade any Gear, Vehicle, Ship, Pond, or Community', targetCount: 1 },
          { id: 't_cash', type: 'SELL_EARN_CASH', label: `Earn $${baseCashGoal.toLocaleString()}`, targetCount: baseCashGoal },
        );
        break;
      case 'VIP_CHEF_DELIVERY':
        tasks.push(
          { id: 't_vip', type: 'DELIVER_VIP', label: 'Drive Harbor Chef from Home to Pier Parking', targetCount: 1 },
          { id: 't_catch', type: 'CATCH_SPECIES', targetId: newestFish.id, label: `Catch ${Math.max(2, Math.floor(catchGoal * 0.5))} ${newestFish.name} for Chef`, targetCount: Math.max(2, Math.floor(catchGoal * 0.5)) },
          { id: 't_trip', type: 'COMPLETE_TRIPS', label: 'Sell catch at Fish Market', targetCount: 1 },
        );
        break;
      case 'CRAB_TRAP_HAUL':
        tasks.push(
          { id: 't_trap', type: 'HAUL_CRAB_TRAPS', label: `Haul ${crabTrapCount} Reef Crab Trap Buoys`, targetCount: crabTrapCount },
          { id: 't_trip', type: 'COMPLETE_TRIPS', label: 'Deliver & sell traps at Fish Market', targetCount: 1 },
          { id: 't_cash', type: 'SELL_EARN_CASH', label: `Earn $${baseCashGoal.toLocaleString()}`, targetCount: baseCashGoal },
        );
        break;
      case 'DEEP_JIG_EXPEDITION':
        tasks.push(
          { id: 't_catch', type: 'CATCH_SPECIES', targetId: newestFish.id, label: `Depth-Jig ${Math.max(2, Math.floor(catchGoal * 0.6))} ${newestFish.name}`, targetCount: Math.max(2, Math.floor(catchGoal * 0.6)) },
          { id: 't_cash', type: 'SELL_EARN_CASH', label: `Earn $${baseCashGoal.toLocaleString()}`, targetCount: baseCashGoal },
        );
        break;
      case 'SEA_RESCUE':
        tasks.push(
          { id: 't_rescue', type: 'RESCUE_BOATS', label: `Rescue ${rescueCount} Stranded Fisher Boat${rescueCount > 1 ? 's' : ''} in fog`, targetCount: rescueCount },
          { id: 't_catch', type: 'CATCH_ANY', label: `Catch ${catchGoal} fish on the voyage`, targetCount: catchGoal },
          { id: 't_trip', type: 'COMPLETE_TRIPS', label: 'Return safely & sell at Fish Market', targetCount: 1 },
        );
        break;
      case 'NIGHT_LANTERN_FRENZY':
        tasks.push(
          { id: 't_catch', type: 'CATCH_ANY', label: `Night-Jig ${catchGoal + 1} glowing fish`, targetCount: catchGoal + 1 },
          { id: 't_cash', type: 'SELL_EARN_CASH', label: `Earn $${baseCashGoal.toLocaleString()}`, targetCount: baseCashGoal },
        );
        break;
      case 'BUOY_PATROL_RUN':
        tasks.push(
          { id: 't_buoy', type: 'PATROL_BUOYS', label: `Inspect ${buoyPatrolCount} Offshore Signal Buoys`, targetCount: buoyPatrolCount },
          { id: 't_catch', type: 'CATCH_SPECIES', targetId: rotatedFish.id, label: `Catch ${Math.max(2, Math.floor(catchGoal * 0.5))} ${rotatedFish.name}`, targetCount: Math.max(2, Math.floor(catchGoal * 0.5)) },
          { id: 't_cash', type: 'SELL_EARN_CASH', label: `Earn $${baseCashGoal.toLocaleString()}`, targetCount: baseCashGoal },
        );
        break;
      case 'MARKET_RUSH_TYCOON':
        tasks.push(
          { id: 't_catch', type: 'CATCH_SPECIES', targetId: rotatedFish.id, label: `Rush Order: Catch ${Math.max(2, Math.floor(catchGoal * 0.6))} ${rotatedFish.name}`, targetCount: Math.max(2, Math.floor(catchGoal * 0.6)) },
          { id: 't_upg', type: 'UPGRADE_GEAR_OR_VEHICLE', label: 'Expand Fleet, Pond, Community, Crew, or Store', targetCount: 1 },
          { id: 't_cash', type: 'SELL_EARN_CASH', label: `Reach $${baseCashGoal.toLocaleString()} market earnings`, targetCount: baseCashGoal },
        );
        break;
      case 'CLASSIC_ROD':
      default:
        tasks.push(
          { id: 't_catch', type: 'CATCH_ANY', label: `Catch ${catchGoal + 1} fish with Rod & Bobber`, targetCount: catchGoal + 1 },
          { id: 't_trip', type: 'COMPLETE_TRIPS', label: `Complete ${lvl < 16 ? 1 : 2} Fish Market trip${lvl < 16 ? '' : 's'}`, targetCount: lvl < 16 ? 1 : 2 },
          { id: 't_cash', type: 'SELL_EARN_CASH', label: `Earn $${baseCashGoal.toLocaleString()}`, targetCount: baseCashGoal },
        );
        break;
    }
  }

  let marketMultiplier = 1;
  if (archetype === 'MARKET_RUSH_TYCOON' || archetype === 'VIP_CHEF_DELIVERY') {
    marketMultiplier = 1.25;
  } else if (lvl >= 61) {
    marketMultiplier = Number(Math.max(0.9, 1 + Math.sin(lvl * 1.7) * 0.25 + 0.14).toFixed(2));
  }

  const bonusOrderSpeciesId =
    archetype === 'VIP_CHEF_DELIVERY'
      ? newestFish.id
      : archetype === 'MARKET_RUSH_TYCOON' || lvl >= 16
        ? rotatedFish.id
        : null;
  const bonusOrderMultiplier = lvl >= 61 ? 1.8 : 1.5;

  const nextArch = getArchetypeForLevel(lvl + 1);

  return {
    level: lvl,
    era,
    eraShort,
    archetype,
    activityTitle: meta.title,
    activityTwist: meta.twist,
    fishingStyle: meta.fishingStyle,
    weather,
    tasks,
    salvageCount,
    crabTrapCount,
    rescueCount,
    buoyPatrolCount,
    hasVipChef,
    hasFrenzyZone,
    fuelEnabled: lvl >= 16,
    waveIntensity: Math.min(1, 0.12 + (lvl - 1) * 0.009),
    rockCount: Math.min(26, 3 + Math.floor(lvl * 0.25)),
    shoalCount: 0,
    sharkCount: lvl === 1 ? 1 : Math.min(7, 1 + Math.floor(lvl / 12)),
    whaleCount: Math.min(5, 1 + Math.floor(lvl / 20)),
    roadBarrierCount: lvl >= 3 ? Math.min(6, 1 + Math.floor((lvl - 2) / 9)) : 0,
    driftingLogCount: lvl >= 5 ? Math.min(10, 1 + Math.floor((lvl - 4) / 7)) : 0,
    whirlpoolCount: lvl >= 10 ? Math.min(8, 1 + Math.floor((lvl - 9) / 11)) : 0,
    rogueWaveCount: lvl >= 22 ? Math.min(7, 1 + Math.floor((lvl - 20) / 12)) : 0,
    icebergCount: lvl >= 40 ? Math.min(8, 1 + Math.floor((lvl - 38) / 9)) : 0,
    currentStrength: lvl >= 6 ? Math.min(4.2, 0.35 + (lvl - 6) * 0.042) : 0,
    hazardCount: lvl >= 15 ? Math.min(16, 1 + Math.floor((lvl - 13) / 6)) : 0,
    fishSpeedMultiplier: Number((0.88 + (lvl - 1) * 0.015).toFixed(2)),
    tensionDifficulty: Number((0.75 + (lvl - 1) * 0.016).toFixed(2)),
    marketMultiplier,
    bonusOrderSpeciesId,
    bonusOrderMultiplier,
    rewardCash: Math.round(45 + baseCashGoal * 0.35),
    rewardXp: Math.round(55 + lvl * 25),
    unlockSummary: getUnlockSummaryForNextLevel(lvl),
    nextActivityPreview: `${ARCHETYPE_META[nextArch].title}: ${ARCHETYPE_META[nextArch].twist}`,
  };
}

export function createOceanEvent(level: number, lighthouseLevel: number, forcedType?: OceanEventType): ActiveOceanEvent {
  const types: OceanEventType[] = ['RARE_TUNA_SCHOOL', 'OIL_SPILL_CLEANUP', 'SUNKEN_TREASURE_HUNT'];
  const type = forcedType ?? types[Math.floor(Math.random() * types.length)];
  const zones = [
    { label: 'West Reef Sector', x: -24, z: 62 },
    { label: 'East Current Channel', x: 24, z: 70 },
    { label: 'Deep Abyss Trench', x: 0, z: 96 },
    { label: 'Outer Reef Cove', x: -26, z: 98 },
    { label: 'Midnight Drop-off', x: 28, z: 102 },
  ];
  const zone = zones[Math.floor(Math.random() * zones.length)];
  const lighthouseMult = 1 + lighthouseLevel * 0.25;
  const durationSec = type === 'OIL_SPILL_CLEANUP' ? 55 : 48;
  const rewardCash = Math.round((95 + level * 14) * lighthouseMult);
  const rewardXp = Math.round(60 + level * 12);

  if (type === 'RARE_TUNA_SCHOOL') {
    return {
      id: `evt-${Date.now()}`,
      type,
      title: 'School of Rare Tuna',
      description: 'Sail to the glowing gold-cyan ring & catch 2 Yellowfin Tuna at 2x value!',
      zoneLabel: zone.label,
      x: zone.x,
      z: zone.z,
      expiresAt: Date.now() + durationSec * 1000,
      durationSec,
      remainingTargets: 2,
      totalTargets: 2,
      rewardCash,
      rewardXp,
    };
  }
  if (type === 'OIL_SPILL_CLEANUP') {
    return {
      id: `evt-${Date.now()}`,
      type,
      title: 'Oil Spill Cleanup',
      description: 'Sail through all 4 dark oil slicks in the zone to skim and clean the bay!',
      zoneLabel: zone.label,
      x: zone.x,
      z: zone.z,
      expiresAt: Date.now() + durationSec * 1000,
      durationSec,
      remainingTargets: 4,
      totalTargets: 4,
      rewardCash,
      rewardXp,
    };
  }
  return {
    id: `evt-${Date.now()}`,
    type,
    title: 'Sunken Treasure Hunt',
    description: 'Follow the golden bubbles and hoist 2 sunken treasure chests before time runs out!',
    zoneLabel: zone.label,
    x: zone.x,
    z: zone.z,
    expiresAt: Date.now() + durationSec * 1000,
    durationSec,
    remainingTargets: 2,
    totalTargets: 2,
    rewardCash: Math.round(rewardCash * 1.2),
    rewardXp,
  };
}

export function createInitialSaveState(): SaveState {
  return {
    version: 5,
    playerName: 'Guest Fisher',
    level: 1,
    highestLevelReached: 1,
    levelStars: {},
    endlessMode: false,
    cash: 60,
    xp: 0,
    totalFishCaught: 0,
    totalCashEarned: 0,
    completedDynamicEvents: 0,
    questProgress: {},
    carTier: 0,
    shipTier: 0,
    rodLevel: 1,
    baitLevel: 1,
    basketLevel: 1,
    hiredWorkers: {},
    builtStores: {},
    builtPonds: {},
    builtCommunity: {},
    basket: [],
    hasGear: false,
    fuel: 100,
    muted: false,
  };
}

export function hasSavedCampaignProgress(state: SaveState): boolean {
  const highest = Math.max(state.level, state.highestLevelReached ?? 1);
  if (highest > 1 || state.totalFishCaught > 0 || state.totalCashEarned > 0) return true;
  if (Object.keys(state.questProgress).length > 0) return true;
  if (state.hasGear || state.basket.length > 0) return true;
  if (state.carTier > 0 || state.shipTier > 0) return true;
  return false;
}

export function loadSaveState(): SaveState {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return createInitialSaveState();
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    const lvl = Math.max(1, parsed.level ?? 1);
    const highest = Math.max(lvl, parsed.highestLevelReached ?? lvl);
    const stars: Record<number, number> = { ...(parsed.levelStars ?? {}) };
    for (let i = 1; i < highest; i++) {
      if (!stars[i]) stars[i] = 3;
    }
    return {
      ...createInitialSaveState(),
      ...parsed,
      playerName: parsed.playerName?.trim() || 'Guest Fisher',
      level: lvl,
      highestLevelReached: highest,
      levelStars: stars,
      questProgress: parsed.questProgress ?? {},
      hiredWorkers: parsed.hiredWorkers ?? {},
      builtStores: parsed.builtStores ?? {},
      builtPonds: parsed.builtPonds ?? {},
      builtCommunity: parsed.builtCommunity ?? {},
      basket: Array.isArray(parsed.basket) ? parsed.basket : [],
    };
  } catch {
    return createInitialSaveState();
  }
}

export function persistSaveState(state: SaveState): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function createDefaultSettings(): GameSettings {
  return {
    musicEnabled: true,
    musicVolume: 0.45,
    sfxEnabled: true,
    sfxVolume: 0.75,
    language: 'en',
    controls: 'both',
  };
}

export function loadGameSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return createDefaultSettings();
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      ...createDefaultSettings(),
      ...parsed,
    };
  } catch {
    return createDefaultSettings();
  }
}

export function persistGameSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function rollFishForLevel(
  level: number,
  baitLevel: number,
  preferredSpeciesId?: string,
  pondRareBonus = 0,
): FishSpecies {
  if (preferredSpeciesId === 'tuna') {
    return FISH_SPECIES.find((f) => f.id === 'tuna') ?? FISH_SPECIES[0];
  }
  const unlocked = FISH_SPECIES.filter((f) => f.minLevel <= level);
  if (preferredSpeciesId && Math.random() < 0.56) {
    const match = unlocked.find((f) => f.id === preferredSpeciesId);
    if (match) return match;
  }
  const luckBoost = (baitLevel - 1) * 0.14 + pondRareBonus;
  const weights = unlocked.map((f, idx) => {
    const baseWeight = Math.max(1, unlocked.length - idx * 0.8);
    const rarityBoost = idx > 0 ? 1 + luckBoost * idx : 1;
    return baseWeight * rarityBoost;
  });
  const total = weights.reduce((acc, w) => acc + w, 0);
  let r = Math.random() * total;
  for (let i = 0; i < unlocked.length; i++) {
    r -= weights[i];
    if (r <= 0) return unlocked[i];
  }
  return unlocked[unlocked.length - 1];
}
