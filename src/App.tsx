import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlarmClock,
  Anchor,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Compass,
  Fuel,
  Home,
  Map as MapIcon,
  Radio,
  RotateCcw,
  Settings,
  ShoppingBag,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { FishingMinigameModal } from './components/FishingMinigameModal';
import { FloatingJoystick } from './components/FloatingJoystick';
import { LevelSuccessModal } from './components/LevelSuccessModal';
import { TycoonShopModal } from './components/TycoonShopModal';
import { CampaignMap } from './components/menu/CampaignMap';
import { LogoSplashScreen } from './components/menu/GameLogo';
import {
  FirstTimeIntroModal,
  GameTransition,
  NewGameConfirmModal,
} from './components/menu/GameTransition';
import { getMenuCopy } from './components/menu/i18n';
import { MainMenu } from './components/menu/MainMenu';
import { SettingsPanel } from './components/menu/SettingsPanel';
import { soundFX } from './game/audio';
import { FishTownEngine } from './game/FishTownEngine';
import {
  CAR_TIERS,
  COMMUNITY_DEFS,
  FISH_SPECIES,
  POND_DEFS,
  SHIP_TIERS,
  STORE_DEFS,
  WORKER_DEFS,
  createInitialSaveState,
  createOceanEvent,
  getBaitUpgradeCost,
  getBasketCapacity,
  getBasketUpgradeCost,
  getChapterForLevel,
  getCommunityPopulation,
  getCommunityUpgradeCost,
  getCrewActivityCounts,
  getFuelMax,
  getLevelConfig,
  getMarketMultiplier,
  getPassiveIncomePerSec,
  getPondRareLuckBonus,
  getPondUpgradeCost,
  getRodUpgradeCost,
  getStoreUpgradeCost,
  hasSavedCampaignProgress,
  loadGameSettings,
  loadSaveState,
  persistGameSettings,
  persistSaveState,
} from './game/progression';
import {
  ActiveOceanEvent,
  CaughtFish,
  GameSettings,
  HudSnapshot,
  LevelTaskType,
  SaveState,
} from './game/types';

