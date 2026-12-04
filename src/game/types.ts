export type LoopPhase =
  | 'HOME_ON_FOOT'
  | 'DRIVING_CAR'
  | 'PIER_GEAR_PICKUP'
  | 'WALK_TO_HARBOR_BOAT'
  | 'HARBOR_BOAT_RIDE'
  | 'SAIL_TO_FISHING_ZONE'
  | 'FISHING_MINIGAME'
  | 'RETURN_TO_MOORING'
  | 'HARBOR_BOAT_RETURN'
  | 'DELIVER_TO_MARKET';

export type FishRarity = 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary';

export interface FishSpecies {
  id: string;
  name: string;
  rarity: FishRarity;
  baseValue: number;
  weightKg: number;
  speed: number;
  pullStrength: number;
  minLevel: number;
  color: string;
  accentColor: string;
  multiStage: boolean;
}

export interface CaughtFish {
  id: string;
  speciesId: string;
  name: string;
  rarity: FishRarity;
  value: number;
  weightKg: number;
  color: string;
}

export type LevelTaskType =
  | 'CATCH_ANY'
  | 'CATCH_SPECIES'
  | 'SELL_EARN_CASH'
  | 'COMPLETE_TRIPS'
  | 'UPGRADE_GEAR_OR_VEHICLE'
  | 'HIRE_WORKER'
  | 'BUILD_STORE'
  | 'BUILD_POND'
  | 'BUILD_COMMUNITY'
  | 'COMPLETE_OCEAN_EVENT'
  | 'SALVAGE_CRATES'
  | 'HAUL_CRAB_TRAPS'
  | 'RESCUE_BOATS'
  | 'DELIVER_VIP'
  | 'PATROL_BUOYS';

export interface LevelTask {
  id: string;
  type: LevelTaskType;
  targetId?: string;
  label: string;
  targetCount: number;
}

export type LevelArchetype =
  | 'CLASSIC_ROD'
  | 'SALVAGE_SWEEP'
  | 'CAST_NET_FRENZY'
  | 'VIP_CHEF_DELIVERY'
  | 'CRAB_TRAP_HAUL'
  | 'DEEP_JIG_EXPEDITION'
  | 'SEA_RESCUE'
  | 'NIGHT_LANTERN_FRENZY'
  | 'BUOY_PATROL_RUN'
  | 'MARKET_RUSH_TYCOON'
  | 'COMMUNITY_BUILD'
  | 'FISH_POND_HATCHERY'
  | 'DYNAMIC_EVENT_RESPONDER'
  | 'TEAM_REGATTA_COOP';

export type FishingStyle = 'BOBBER_REEL' | 'CAST_NET' | 'DEEP_JIG';

export type WeatherMode =
  | 'Calm Sunny'
  | 'Golden Sunset'
  | 'Dense Fog'
  | 'Bioluminescent Night'
  | 'Breezy Currents'
  | 'Stormy Seas'
  | 'Tempest Gale';

export type OceanEventType =
  | 'RARE_TUNA_SCHOOL'
  | 'OIL_SPILL_CLEANUP'
  | 'SUNKEN_TREASURE_HUNT';

export interface ActiveOceanEvent {
  id: string;
  type: OceanEventType;
  title: string;
  description: string;
  zoneLabel: string;
  x: number;
  z: number;
  expiresAt: number;
  durationSec: number;
  remainingTargets: number;
  totalTargets: number;
  rewardCash: number;
  rewardXp: number;
}

export interface LevelConfig {
  level: number;
  era: string;
  eraShort: string;
  archetype: LevelArchetype;
  activityTitle: string;
  activityTwist: string;
  fishingStyle: FishingStyle;
  weather: WeatherMode;
  tasks: LevelTask[];
  salvageCount: number;
  crabTrapCount: number;
  rescueCount: number;
  buoyPatrolCount: number;
  hasVipChef: boolean;
  hasFrenzyZone: boolean;
  fuelEnabled: boolean;
  waveIntensity: number;
  rockCount: number;
  shoalCount: number;
  sharkCount: number;
  whaleCount: number;
  roadBarrierCount: number;
  driftingLogCount: number;
  whirlpoolCount: number;
  rogueWaveCount: number;
  icebergCount: number;
  currentStrength: number;
  hazardCount: number;
  fishSpeedMultiplier: number;
  tensionDifficulty: number;
  marketMultiplier: number;
  bonusOrderSpeciesId: string | null;
  bonusOrderMultiplier: number;
  rewardCash: number;
  rewardXp: number;
  unlockSummary: string;
  nextActivityPreview: string;
}

