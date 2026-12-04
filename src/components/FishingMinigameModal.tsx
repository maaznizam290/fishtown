import React, { useEffect, useRef, useState } from 'react';
import { Anchor, ArrowLeft, ArrowRight, Fish, Layers, Sparkles, Target, X } from 'lucide-react';
import { soundFX } from '../game/audio';
import {
  getBasketCapacity,
  getLevelConfig,
  getPondRareLuckBonus,
  rollFishForLevel,
} from '../game/progression';
import { CaughtFish, FishSpecies, SaveState } from '../game/types';

interface FishingMinigameModalProps {
  save: SaveState;
  inFrenzy?: boolean;
  inDynamicEvent?: boolean;
  onCatchFish: (fish: CaughtFish) => void;
  onReturnToBoat: () => void;
}

type MinigameStage = 'CASTING' | 'WAITING' | 'BITING' | 'REELING' | 'CAUGHT' | 'SNAPPED';

interface SwarmFish {
  id: number;
  x: number;
  y: number;
  vx: number;
  species: FishSpecies;
}

export const FishingMinigameModal: React.FC<FishingMinigameModalProps> = ({
  save,
  inFrenzy = false,
  inDynamicEvent = false,
  onCatchFish,
  onReturnToBoat,
}) => {
  const capacity = getBasketCapacity(save);
  const levelCfg = getLevelConfig(save.level);
  const style = levelCfg.fishingStyle;
  const questFishId = inDynamicEvent
    ? 'tuna'
    : levelCfg.tasks.find((t) => t.type === 'CATCH_SPECIES')?.targetId;
  const pondLuck = getPondRareLuckBonus(save);
  const isFull = save.basket.length >= capacity;

  const [stage, setStage] = useState<MinigameStage>('WAITING');
  const [targetFish, setTargetFish] = useState<FishSpecies>(() =>
    rollFishForLevel(save.level, save.baitLevel, questFishId, pondLuck),
  );
  const [progress, setProgress] = useState(0);
  const [tension, setTension] = useState(18);
  const [fishSurge, setFishSurge] = useState(false);
  const [swimOffset, setSwimOffset] = useState(0);
  const [lastCaught, setLastCaught] = useState<CaughtFish[]>([]);

  // Cast-Net state
  const [netX, setNetX] = useState(50);
  const [netDropped, setNetDropped] = useState(false);
  const [swarm, setSwarm] = useState<SwarmFish[]>([]);
  const netXRef = useRef(50);
  netXRef.current = netX;
  const swarmRef = useRef<SwarmFish[]>([]);
  swarmRef.current = swarm;
  const netMoveDirRef = useRef(0);

  // Deep-Jig state
  const [jigY, setJigY] = useState(32);
  const [bandY, setBandY] = useState(58);
  const jigYRef = useRef(32);
  const bandYRef = useRef(58);

  const holdingRef = useRef(false);
  const stageRef = useRef<MinigameStage>(stage);
  stageRef.current = stage;
  const progressRef = useRef(0);
  const tensionRef = useRef(18);
  const surgeRef = useRef(false);
  const fishRef = useRef(targetFish);
  fishRef.current = targetFish;

  const buildCaughtFish = (fish: FishSpecies): CaughtFish => {
    const frenzyBonus = inFrenzy ? 1.25 : 1;
    const eventBonus = inDynamicEvent ? 2.0 : 1;
    return {
      id: `${fish.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      speciesId: fish.id,
      name: fish.name,
      rarity: fish.rarity,
      value: Math.round(fish.baseValue * (1 + (save.baitLevel - 1) * 0.12) * frenzyBonus * eventBonus),
      weightKg: Number((fish.weightKg * (0.85 + Math.random() * 0.4)).toFixed(1)),
      color: fish.color,
    };
  };

  const spawnSwarm = () => {
    const list: SwarmFish[] = Array.from({ length: 5 }).map((_, i) => ({
      id: i,
      x: 10 + ((i * 21) % 80),
      y: 42 + (i % 3) * 18,
      vx: (i % 2 === 0 ? 1 : -1) * (20 + i * 5) * levelCfg.fishSpeedMultiplier,
      species: rollFishForLevel(save.level, save.baitLevel, questFishId, pondLuck),
    }));
    setSwarm(list);
    swarmRef.current = list;
  };

  const startNewCast = () => {
    if (save.basket.length >= capacity) return;
    const nextFish = rollFishForLevel(save.level, save.baitLevel, questFishId, pondLuck);
    setTargetFish(nextFish);
    fishRef.current = nextFish;
    setProgress(0);
    progressRef.current = 0;
    setTension(15);
    tensionRef.current = 15;
    setFishSurge(false);
    surgeRef.current = false;
    setLastCaught([]);
    setNetDropped(false);
    setJigY(30);
    jigYRef.current = 30;
    setBandY(62);
    bandYRef.current = 62;

    if (style === 'CAST_NET') {
      spawnSwarm();
      setStage('REELING');
    } else if (style === 'DEEP_JIG') {
      setStage('REELING');
    } else {
      setStage('WAITING');
    }
    soundFX.playSplash();
  };

  useEffect(() => {
    startNewCast();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Waiting -> Bite timer for classic BOBBER_REEL
  useEffect(() => {
    if (style !== 'BOBBER_REEL' || stage !== 'WAITING') return;
    const baseMs = inFrenzy ? 1100 : 2100;
    const waitMs = Math.max(700, baseMs - save.baitLevel * 140);
    const t = window.setTimeout(() => {
      setStage('BITING');
      soundFX.playBiteAlert();
    }, waitMs);
    return () => window.clearTimeout(t);
  }, [inFrenzy, save.baitLevel, stage, style]);

  // Unified physics & animation loop for all 3 fishing styles
  useEffect(() => {
    let raf = 0;
    let lastTime = performance.now();
    let surgeTimer = 0;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      setSwimOffset((prev) => prev + dt * 2.2);

      if (stageRef.current === 'REELING') {
        if (style === 'BOBBER_REEL') {
          const fish = fishRef.current;
          const rodPower = 1 + (save.rodLevel - 1) * 0.22;
          const holding = holdingRef.current;

          if (fish.multiStage || save.level >= 36) {
            surgeTimer += dt;
            if (surgeTimer > 1.35) {
              surgeTimer = 0;
              const nextSurge = !surgeRef.current && Math.random() < 0.6;
              surgeRef.current = nextSurge;
              setFishSurge(nextSurge);
            }
          }

          const surgeFactor = surgeRef.current ? 1.55 : 1.0;
          const tensionRise =
            (32 * fish.pullStrength * levelCfg.tensionDifficulty * surgeFactor) / rodPower;
          const tensionCool = 36 * (1 + (save.rodLevel - 1) * 0.1);

          if (holding) {
            tensionRef.current = Math.min(100, tensionRef.current + tensionRise * dt);
            const reelSpeed = (40 * rodPower) / (0.85 + fish.pullStrength * 0.35);
            progressRef.current = Math.min(100, progressRef.current + reelSpeed * dt);
          } else {
            tensionRef.current = Math.max(5, tensionRef.current - tensionCool * dt);
            const slipSpeed = 10 * fish.speed * 0.65;
            progressRef.current = Math.max(0, progressRef.current - slipSpeed * dt);
          }

          setTension(Math.round(tensionRef.current));
          setProgress(Math.round(progressRef.current));

          if (tensionRef.current >= 100) {
            holdingRef.current = false;
            soundFX.playWarning();
            setStage('SNAPPED');
          } else if (progressRef.current >= 100) {
            holdingRef.current = false;
            const caught = buildCaughtFish(fish);
            setLastCaught([caught]);
            soundFX.playCatchSuccess();
            setStage('CAUGHT');
            onCatchFish(caught);
          }
        } else if (style === 'CAST_NET') {
          if (netMoveDirRef.current !== 0) {
            const nextX = Math.max(14, Math.min(86, netXRef.current + netMoveDirRef.current * 64 * dt));
            netXRef.current = nextX;
            setNetX(nextX);
          }
          const updated = swarmRef.current.map((sf) => {
            let nx = sf.x + sf.vx * dt;
            let nvx = sf.vx;
            if (nx < 8) {
              nx = 8;
              nvx = Math.abs(nvx);
            } else if (nx > 92) {
              nx = 92;
              nvx = -Math.abs(nvx);
            }
            return { ...sf, x: nx, vx: nvx };
          });
          swarmRef.current = updated;
          setSwarm(updated);
        } else if (style === 'DEEP_JIG') {
          const rodPower = 1 + (save.rodLevel - 1) * 0.18;
          const speed = 44 * rodPower;
          if (holdingRef.current) {
            jigYRef.current = Math.max(18, jigYRef.current - speed * dt);
          } else {
            jigYRef.current = Math.min(88, jigYRef.current + 36 * dt);
          }
          const fish = fishRef.current;
          const timeSec = now / 1000;
          const targetBand = 54 + Math.sin(timeSec * (1.2 + fish.speed * 0.35)) * 24;
          bandYRef.current = targetBand;
          setJigY(jigYRef.current);
          setBandY(targetBand);

          const inBand = Math.abs(jigYRef.current - targetBand) < 12;
          if (inBand) {
            progressRef.current = Math.min(100, progressRef.current + (38 + save.baitLevel * 3) * dt);
          } else {
            progressRef.current = Math.max(0, progressRef.current - 12 * dt);
          }
          setProgress(Math.round(progressRef.current));

          if (progressRef.current >= 100) {
            holdingRef.current = false;
            const caught = buildCaughtFish(fish);
            setLastCaught([caught]);
            soundFX.playCatchSuccess();
            setStage('CAUGHT');
            onCatchFish(caught);
          }
        }
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [levelCfg.fishSpeedMultiplier, levelCfg.tensionDifficulty, save.baitLevel, save.level, save.rodLevel, style]);

  const throwCastNet = () => {
    if (stageRef.current !== 'REELING' || style !== 'CAST_NET' || netDropped) return;
    setNetDropped(true);
    const hitFish = swarmRef.current.filter((sf) => Math.abs(sf.x - netXRef.current) < 16);
    const spaceLeft = Math.max(0, capacity - save.basket.length);
    const scooped = hitFish.slice(0, spaceLeft);

    if (scooped.length > 0) {
      const caughtList = scooped.map((sf) => buildCaughtFish(sf.species));
      setLastCaught(caughtList);
      soundFX.playCatchSuccess();
      setStage('CAUGHT');
      caughtList.forEach((c) => onCatchFish(c));
    } else {
      soundFX.playWarning();
      setStage('SNAPPED');
    }
  };

  // Keyboard support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (style === 'CAST_NET') {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') netMoveDirRef.current = -1;
        if (e.code === 'ArrowRight' || e.code === 'KeyD') netMoveDirRef.current = 1;
      }
      if (e.code !== 'Space') return;
      e.preventDefault();
      if (stageRef.current === 'BITING') {
        progressRef.current = 20;
        setProgress(20);
        setStage('REELING');
        holdingRef.current = true;
      } else if (stageRef.current === 'REELING') {
        if (style === 'CAST_NET') throwCastNet();
        else holdingRef.current = true;
      } else if (stageRef.current === 'CAUGHT' || stageRef.current === 'SNAPPED') {
        if (save.basket.length < capacity) startNewCast();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') holdingRef.current = false;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'ArrowRight' || e.code === 'KeyD') {
        netMoveDirRef.current = 0;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [capacity, save.basket.length, style]);

  const handleReelPress = () => {
    if (stage === 'BITING') {
      progressRef.current = 20;
      setProgress(20);
      setStage('REELING');
      holdingRef.current = true;
    } else if (stage === 'REELING') {
      holdingRef.current = true;
    }
  };

  const handleReelRelease = () => {
    holdingRef.current = false;
  };

  const fishY =
    style === 'DEEP_JIG'
      ? bandY
      : stage === 'REELING'
        ? 72 - (progress / 100) * 52
        : stage === 'CAUGHT'
          ? 14
          : 66 + Math.sin(swimOffset) * 5;
  const fishX =
    stage === 'WAITING'
      ? 78 - ((swimOffset * 18) % 30)
      : stage === 'BITING'
        ? 52
        : 50 + Math.sin(swimOffset * 3.5) * (fishSurge ? 8 : 3);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(15, 23, 42, 0.75)' }}>
      <div className="w-full max-w-lg rounded-2xl bg-slate-900 text-white border border-slate-700 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-slate-800 border-b border-slate-700">
          <div className="flex items-center gap-2.5">
            {style === 'CAST_NET' ? (
              <Target className="w-5 h-5 text-amber-400" />
            ) : style === 'DEEP_JIG' ? (
              <Layers className="w-5 h-5 text-emerald-400" />
            ) : (
              <Fish className="w-5 h-5 text-cyan-400" />
            )}
            <div>
              <h2 className="font-display text-lg font-bold leading-tight">
                {style === 'CAST_NET'
                  ? 'Cast-Net Swarm Scoop'
                  : style === 'DEEP_JIG'
                    ? 'Deep-Sea Depth Jigging'
                    : 'Rod & Bobber Fishing'}
              </h2>
              <p className="text-xs text-slate-300 font-mono-num">
                Basket {save.basket.length}/{capacity} · Rod Lv.{save.rodLevel} · Bait Lv.{save.baitLevel}
                {inDynamicEvent ? ' · Rare Tuna Event 2x!' : inFrenzy ? ' · Golden Frenzy +25%!' : ''}
              </p>
            </div>
          </div>
          <button
            onClick={onReturnToBoat}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Anchor className="w-3.5 h-3.5" />
            Lift Anchor
          </button>
        </div>

        {/* Underwater Cross-Section Scene */}
        <div
          className={`relative h-64 w-full overflow-hidden ${
            levelCfg.weather === 'Bioluminescent Night'
              ? 'bg-gradient-to-b from-slate-900 via-indigo-950 to-slate-950'
              : 'bg-gradient-to-b from-sky-300 via-cyan-600 to-blue-950'
          }`}
        >
          <div
            className={`absolute top-0 inset-x-0 h-14 border-b-4 ${
              levelCfg.weather === 'Bioluminescent Night'
                ? 'bg-slate-900/95 border-cyan-400/60'
                : 'bg-sky-200/95 border-cyan-300'
            }`}
          />

          {/* CAST_NET visual */}
          {style === 'CAST_NET' && (
            <>
              {/* Target Net Drop Column */}
              <div
                className="absolute top-14 bottom-2 -translate-x-1/2 border-2 border-dashed border-amber-300/90 rounded-lg pointer-events-none"
                style={{
                  left: `${netX}%`,
                  width: '28%',
                  backgroundColor: netDropped ? 'rgba(251, 191, 36, 0.32)' : 'rgba(251, 191, 36, 0.12)',
                }}
              >
                <div className="text-[10px] font-bold text-amber-200 text-center mt-1">NET ZONE</div>
              </div>
              {swarm.map((sf) => (
                <div
                  key={sf.id}
                  className="absolute -translate-x-1/2 -translate-y-1/2"
                  style={{ left: `${sf.x}%`, top: `${sf.y}%` }}
                >
                  <div
                    className="flex items-center gap-1 px-2 py-0.5 rounded-md shadow border border-white/30"
                    style={{ backgroundColor: sf.species.color }}
                  >
                    <Fish className="w-4 h-4 text-slate-900" />
                    <span className="text-[10px] font-bold text-slate-900 whitespace-nowrap">
                      {sf.species.name}
                    </span>
                  </div>
                </div>
              ))}
            </>
          )}

          {/* DEEP_JIG visual */}
          {style === 'DEEP_JIG' && (
            <>
              {/* Moving Fish Target Depth Band */}
              <div
                className="absolute inset-x-6 -translate-y-1/2 h-14 rounded-xl border-2 border-emerald-300/90 pointer-events-none flex items-center justify-end pr-3"
                style={{ top: `${bandY}%`, backgroundColor: 'rgba(16, 185, 129, 0.22)' }}
              >
                <span className="text-[11px] font-bold text-emerald-200">
                  Target Depth: {targetFish.name}
                </span>
              </div>
              {/* Player Jig Lure */}
              <div
                className="absolute left-1/2 -translate-x-1/2 w-0.5 bg-white/80"
                style={{ top: '52px', height: `${Math.max(18, (jigY / 100) * 230 - 52)}px` }}
              />
              <div
                className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 rounded-full bg-amber-400 border-2 border-white text-slate-950 font-bold text-[11px] shadow-md"
                style={{ top: `${jigY}%` }}
              >
                JIG LURE
              </div>
            </>
          )}

          {/* BOBBER_REEL visual */}
          {style === 'BOBBER_REEL' && (
            <>
              <div
                className="absolute left-1/2 -translate-x-1/2 w-5 h-5 rounded-full border-2 border-white shadow"
                style={{
                  top: stage === 'BITING' ? '50px' : '45px',
                  background: 'linear-gradient(to bottom, #ef4444 50%, #ffffff 50%)',
                }}
              />
              <div
                className="absolute left-1/2 -translate-x-1/2 w-0.5 bg-white/85"
                style={{ top: '52px', height: `${Math.max(24, fishY * 2.1)}px` }}
              />
              <div
                className="absolute left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-amber-400 border-2 border-amber-100"
                style={{ top: `${52 + Math.max(24, fishY * 2.1)}px` }}
              />
              <div
                className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-75"
                style={{ left: `${fishX}%`, top: `${fishY}%` }}
              >
                <div
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg shadow-md border border-white/30"
                  style={{ backgroundColor: targetFish.color }}
                >
                  <Fish className="w-6 h-6 text-slate-900" />
                  <span className="text-xs font-bold text-slate-900 whitespace-nowrap">{targetFish.name}</span>
                </div>
              </div>
            </>
          )}

          {/* Stage Banner */}
          <div className="absolute top-3 left-4 right-4 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800 bg-white/85 px-2.5 py-1 rounded-md">
              {style === 'CAST_NET'
                ? 'Aim net & drop over multiple fish!'
                : `${targetFish.rarity} · Est. $${targetFish.baseValue}`}
            </span>
            {stage === 'BITING' && (
              <span className="px-3 py-1 rounded-md bg-amber-400 text-slate-950 font-display font-bold text-sm shadow">
                BITE! HOLD REEL NOW!
              </span>
            )}
            {fishSurge && stage === 'REELING' && style === 'BOBBER_REEL' && (
              <span className="px-3 py-1 rounded-md bg-rose-500 text-white font-display font-bold text-xs shadow">
                FISH SURGING! EASE OFF!
              </span>
            )}
          </div>

          {/* Caught / Missed Overlay */}
          {stage === 'CAUGHT' && lastCaught.length > 0 && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 p-4 text-center">
              <Sparkles className="w-9 h-9 text-amber-400 mb-1" />
              <div className="font-display text-2xl font-bold text-amber-300">
                {lastCaught.length > 1
                  ? `Multi-Catch! ${lastCaught.length} Fish Scooped!`
                  : `Caught ${lastCaught[0].name}!`}
              </div>
              <p className="text-sm text-slate-200 mt-1 font-mono-num">
                Total Value ${lastCaught.reduce((s, f) => s + f.value, 0)}
              </p>
            </div>
          )}

          {stage === 'SNAPPED' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 p-4 text-center">
              <X className="w-9 h-9 text-rose-400 mb-1" />
              <div className="font-display text-xl font-bold text-rose-300">
                {style === 'CAST_NET' ? 'Empty Cast Net!' : 'Line Snapped!'}
              </div>
              <p className="text-xs text-slate-300 mt-1">
                {style === 'CAST_NET'
                  ? 'Wait until fish swim inside the dashed Amber Net Zone before dropping.'
                  : 'Release the reel button when line tension turns red.'}
              </p>
            </div>
          )}
        </div>

        {/* Meters & Controls */}
        <div className="p-5 space-y-4">
          {style !== 'CAST_NET' && (
            <div className={`grid ${style === 'BOBBER_REEL' ? 'grid-cols-2' : 'grid-cols-1'} gap-4`}>
              <div>
                <div className="flex justify-between text-xs font-medium text-slate-300 mb-1">
                  <span>{style === 'DEEP_JIG' ? 'Lure Bite Attraction' : 'Reel Progress'}</span>
                  <span className="font-mono-num">{progress}%</span>
                </div>
                <div className="h-3 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
                  <div className="h-full bg-emerald-400 transition-all duration-75" style={{ width: `${progress}%` }} />
                </div>
              </div>
              {style === 'BOBBER_REEL' && (
                <div>
                  <div className="flex justify-between text-xs font-medium text-slate-300 mb-1">
                    <span>Line Tension</span>
                    <span className={`font-mono-num ${tension > 75 ? 'text-rose-400 font-bold' : ''}`}>
                      {tension}%
                    </span>
                  </div>
                  <div className="h-3 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
                    <div
                      className={`h-full transition-all duration-75 ${
                        tension > 78 ? 'bg-rose-500' : tension > 52 ? 'bg-amber-400' : 'bg-cyan-400'
                      }`}
                      style={{ width: `${tension}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center gap-2.5">
            {(stage === 'WAITING' || stage === 'BITING' || stage === 'REELING') && style === 'CAST_NET' && (
              <>
                <button
                  onPointerDown={() => {
                    netMoveDirRef.current = -1;
                  }}
                  onPointerUp={() => {
                    netMoveDirRef.current = 0;
                  }}
                  onPointerLeave={() => {
                    netMoveDirRef.current = 0;
                  }}
                  className="p-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white"
                  aria-label="Move Net Left"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={throwCastNet}
                  className="flex-1 py-3.5 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-base shadow-lg"
                >
                  DROP CAST NET! (Space)
                </button>
                <button
                  onPointerDown={() => {
                    netMoveDirRef.current = 1;
                  }}
                  onPointerUp={() => {
                    netMoveDirRef.current = 0;
                  }}
                  onPointerLeave={() => {
                    netMoveDirRef.current = 0;
                  }}
                  className="p-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white"
                  aria-label="Move Net Right"
                >
                  <ArrowRight className="w-5 h-5" />
                </button>
              </>
            )}

            {(stage === 'WAITING' || stage === 'BITING' || stage === 'REELING') && style !== 'CAST_NET' && (
              <button
                onPointerDown={handleReelPress}
                onPointerUp={handleReelRelease}
                onPointerLeave={handleReelRelease}
                onPointerCancel={handleReelRelease}
                disabled={stage === 'WAITING'}
                className={`flex-1 py-3.5 px-5 rounded-xl font-display font-bold text-base transition-transform active:scale-95 ${
                  stage === 'WAITING'
                    ? 'bg-slate-800 text-slate-400 cursor-wait'
                    : stage === 'BITING'
                      ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-lg'
                      : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-lg'
                }`}
              >
                {style === 'DEEP_JIG'
                  ? 'HOLD TO JIG UP · RELEASE TO SINK (Space)'
                  : stage === 'WAITING'
                    ? 'Waiting for Fish to Bite Bait...'
                    : stage === 'BITING'
                      ? 'HOOK FISH! (Hold Space or Press)'
                      : 'HOLD TO REEL (Release if Red)'}
              </button>
            )}

            {(stage === 'CAUGHT' || stage === 'SNAPPED') && (
              <>
                {!isFull ? (
                  <button
                    onClick={startNewCast}
                    className="flex-1 py-3.5 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-base transition-colors"
                  >
                    Cast Again ({save.basket.length}/{capacity})
                  </button>
                ) : (
                  <div className="flex-1 py-3 px-4 rounded-xl bg-amber-500/20 border border-amber-400 text-amber-200 text-sm font-semibold text-center">
                    Fish Basket Full! Return to Harbor.
                  </div>
                )}
                {save.basket.length > 0 && (
                  <button
                    onClick={onReturnToBoat}
                    className="py-3.5 px-5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-sm whitespace-nowrap"
                  >
                    Return to Harbor
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