function applyQuestIncrement(
  prev: SaveState,
  type: LevelTaskType,
  amount = 1,
  targetId?: string,
): Record<string, number> {
  const cfg = getLevelConfig(prev.level);
  const next = { ...prev.questProgress };
  for (const task of cfg.tasks) {
    if (task.type !== type) continue;
    if (task.targetId && targetId && task.targetId !== targetId) continue;
    if (task.targetId && !targetId) continue;
    const cur = next[task.id] || 0;
    next[task.id] = Math.min(task.targetCount, cur + amount);
  }
  return next;
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<FishTownEngine | null>(null);

  const [settings, setSettings] = useState<GameSettings>(() => {
    const loaded = loadGameSettings();
    soundFX.applySettings(loaded);
    return loaded;
  });

  const [save, setSave] = useState<SaveState>(() => loadSaveState());
  const saveRef = useRef<SaveState>(save);
  saveRef.current = save;

  const [screen, setScreen] = useState<'LOGO_INTRO' | 'MAIN_MENU' | 'PLAYING'>('LOGO_INTRO');
  const [showCampaignMap, setShowCampaignMap] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showIntroModal, setShowIntroModal] = useState(false);
  const [showNewGameConfirm, setShowNewGameConfirm] = useState(false);
  const [transitionLabel, setTransitionLabel] = useState<string | null>(null);
  const transitionTimerRef = useRef<number | null>(null);

  const [hud, setHud] = useState<HudSnapshot>({
    phase: 'HOME_ON_FOOT',
    objectiveText: 'Step 1: Get into your Car',
    subObjectiveText: 'Walk to your parked car on the driveway',
    prompt: null,
    speedKnotsOrKmh: 0,
    distanceToTarget: 0,
    inFishingZone: false,
    inFrenzyZone: false,
    inDynamicEventZone: false,
    carryingVip: false,
    nearHazardWarning: null,
    isShipSinking: false,
    cameraMode: 'follow',
    activeEvent: null,
  });

  const [showFishingModal, setShowFishingModal] = useState(false);
  const [fishingInFrenzy, setFishingInFrenzy] = useState(false);
  const [fishingInDynamicEvent, setFishingInDynamicEvent] = useState(false);
  const [showShopModal, setShowShopModal] = useState(false);
  const [completedLevelModal, setCompletedLevelModal] = useState<number | null>(null);
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const [activeEvent, setActiveEvent] = useState<ActiveOceanEvent | null>(null);
  const activeEventRef = useRef<ActiveOceanEvent | null>(null);
  activeEventRef.current = activeEvent;
  const [eventCountdownSec, setEventCountdownSec] = useState(0);
  const [lastCrewSale, setLastCrewSale] = useState<string | null>(null);

  const menuCopy = useMemo(() => getMenuCopy(settings.language), [settings.language]);
  const levelCfg = useMemo(() => getLevelConfig(save.level), [save.level]);
  const basketCapacity = useMemo(() => getBasketCapacity(save), [save]);
  const fuelMax = useMemo(() => getFuelMax(save), [save]);
  const passivePerSec = useMemo(() => getPassiveIncomePerSec(save), [save]);
  const communityPop = useMemo(() => getCommunityPopulation(save), [save]);
  const crewCounts = useMemo(() => getCrewActivityCounts(save), [save]);
  const pondLuckPct = useMemo(() => Math.round(getPondRareLuckBonus(save) * 100), [save]);
  const marketMult = useMemo(() => getMarketMultiplier(save, levelCfg), [save, levelCfg]);
  const bonusFishName = useMemo(() => {
    if (!levelCfg.bonusOrderSpeciesId) return null;
    return FISH_SPECIES.find((f) => f.id === levelCfg.bonusOrderSpeciesId)?.name ?? null;
  }, [levelCfg.bonusOrderSpeciesId]);

  const pushToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3000);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Auto-advance Logo Splash into Main Menu cleanly
  useEffect(() => {
    if (screen !== 'LOGO_INTRO') return;
    const timer = window.setTimeout(() => {
      setScreen('MAIN_MENU');
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [screen]);

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }
      soundFX.stopAmbientMusic();
    };
  }, []);

  // Persist save state & sync 3D FishTown scene
  useEffect(() => {
    persistSaveState(save);
    engineRef.current?.syncWorldWithSave(save);
  }, [save]);

  // Persist & apply audio/control settings
  useEffect(() => {
    persistGameSettings(settings);
    soundFX.applySettings(settings);
    if (engineRef.current) {
      engineRef.current.keyboardEnabled = settings.controls !== 'touch';
    }
  }, [settings]);

  const isSimulationPaused =
    screen !== 'PLAYING' ||
    showCampaignMap ||
    showSettingsModal ||
    showIntroModal ||
    showNewGameConfirm ||
    showFishingModal ||
    showShopModal ||
    completedLevelModal !== null;

  // Pause 3D simulation when menu or modal is open
  useEffect(() => {
    if (!engineRef.current) return;
    engineRef.current.isPaused = isSimulationPaused;
    engineRef.current.keyboardEnabled = settings.controls !== 'touch';
  }, [isSimulationPaused, settings.controls]);

  // Check Level Task Completion (pause & show mandatory modal)
  useEffect(() => {
    if (screen !== 'PLAYING' || completedLevelModal !== null) return;
    const allComplete = levelCfg.tasks.every(
      (task) => (save.questProgress[task.id] || 0) >= task.targetCount,
    );
    if (allComplete && levelCfg.tasks.length > 0) {
      soundFX.playLevelComplete();
      setShowFishingModal(false);
      setShowShopModal(false);
      setCompletedLevelModal(save.level);
    }
  }, [screen, save.questProgress, save.level, levelCfg.tasks, completedLevelModal]);

  // 1-second worker, pond, community & store passive income ticker
  useEffect(() => {
    const interval = window.setInterval(() => {
      if (screen !== 'PLAYING' || showCampaignMap || showSettingsModal || completedLevelModal !== null) {
        return;
      }
      const passive = getPassiveIncomePerSec(saveRef.current);
      if (passive <= 0) return;
      setSave((prev) => ({
        ...prev,
        cash: prev.cash + passive,
        totalCashEarned: prev.totalCashEarned + passive,
        questProgress: applyQuestIncrement(prev, 'SELL_EARN_CASH', passive),
      }));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [screen, showCampaignMap, showSettingsModal, completedLevelModal]);

  // Random-interval Ocean Dynamic Event Spawner
  useEffect(() => {
    if (
      screen !== 'PLAYING' ||
      showCampaignMap ||
      showSettingsModal ||
      activeEvent !== null ||
      completedLevelModal !== null
    ) {
      return;
    }
    const isResponderLevel = levelCfg.archetype === 'DYNAMIC_EVENT_RESPONDER';
    const delayMs = isResponderLevel ? 2200 : 12000 + Math.floor(Math.random() * 10000);

    const timer = window.setTimeout(() => {
      const curSave = saveRef.current;
      const lighthouseLvl = curSave.builtCommunity['radio_lighthouse'] || 0;
      const nextEvent = createOceanEvent(curSave.level, lighthouseLvl);
      activeEventRef.current = nextEvent;
      setActiveEvent(nextEvent);
      setEventCountdownSec(nextEvent.durationSec);
      engineRef.current?.setActiveDynamicEvent(nextEvent);
      pushToast(`Live Ocean Event: ${nextEvent.title} at ${nextEvent.zoneLabel}!`);
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [screen, showCampaignMap, showSettingsModal, activeEvent, completedLevelModal, levelCfg.archetype, pushToast]);

  // 1-second Ocean Dynamic Event Countdown Timer
  useEffect(() => {
    if (!activeEvent) {
      setEventCountdownSec(0);
      return;
    }
    const updateRemaining = () => {
      const secs = Math.max(0, Math.ceil((activeEvent.expiresAt - Date.now()) / 1000));
      setEventCountdownSec(secs);
      if (secs <= 0) {
        activeEventRef.current = null;
        setActiveEvent(null);
        setFishingInDynamicEvent(false);
        engineRef.current?.setActiveDynamicEvent(null);
        pushToast('Ocean Event ended — keep scanning the horizon for the next alert!');
      }
    };
    updateRemaining();
    const timer = window.setInterval(updateRemaining, 1000);
    return () => window.clearInterval(timer);
  }, [activeEvent, pushToast]);

  // Sell catch at Fish Market, built Fish Store, or Takeaway Cash Counter
  const handleSellCatch = useCallback(
    (storeName?: string, directBonusMult = 1) => {
      setSave((prev) => {
        if (prev.basket.length === 0) {
          pushToast('Your Fish Basket is empty! Head out to fish first.');
          return prev;
        }
        const cfg = getLevelConfig(prev.level);
        const mult = getMarketMultiplier(prev, cfg) * directBonusMult;
        let totalSale = 0;
        let bonusCount = 0;

        for (const fish of prev.basket) {
          let value = fish.value * mult;
          if (cfg.bonusOrderSpeciesId && fish.speciesId === cfg.bonusOrderSpeciesId) {
            value *= cfg.bonusOrderMultiplier;
            bonusCount++;
          }
          totalSale += Math.round(value);
        }

        const placeLabel = storeName ?? 'Fish Market';
        soundFX.playCashRegister();
        pushToast(
          bonusCount > 0
            ? `Sold ${prev.basket.length} catch at ${placeLabel} (${bonusCount} Bonus!) for $${totalSale.toLocaleString()}!`
            : `Sold ${prev.basket.length} catch at ${placeLabel} for $${totalSale.toLocaleString()}!`,
        );

        let nextQuest = applyQuestIncrement(prev, 'COMPLETE_TRIPS', 1);
        nextQuest = applyQuestIncrement({ ...prev, questProgress: nextQuest }, 'SELL_EARN_CASH', totalSale);

        return {
          ...prev,
          cash: prev.cash + totalSale,
          totalCashEarned: prev.totalCashEarned + totalSale,
          basket: [],
          hasGear: false,
          questProgress: nextQuest,
        };
      });
    },
    [pushToast],
  );

  // Fuel update handler
  const handleFuelDelta = useCallback((delta: number, refill = false) => {
    setSave((prev) => {
      const maxFuel = getFuelMax(prev);
      const nextFuel = refill ? maxFuel : Math.max(0, Math.min(maxFuel, prev.fuel + delta));
      if (nextFuel === prev.fuel) return prev;
      return { ...prev, fuel: nextFuel };
    });
  }, []);

  // Innovative Per-Level Maritime Activity Handlers
  const handleSalvageCrate = useCallback(
    (bonusCash: number) => {
      pushToast(`Salvage Crate scooped! +$${bonusCash} bonus cash!`);
      setSave((prev) => {
        let nextQuest = applyQuestIncrement(prev, 'SALVAGE_CRATES', 1);
        nextQuest = applyQuestIncrement({ ...prev, questProgress: nextQuest }, 'SELL_EARN_CASH', bonusCash);
        return {
          ...prev,
          cash: prev.cash + bonusCash,
          totalCashEarned: prev.totalCashEarned + bonusCash,
          questProgress: nextQuest,
        };
      });
    },
    [pushToast],
  );

  const handleHaulCrabTrap = useCallback((): boolean => {
    const cur = saveRef.current;
    if (cur.basket.length >= getBasketCapacity(cur)) {
      pushToast('Fish Basket full! Return to Harbor to sell first.');
      return false;
    }
    const crabCatch: CaughtFish = {
      id: `crab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      speciesId: 'crab',
      name: 'Reef King Crab',
      rarity: 'Uncommon',
      value: 58 + cur.level * 4,
      weightKg: 2.4,
      color: '#fb7185',
    };
    pushToast(`Crab Trap hauled! Added ${crabCatch.name} ($${crabCatch.value}) to basket!`);
    setSave((prev) => {
      if (prev.basket.length >= getBasketCapacity(prev)) return prev;
      let nextQuest = applyQuestIncrement(prev, 'HAUL_CRAB_TRAPS', 1);
      nextQuest = applyQuestIncrement({ ...prev, questProgress: nextQuest }, 'CATCH_ANY', 1);
      return {
        ...prev,
        basket: [...prev.basket, crabCatch],
        totalFishCaught: prev.totalFishCaught + 1,
        questProgress: nextQuest,
      };
    });
    return true;
  }, [pushToast]);

  const handleRescueBoat = useCallback(() => {
    const cur = saveRef.current;
    const reward = 35 + cur.level * 5;
    pushToast(`Stranded Fisher rescued! +$${reward} Coast Guard reward!`);
    setSave((prev) => {
      let nextQuest = applyQuestIncrement(prev, 'RESCUE_BOATS', 1);
      nextQuest = applyQuestIncrement({ ...prev, questProgress: nextQuest }, 'SELL_EARN_CASH', reward);
      return {
        ...prev,
        cash: prev.cash + reward,
        totalCashEarned: prev.totalCashEarned + reward,
        questProgress: nextQuest,
      };
    });
  }, [pushToast]);

  const handlePatrolBuoy = useCallback(() => {
    pushToast('Signal Buoy inspected & logged!');
    setSave((prev) => ({
      ...prev,
      questProgress: applyQuestIncrement(prev, 'PATROL_BUOYS', 1),
    }));
  }, [pushToast]);

  const handleDeliverVip = useCallback(() => {
    const cur = saveRef.current;
    const tip = 40 + cur.level * 4;
    pushToast(`Harbor Chef dropped off at Pier! +$${tip} VIP tip!`);
    setSave((prev) => {
      let nextQuest = applyQuestIncrement(prev, 'DELIVER_VIP', 1);
      nextQuest = applyQuestIncrement({ ...prev, questProgress: nextQuest }, 'SELL_EARN_CASH', tip);
      return {
        ...prev,
        cash: prev.cash + tip,
        totalCashEarned: prev.totalCashEarned + tip,
        questProgress: nextQuest,
      };
    });
  }, [pushToast]);

  const advanceDynamicEvent = useCallback(
    (count = 1) => {
      const cur = activeEventRef.current;
      if (!cur) return;
      const nextRemaining = Math.max(0, cur.remainingTargets - count);
      if (nextRemaining <= 0) {
        activeEventRef.current = null;
        setActiveEvent(null);
        setFishingInDynamicEvent(false);
        engineRef.current?.setActiveDynamicEvent(null);
        soundFX.playLevelComplete();
        pushToast(`Event Completed: ${cur.title}! +$${cur.rewardCash} & +${cur.rewardXp} XP!`);
        setSave((prev) => {
          let nextQuest = applyQuestIncrement(prev, 'COMPLETE_OCEAN_EVENT', 1);
          nextQuest = applyQuestIncrement({ ...prev, questProgress: nextQuest }, 'SELL_EARN_CASH', cur.rewardCash);
          return {
            ...prev,
            cash: prev.cash + cur.rewardCash,
            totalCashEarned: prev.totalCashEarned + cur.rewardCash,
            xp: prev.xp + cur.rewardXp,
            completedDynamicEvents: prev.completedDynamicEvents + 1,
            questProgress: nextQuest,
          };
        });
      } else {
        const updated: ActiveOceanEvent = {
          ...cur,
          remainingTargets: nextRemaining,
        };
        activeEventRef.current = updated;
        setActiveEvent(updated);
        pushToast(`${cur.title}: ${nextRemaining}/${cur.totalTargets} remaining!`);
      }
    },
    [pushToast],
  );

  const handleCrewCatchDelivered = useCallback((catchValue: number, sourceLabel: string) => {
    setLastCrewSale(`${sourceLabel} -> Counter +$${catchValue}`);
    setSave((prev) => ({
      ...prev,
      cash: prev.cash + catchValue,
      totalCashEarned: prev.totalCashEarned + catchValue,
      questProgress: applyQuestIncrement(prev, 'SELL_EARN_CASH', catchValue),
    }));
  }, []);

  // Mount Three.js engine once
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new FishTownEngine(mount, saveRef.current, {
      onHudUpdate: (nextHud) => setHud(nextHud),
      onPickupGear: () => setSave((prev) => ({ ...prev, hasGear: true })),
      onStartFishing: (inFrenzy, inDynamicEvent) => {
        setFishingInFrenzy(inFrenzy);
        setFishingInDynamicEvent(inDynamicEvent);
        setShowFishingModal(true);
      },
      onSellCatch: handleSellCatch,
      onFuelDelta: handleFuelDelta,
      onSalvageCrate: handleSalvageCrate,
      onHaulCrabTrap: handleHaulCrabTrap,
      onRescueBoat: handleRescueBoat,
      onPatrolBuoy: handlePatrolBuoy,
      onDeliverVip: handleDeliverVip,
      onDynamicEventProgress: (count) => advanceDynamicEvent(count),
      onCrewCatchDelivered: handleCrewCatchDelivered,
      onToast: pushToast,
      onWebglFallback: () => setWebglUnavailable(true),
    });

    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [
    advanceDynamicEvent,
    handleCrewCatchDelivered,
    handleDeliverVip,
    handleFuelDelta,
    handleHaulCrabTrap,
    handlePatrolBuoy,
    handleRescueBoat,
    handleSalvageCrate,
    handleSellCatch,
    pushToast,
  ]);

  // Fishing catch handler
  const handleCatchFish = useCallback(
    (fish: CaughtFish) => {
      setSave((prev) => {
        const cap = getBasketCapacity(prev);
        if (prev.basket.length >= cap) return prev;
        let nextQuest = applyQuestIncrement(prev, 'CATCH_ANY', 1);
        nextQuest = applyQuestIncrement({ ...prev, questProgress: nextQuest }, 'CATCH_SPECIES', 1, fish.speciesId);
        return {
          ...prev,
          basket: [...prev.basket, fish],
          totalFishCaught: prev.totalFishCaught + 1,
          questProgress: nextQuest,
        };
      });
      if (fishingInDynamicEvent && activeEventRef.current?.type === 'RARE_TUNA_SCHOOL') {
        advanceDynamicEvent(1);
      }
    },
    [advanceDynamicEvent, fishingInDynamicEvent],
  );

  // Tycoon Shop Handlers
  const handleUpgradeCar = (tier: number) => {
    const car = CAR_TIERS[tier];
    if (!car) return;
    setSave((prev) => {
      if (prev.cash < car.cost || prev.carTier >= tier) return prev;
      soundFX.playCashRegister();
      pushToast(`Upgraded Commute Car to ${car.name}!`);
      return {
        ...prev,
        cash: prev.cash - car.cost,
        carTier: tier,
        questProgress: applyQuestIncrement(prev, 'UPGRADE_GEAR_OR_VEHICLE', 1),
      };
    });
  };

  const handleUpgradeShip = (tier: number) => {
    const ship = SHIP_TIERS[tier];
    if (!ship) return;
    setSave((prev) => {
      if (prev.cash < ship.cost || prev.level < ship.minLevel || prev.shipTier >= tier) return prev;
      soundFX.playCashRegister();
      pushToast(`Upgraded Vessel to ${ship.name}!`);
      return {
        ...prev,
        cash: prev.cash - ship.cost,
        shipTier: tier,
        fuel: ship.fuelMax,
        questProgress: applyQuestIncrement(prev, 'UPGRADE_GEAR_OR_VEHICLE', 1),
      };
    });
  };

  const handleUpgradeRod = () => {
    setSave((prev) => {
      const cost = getRodUpgradeCost(prev.rodLevel);
      if (prev.cash < cost) return prev;
      soundFX.playCashRegister();
      pushToast(`Fishing Rod upgraded to Level ${prev.rodLevel + 1}!`);
      return {
        ...prev,
        cash: prev.cash - cost,
        rodLevel: prev.rodLevel + 1,
        questProgress: applyQuestIncrement(prev, 'UPGRADE_GEAR_OR_VEHICLE', 1),
      };
    });
  };

  const handleUpgradeBait = () => {
    setSave((prev) => {
      const cost = getBaitUpgradeCost(prev.baitLevel);
      if (prev.cash < cost) return prev;
      soundFX.playCashRegister();
      pushToast(`Bait Quality upgraded to Level ${prev.baitLevel + 1}!`);
      return {
        ...prev,
        cash: prev.cash - cost,
        baitLevel: prev.baitLevel + 1,
        questProgress: applyQuestIncrement(prev, 'UPGRADE_GEAR_OR_VEHICLE', 1),
      };
    });
  };

  const handleUpgradeBasket = () => {
    setSave((prev) => {
      const cost = getBasketUpgradeCost(prev.basketLevel);
      if (prev.cash < cost) return prev;
      soundFX.playCashRegister();
      pushToast(`Fish Basket upgraded to Level ${prev.basketLevel + 1}!`);
      return {
        ...prev,
        cash: prev.cash - cost,
        basketLevel: prev.basketLevel + 1,
        questProgress: applyQuestIncrement(prev, 'UPGRADE_GEAR_OR_VEHICLE', 1),
      };
    });
  };

  const handleHireWorker = (workerId: string) => {
    const def = WORKER_DEFS.find((w) => w.id === workerId);
    if (!def) return;
    setSave((prev) => {
      const count = prev.hiredWorkers[workerId] || 0;
      const cost = Math.round(def.cost * Math.pow(1.45, count));
      if (prev.cash < cost || prev.level < def.minLevel) return prev;
      soundFX.playCashRegister();
      pushToast(`Recruited ${def.name} (+$${def.incomePerSec}/s)!`);
      let nextQuest = applyQuestIncrement(prev, 'HIRE_WORKER', 1);
      nextQuest = applyQuestIncrement({ ...prev, questProgress: nextQuest }, 'UPGRADE_GEAR_OR_VEHICLE', 1);
      return {
        ...prev,
        cash: prev.cash - cost,
        hiredWorkers: { ...prev.hiredWorkers, [workerId]: count + 1 },
        questProgress: nextQuest,
      };
    });
  };

  const handleBuildStore = (storeId: string) => {
    const def = STORE_DEFS.find((s) => s.id === storeId);
    if (!def) return;
    setSave((prev) => {
      const curLvl = prev.builtStores[storeId] || 0;
      const cost = getStoreUpgradeCost(def, curLvl);
      if (prev.cash < cost || prev.level < def.minLevel) return prev;
      soundFX.playCashRegister();
      const nextLvl = curLvl + 1;
      pushToast(`${curLvl === 0 ? 'Built' : 'Upgraded'} ${def.name} (Tier ${nextLvl})!`);
      let nextQuest = applyQuestIncrement(prev, 'BUILD_STORE', 1, storeId);
      nextQuest = applyQuestIncrement({ ...prev, questProgress: nextQuest }, 'UPGRADE_GEAR_OR_VEHICLE', 1);
      return {
        ...prev,
        cash: prev.cash - cost,
        builtStores: { ...prev.builtStores, [storeId]: nextLvl },
        questProgress: nextQuest,
      };
    });
  };

  const handleBuildPond = (pondId: string) => {
    const def = POND_DEFS.find((p) => p.id === pondId);
    if (!def) return;
    setSave((prev) => {
      const curLvl = prev.builtPonds[pondId] || 0;
      const cost = getPondUpgradeCost(def, curLvl);
      if (prev.cash < cost || prev.level < def.minLevel) return prev;
      soundFX.playCashRegister();
      const nextLvl = curLvl + 1;
      pushToast(`${curLvl === 0 ? 'Constructed' : 'Expanded'} ${def.name} (Lv.${nextLvl})!`);
      let nextQuest = applyQuestIncrement(prev, 'BUILD_POND', 1);
      nextQuest = applyQuestIncrement({ ...prev, questProgress: nextQuest }, 'UPGRADE_GEAR_OR_VEHICLE', 1);
      return {
        ...prev,
        cash: prev.cash - cost,
        builtPonds: { ...prev.builtPonds, [pondId]: nextLvl },
        questProgress: nextQuest,
      };
    });
  };

  const handleBuildCommunity = (buildingId: string) => {
    const def = COMMUNITY_DEFS.find((c) => c.id === buildingId);
    if (!def) return;
    setSave((prev) => {
      const curLvl = prev.builtCommunity[buildingId] || 0;
      const cost = getCommunityUpgradeCost(def, curLvl);
      if (prev.cash < cost || prev.level < def.minLevel) return prev;
      soundFX.playCashRegister();
      const nextLvl = curLvl + 1;
      pushToast(`${curLvl === 0 ? 'Built' : 'Upgraded'} ${def.name}! Active Fishers & Counter Clerk deployed!`);
      let nextQuest = applyQuestIncrement(prev, 'BUILD_COMMUNITY', 1);
      nextQuest = applyQuestIncrement({ ...prev, questProgress: nextQuest }, 'UPGRADE_GEAR_OR_VEHICLE', 1);
      return {
        ...prev,
        cash: prev.cash - cost,
        builtCommunity: { ...prev.builtCommunity, [buildingId]: nextLvl },
        questProgress: nextQuest,
      };
    });
  };

  const handleContinueNextLevel = () => {
    if (completedLevelModal === null) return;
    const cfg = getLevelConfig(completedLevelModal);
    const nextLvlNum = completedLevelModal + 1;
    const nextCfg = getLevelConfig(nextLvlNum);
    activeEventRef.current = null;
    setActiveEvent(null);
    setFishingInDynamicEvent(false);
    engineRef.current?.setActiveDynamicEvent(null);
    setSave((prev) => ({
      ...prev,
      level: nextLvlNum,
      highestLevelReached: Math.max(prev.highestLevelReached ?? prev.level, nextLvlNum),
      levelStars: {
        ...(prev.levelStars ?? {}),
        [completedLevelModal]: 3,
      },
      endlessMode: prev.level >= 100 ? true : prev.endlessMode,
      cash: prev.cash + cfg.rewardCash,
      xp: prev.xp + cfg.rewardXp,
      questProgress: {},
      hasGear: false,
      basket: [],
      fuel: getFuelMax(prev),
    }));
    setCompletedLevelModal(null);
    engineRef.current?.resetPlayerForNewLevel();
    pushToast(`Level ${nextLvlNum}: ${nextCfg.activityTitle}!`);
  };

  const enterGameplay = useCallback(
    (label?: string) => {
      if (settings.musicEnabled) {
        soundFX.startAmbientMusic();
      }
      setTransitionLabel(label ?? 'Setting Sail into Fish Town...');
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }
      transitionTimerRef.current = window.setTimeout(() => {
        setShowCampaignMap(false);
        setShowIntroModal(false);
        setShowNewGameConfirm(false);
        setShowSettingsModal(false);
        setScreen('PLAYING');
        setTransitionLabel(null);
      }, 320);
    },
    [settings.musicEnabled],
  );

  const handleDismissLogoSplash = useCallback(() => {
    if (settings.musicEnabled) {
      soundFX.startAmbientMusic();
    }
    soundFX.playButtonClick();
    setScreen('MAIN_MENU');
  }, [settings.musicEnabled]);

  const handleMenuPlay = useCallback(() => {
    if (settings.musicEnabled) {
      soundFX.startAmbientMusic();
    }
    if (!hasSavedCampaignProgress(saveRef.current)) {
      setShowIntroModal(true);
      return;
    }
    const ch = getChapterForLevel(saveRef.current.level);
    enterGameplay(`Chapter ${ch.id}: ${ch.title} — Level ${saveRef.current.level}`);
  }, [enterGameplay, settings.musicEnabled]);

  const handleMenuContinue = useCallback(() => {
    const ch = getChapterForLevel(saveRef.current.level);
    enterGameplay(`Resuming Chapter ${ch.id} — Level ${saveRef.current.level}`);
  }, [enterGameplay]);

  const handleStartFromIntro = useCallback(() => {
    const ch = getChapterForLevel(1);
    enterGameplay(`Chapter ${ch.id}: ${ch.title} — Level 1`);
  }, [enterGameplay]);

  const handleSelectCampaignLevel = useCallback(
    (targetLevel: number) => {
      const cur = saveRef.current;
      const highestUnlocked = Math.max(cur.level, cur.highestLevelReached ?? cur.level);
      if (targetLevel < 1 || targetLevel > highestUnlocked) return;

      activeEventRef.current = null;
      setActiveEvent(null);
      setFishingInDynamicEvent(false);
      engineRef.current?.setActiveDynamicEvent(null);

      setSave((prev) => ({
        ...prev,
        level: targetLevel,
        highestLevelReached: Math.max(prev.level, prev.highestLevelReached ?? prev.level, targetLevel),
        questProgress: {},
        hasGear: false,
        basket: [],
        fuel: getFuelMax(prev),
      }));
      engineRef.current?.resetPlayerForNewLevel();
      const ch = getChapterForLevel(targetLevel);
      enterGameplay(`Chapter ${ch.id}: ${ch.title} — Level ${targetLevel}`);
    },
    [enterGameplay],
  );

  const handleUpdateSettings = useCallback((next: GameSettings) => {
    setSettings(next);
    soundFX.applySettings(next);
    if (next.musicEnabled && next.musicVolume > 0.01) {
      soundFX.startAmbientMusic();
    } else {
      soundFX.stopAmbientMusic();
    }
    setSave((prev) => ({ ...prev, muted: !next.musicEnabled && !next.sfxEnabled }));
  }, []);

  const handleToggleAudioQuick = useCallback(() => {
    setSettings((prev) => {
      const currentlyOn = prev.musicEnabled || prev.sfxEnabled;
      const next: GameSettings = {
        ...prev,
        musicEnabled: !currentlyOn,
        sfxEnabled: !currentlyOn,
      };
      soundFX.applySettings(next);
      if (!currentlyOn) {
        soundFX.startAmbientMusic();
      } else {
        soundFX.stopAmbientMusic();
      }
      setSave((s) => ({ ...s, muted: currentlyOn }));
      return next;
    });
  }, []);

  const handleRenamePlayer = useCallback((name: string) => {
    setSave((prev) => ({ ...prev, playerName: name }));
  }, []);

  const handleResetSave = useCallback(() => {
    const preservedName = saveRef.current.playerName || 'Guest Fisher';
    const fresh: SaveState = {
      ...createInitialSaveState(),
      playerName: preservedName,
      muted: !settings.musicEnabled && !settings.sfxEnabled,
    };
    setSave(fresh);
    persistSaveState(fresh);
    activeEventRef.current = null;
    setActiveEvent(null);
    setFishingInDynamicEvent(false);
    engineRef.current?.setActiveDynamicEvent(null);
    setConfirmReset(false);
    setLastCrewSale(null);
    setCompletedLevelModal(null);
    setShowFishingModal(false);
    setShowShopModal(false);
    engineRef.current?.resetPlayerForNewLevel();
    pushToast('FishTown progress reset to Level 1.');
  }, [pushToast, settings.musicEnabled, settings.sfxEnabled]);

  const handleConfirmNewGame = useCallback(() => {
    handleResetSave();
    setShowNewGameConfirm(false);
    setShowIntroModal(true);
  }, [handleResetSave]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-sky-300">
      {/* Dedicated Isolated WebGL Viewport Container */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {webglUnavailable && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-sky-900 text-white p-6">
          <div className="max-w-md text-center space-y-3">
            <h1 className="font-display text-2xl font-bold">FishTown 3D Viewport Unavailable</h1>
            <p className="text-sm text-sky-200">
              WebGL hardware acceleration is unavailable. Reload or enable WebGL to render the 3D harbor and ocean.
            </p>
          </div>
        </div>
      )}

      {/* Gameplay HUD & Controls (only visible while actively playing) */}
      {screen === 'PLAYING' && (
        <>
          {/* Top HUD Bar */}
          <header className="pointer-events-none absolute top-3 inset-x-3 z-20 flex flex-wrap items-start justify-between gap-3">
            {/* Left: Level, Activity Spotlight, Cash, Basket, Fuel & Level Missions */}
            <div
              className="pointer-events-auto rounded-xl px-4 py-3 text-white border border-white/15 shadow-lg max-w-md"
              style={{ backgroundColor: 'rgba(15, 23, 42, 0.88)' }}
            >
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-display text-lg font-extrabold tracking-tight text-amber-400">
                  FishTown
                </span>
                <span className="text-slate-500" aria-hidden="true">·</span>
                <span className="text-xs font-semibold text-sky-200 font-mono-num">
                  Level {save.level}{save.level <= 100 ? ' / 100' : ' (Endless)'}
                </span>
                <span className="text-slate-500" aria-hidden="true">·</span>
                <span className="text-xs text-slate-300">{levelCfg.eraShort}</span>
                <span className="text-slate-500" aria-hidden="true">·</span>
                <span className="text-xs text-cyan-200">{levelCfg.weather}</span>
              </div>

              <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-amber-200">
                <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>{levelCfg.activityTitle}</span>
              </div>

              <div className="mt-1.5 flex items-center gap-2.5 text-xs font-mono-num flex-wrap">
                <span className="font-bold text-emerald-400">
                  ${save.cash.toLocaleString()}
                  {passivePerSec > 0 ? ` (+${passivePerSec}/s)` : ''}
                </span>
                <span className="text-slate-500" aria-hidden="true">·</span>
                <span className="text-amber-300 font-bold">
                  Basket {save.basket.length}/{basketCapacity}
                </span>
                <span className="text-slate-500" aria-hidden="true">·</span>
                <span className="text-sky-200">Market {marketMult}x</span>
                <span className="text-slate-500" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-orange-300 font-semibold">
                  <Users className="w-3 h-3" />
                  {communityPop}
                </span>
                {pondLuckPct > 0 && (
                  <>
                    <span className="text-slate-500" aria-hidden="true">·</span>
                    <span className="text-cyan-300 font-semibold">Pond +{pondLuckPct}%</span>
                  </>
                )}
                {bonusFishName && (
                  <>
                    <span className="text-slate-500" aria-hidden="true">·</span>
                    <span className="text-orange-300 font-semibold">
                      Bonus: {bonusFishName} {levelCfg.bonusOrderMultiplier}x
                    </span>
                  </>
                )}
              </div>

              {(crewCounts.catchers > 0 || crewCounts.counters > 0) && (
                <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] font-mono-num text-emerald-300">
                  <span>
                    Crew Active: {crewCounts.catchers} Catching · {crewCounts.counters} Counter
                  </span>
                  {lastCrewSale && <span className="text-amber-200 truncate">{lastCrewSale}</span>}
                </div>
              )}

              {levelCfg.fuelEnabled && (
                <div className="mt-2 flex items-center gap-2 text-[11px] font-mono-num">
                  <Fuel className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <div className="flex-1 h-2 rounded-full bg-slate-700 overflow-hidden">
                    <div
                      className={`h-full transition-all ${save.fuel <= 20 ? 'bg-rose-500' : 'bg-amber-400'}`}
                      style={{ width: `${Math.round((save.fuel / Math.max(1, fuelMax)) * 100)}%` }}
                    />
                  </div>
                  <span className={save.fuel <= 20 ? 'text-rose-400 font-bold' : 'text-slate-200'}>
                    {save.fuel}/{fuelMax}
                  </span>
                </div>
              )}

              {/* Distinct Per-Level Mission Checklist */}
              <div className="mt-2.5 pt-2 border-t border-white/10 space-y-1">
                {levelCfg.tasks.map((task) => {
                  const cur = save.questProgress[task.id] || 0;
                  const done = cur >= task.targetCount;
                  return (
                    <div key={task.id} className="flex items-center justify-between gap-3 text-[11px]">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {done ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        ) : (
                          <Circle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        )}
                        <span className={`truncate ${done ? 'text-emerald-300 line-through' : 'text-slate-200'}`}>
                          {task.label}
                        </span>
                      </div>
                      <span className={`font-mono-num shrink-0 ${done ? 'text-emerald-400 font-bold' : 'text-amber-300'}`}>
                        {Math.min(cur, task.targetCount).toLocaleString()}/{task.targetCount.toLocaleString()}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Center: Live Ocean Dynamic Event Timed Alert Card */}
            {activeEvent && (
              <div
                className="pointer-events-auto rounded-xl px-4 py-2.5 text-white border border-amber-400/60 shadow-xl max-w-sm"
                style={{ backgroundColor: 'rgba(15, 23, 42, 0.92)' }}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 text-xs font-display font-bold text-amber-300">
                    <Radio className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>{activeEvent.title}</span>
                  </div>
                  <div className="flex items-center gap-1 text-xs font-mono-num font-bold text-rose-300 shrink-0">
                    <AlarmClock className="w-3.5 h-3.5" />
                    <span>{eventCountdownSec}s</span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-200 mt-1">{activeEvent.description}</p>
                <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] font-mono-num">
                  <span className="text-cyan-300">Zone: {activeEvent.zoneLabel}</span>
                  <span className="text-amber-200 font-semibold">
                    {activeEvent.totalTargets - activeEvent.remainingTargets}/{activeEvent.totalTargets} · +${activeEvent.rewardCash}
                  </span>
                </div>
              </div>
            )}

            {/* Right: Shop, Menu, Map, Camera, Audio, Settings & Reset */}
            <div className="pointer-events-auto flex flex-wrap items-center gap-2">
              <button
                onClick={() => setShowShopModal(true)}
                className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-xs sm:text-sm shadow-lg whitespace-nowrap"
              >
                <ShoppingBag className="w-4 h-4" />
                Shop, Crew & Stores
              </button>

              <button
                onClick={() => {
                  soundFX.playButtonClick();
                  setScreen('MAIN_MENU');
                }}
                title="Main Menu"
                className="p-2.5 rounded-xl text-white border border-white/15 shadow-lg hover:bg-slate-800"
                style={{ backgroundColor: 'rgba(15, 23, 42, 0.86)' }}
              >
                <Home className="w-4 h-4 text-amber-300" />
              </button>

              <button
                onClick={() => {
                  soundFX.playButtonClick();
                  setShowCampaignMap(true);
                }}
                title="Campaign Level Map"
                className="p-2.5 rounded-xl text-white border border-white/15 shadow-lg hover:bg-slate-800"
                style={{ backgroundColor: 'rgba(15, 23, 42, 0.86)' }}
              >
                <MapIcon className="w-4 h-4 text-sky-300" />
              </button>

              <button
                onClick={() => engineRef.current?.toggleCameraMode()}
                title="Toggle Camera View (C)"
                className="p-2.5 rounded-xl text-white border border-white/15 shadow-lg hover:bg-slate-800"
                style={{ backgroundColor: 'rgba(15, 23, 42, 0.86)' }}
              >
                <Camera className="w-4 h-4" />
              </button>

              <button
                onClick={handleToggleAudioQuick}
                title={settings.musicEnabled || settings.sfxEnabled ? 'Mute Audio' : 'Enable Audio'}
                className="p-2.5 rounded-xl text-white border border-white/15 shadow-lg hover:bg-slate-800"
                style={{ backgroundColor: 'rgba(15, 23, 42, 0.86)' }}
              >
                {!settings.musicEnabled && !settings.sfxEnabled ? (
                  <VolumeX className="w-4 h-4 text-rose-400" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>

              <button
                onClick={() => {
                  soundFX.playButtonClick();
                  setShowSettingsModal(true);
                }}
                title="Settings"
                className="p-2.5 rounded-xl text-white border border-white/15 shadow-lg hover:bg-slate-800"
                style={{ backgroundColor: 'rgba(15, 23, 42, 0.86)' }}
              >
                <Settings className="w-4 h-4" />
              </button>

              {!confirmReset ? (
                <button
                  onClick={() => setConfirmReset(true)}
                  title="Reset Progress"
                  className="p-2.5 rounded-xl text-white border border-white/15 shadow-lg hover:bg-slate-800"
                  style={{ backgroundColor: 'rgba(15, 23, 42, 0.86)' }}
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              ) : (
                <div
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-rose-400/50 text-white text-xs"
                  style={{ backgroundColor: 'rgba(15, 23, 42, 0.94)' }}
                >
                  <span>Reset?</span>
                  <button onClick={handleResetSave} className="px-2 py-1 rounded bg-rose-500 font-bold">Yes</button>
                  <button onClick={() => setConfirmReset(false)} className="px-2 py-1 rounded bg-slate-700">No</button>
                </div>
              )}
            </div>
          </header>

          {/* Toast Banner */}
          {toast && (
            <div
              className="pointer-events-none fixed top-48 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-xl text-white text-xs font-semibold border border-amber-400/50 shadow-lg whitespace-nowrap"
              style={{ backgroundColor: 'rgba(15, 23, 42, 0.92)' }}
            >
              {toast}
            </div>
          )}

          {/* Floating Joystick */}
          {!hudCollapsed &&
            settings.controls !== 'keyboard' &&
            hud.phase !== 'FISHING_MINIGAME' &&
            !isSimulationPaused && (
              <div className="fixed bottom-5 left-5 z-20 flex flex-col items-center gap-1.5">
                <FloatingJoystick onChange={(dx, dy) => engineRef.current?.setJoystickInput(dx, dy)} />
                <span
                  className="text-[11px] font-medium text-white px-2 py-0.5 rounded"
                  style={{ backgroundColor: 'rgba(15, 23, 42, 0.65)' }}
                >
                  {settings.controls === 'touch' ? 'Drag Joystick' : 'WASD / Drag'}
                </span>
              </div>
            )}

          {/* Unified Collapsible Bottom Objective & Action Dock */}
          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[94vw] sm:max-w-xl w-full px-2">
            <button
              onClick={() => setHudCollapsed((v) => !v)}
              className="mb-1.5 flex items-center gap-1 px-3 py-1 rounded-lg text-[11px] font-semibold text-white border border-white/15 shadow"
              style={{ backgroundColor: 'rgba(15, 23, 42, 0.82)' }}
            >
              {hudCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              {hudCollapsed ? 'Show Controls' : 'Hide HUD'}
            </button>

            {!hudCollapsed && (
              <div
                className="w-full rounded-2xl px-4 py-3 text-white border border-white/15 shadow-xl"
                style={{ backgroundColor: 'rgba(15, 23, 42, 0.9)' }}
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-amber-300">
                      <Compass className="w-4 h-4 shrink-0" />
                      <span className="truncate">{hud.objectiveText}</span>
                    </div>
                    <p className="text-[11px] text-slate-300 truncate mt-0.5">
                      {hud.nearHazardWarning ? `${hud.nearHazardWarning} · ` : ''}
                      {hud.subObjectiveText} ({hud.distanceToTarget}m)
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {hud.prompt && hud.prompt.canInteract ? (
                      <button
                        onClick={() => engineRef.current?.triggerPrimaryAction()}
                        className="px-4 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-display font-bold text-xs sm:text-sm shadow-lg whitespace-nowrap"
                      >
                        {hud.prompt.actionText} (Space)
                      </button>
                    ) : (
                      (hud.phase === 'SAIL_TO_FISHING_ZONE' || hud.phase === 'RETURN_TO_MOORING') &&
                      save.basket.length > 0 &&
                      !hud.isShipSinking &&
                      !(levelCfg.fuelEnabled && save.fuel <= 0) && (
                        <button
                          onClick={() => engineRef.current?.quickDockToHarbor()}
                          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-xs whitespace-nowrap"
                        >
                          <Anchor className="w-3.5 h-3.5" />
                          Quick Dock
                        </button>
                      )
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Underwater Fishing Mini-Game Modal */}
          {showFishingModal && (
            <FishingMinigameModal
              save={save}
              inFrenzy={fishingInFrenzy}
              inDynamicEvent={fishingInDynamicEvent}
              onCatchFish={handleCatchFish}
              onReturnToBoat={() => {
                setShowFishingModal(false);
                setFishingInDynamicEvent(false);
                engineRef.current?.finishFishingTrip();
              }}
            />
          )}

          {/* Tycoon Shop Modal (Vehicles, Ships, Gear, Team, Ponds, Community, Stores & Unity C#) */}
          {showShopModal && (
            <TycoonShopModal
              save={save}
              onClose={() => setShowShopModal(false)}
              onUpgradeCar={handleUpgradeCar}
              onUpgradeShip={handleUpgradeShip}
              onUpgradeRod={handleUpgradeRod}
              onUpgradeBait={handleUpgradeBait}
              onUpgradeBasket={handleUpgradeBasket}
              onHireWorker={handleHireWorker}
              onBuildStore={handleBuildStore}
              onBuildPond={handleBuildPond}
              onBuildCommunity={handleBuildCommunity}
            />
          )}

          {/* Mandatory Celebratory Level Completion Modal */}
          {completedLevelModal !== null && (
            <LevelSuccessModal
              completedLevel={completedLevelModal}
              onContinue={handleContinueNextLevel}
            />
          )}
        </>
      )}

      {/* Stage 1: Original Fish Town Logo Splash */}
      {screen === 'LOGO_INTRO' && (
        <LogoSplashScreen copy={menuCopy} onContinue={handleDismissLogoSplash} />
      )}

      {/* Stage 2: Animated Coastal Harbor Main Menu */}
      {screen === 'MAIN_MENU' && !showCampaignMap && (
        <MainMenu
          save={save}
          settings={settings}
          copy={menuCopy}
          onPlay={handleMenuPlay}
          onContinue={handleMenuContinue}
          onRequestNewGame={() => setShowNewGameConfirm(true)}
          onOpenCampaignMap={() => setShowCampaignMap(true)}
          onOpenSettings={() => setShowSettingsModal(true)}
          onToggleAudioQuick={handleToggleAudioQuick}
          onRenamePlayer={handleRenamePlayer}
        />
      )}

      {/* 100-Level / 10-Chapter Campaign Map */}
      {showCampaignMap && (
        <CampaignMap
          save={save}
          copy={menuCopy}
          onSelectLevel={handleSelectCampaignLevel}
          onBack={() => setShowCampaignMap(false)}
        />
      )}

      {/* Harbor Settings Modal */}
      {showSettingsModal && (
        <SettingsPanel
          settings={settings}
          copy={menuCopy}
          onUpdateSettings={handleUpdateSettings}
          onResetProgress={() => {
            handleResetSave();
            setShowSettingsModal(false);
          }}
          onClose={() => setShowSettingsModal(false)}
        />
      )}

      {/* First-Time Play Intro Sequence */}
      {showIntroModal && (
        <FirstTimeIntroModal
          copy={menuCopy}
          onBegin={handleStartFromIntro}
          onCancel={() => setShowIntroModal(false)}
        />
      )}

      {/* New Game Confirmation Modal */}
      {showNewGameConfirm && (
        <NewGameConfirmModal
          copy={menuCopy}
          onConfirm={handleConfirmNewGame}
          onCancel={() => setShowNewGameConfirm(false)}
        />
      )}

      {/* Smooth Harbor Transition Curtain */}
      <GameTransition visible={transitionLabel !== null} label={transitionLabel ?? undefined} />
    </div>
  );
}