export interface CarTier {
  tier: number;
  name: string;
  cost: number;
  speed: number;
  color: string;
  description: string;
}

export interface ShipTier {
  tier: number;
  name: string;
  cost: number;
  minLevel: number;
  speed: number;
  basketBonus: number;
  fuelMax: number;
  hullColor: string;
  accentColor: string;
  description: string;
}

export interface StoreDef {
  id: 'fish_stall' | 'seafood_grill' | 'sushi_bar' | 'cannery_store';
  name: string;
  baseCost: number;
  minLevel: number;
  incomeMultiplierBonus: number;
  passivePerSec: number;
  plotPosition: { x: number; z: number };
  color: string;
  description: string;
}

export interface FishPondDef {
  id: 'coastal_hatchery' | 'tuna_nursery' | 'pearl_lagoon_pond';
  name: string;
  baseCost: number;
  minLevel: number;
  passivePerSec: number;
  rareLuckBonus: number;
  plotPosition: { x: number; z: number };
  color: string;
  description: string;
}

export interface CommunityBuildingDef {
  id: 'crew_cottages' | 'guild_hall' | 'boatyard_dock' | 'radio_lighthouse';
  name: string;
  baseCost: number;
  minLevel: number;
  communityMembersGain: number;
  passivePerSec: number;
  plotPosition: { x: number; z: number };
  color: string;
  description: string;
}

export interface WorkerDef {
  id: string;
  name: string;
  role: string;
  cost: number;
  minLevel: number;
  incomePerSec: number;
  boatColor: string;
}

export type MenuLanguage = 'en' | 'es' | 'fr' | 'pt';
export type ControlPreference = 'both' | 'keyboard' | 'touch';

export interface GameSettings {
  musicEnabled: boolean;
  musicVolume: number;
  sfxEnabled: boolean;
  sfxVolume: number;
  language: MenuLanguage;
  controls: ControlPreference;
}

export interface CampaignChapterDef {
  id: number;
  title: string;
  subtitle: string;
  startLevel: number;
  endLevel: number;
  accentColor: string;
  artVariant: 'harbor' | 'storm' | 'tidehaven';
}

export interface SaveState {
  version: number;
  playerName?: string;
  level: number;
  highestLevelReached?: number;
  levelStars?: Record<number, number>;
  endlessMode: boolean;
  cash: number;
  xp: number;
  totalFishCaught: number;
  totalCashEarned: number;
  completedDynamicEvents: number;
  questProgress: Record<string, number>;
  carTier: number;
  shipTier: number;
  rodLevel: number;
  baitLevel: number;
  basketLevel: number;
  hiredWorkers: Record<string, number>;
  builtStores: Record<string, number>;
  builtPonds: Record<string, number>;
  builtCommunity: Record<string, number>;
  basket: CaughtFish[];
  hasGear: boolean;
  fuel: number;
  muted: boolean;
}

export interface ActivePrompt {
  label: string;
  actionText: string;
  canInteract: boolean;
  zoneId: string;
}

export interface HudSnapshot {
  phase: LoopPhase;
  objectiveText: string;
  subObjectiveText: string;
  prompt: ActivePrompt | null;
  speedKnotsOrKmh: number;
  distanceToTarget: number;
  inFishingZone: boolean;
  inFrenzyZone: boolean;
  inDynamicEventZone: boolean;
  carryingVip: boolean;
  nearHazardWarning: string | null;
  isShipSinking?: boolean;
  cameraMode: 'follow' | 'overview';
  activeEvent: ActiveOceanEvent | null;
}
