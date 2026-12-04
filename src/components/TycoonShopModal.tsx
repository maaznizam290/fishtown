import React, { useState } from 'react';
import {
  Building2,
  Car,
  Check,
  Code2,
  Copy,
  Fish,
  Home,
  Lock,
  Ship,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import {
  CAR_TIERS,
  COMMUNITY_DEFS,
  POND_DEFS,
  SHIP_TIERS,
  STORE_DEFS,
  WORKER_DEFS,
  getBaitUpgradeCost,
  getBasketCapacity,
  getBasketUpgradeCost,
  getCommunityPopulation,
  getCommunityUpgradeCost,
  getCrewActivityCounts,
  getPassiveIncomePerSec,
  getPondRareLuckBonus,
  getPondUpgradeCost,
  getRodUpgradeCost,
  getStoreUpgradeCost,
} from '../game/progression';
import { SaveState } from '../game/types';
import { UNITY_CSHARP_SCRIPTS } from '../game/unityScripts';

interface TycoonShopModalProps {
  save: SaveState;
  onClose: () => void;
  onUpgradeCar: (tier: number) => void;
  onUpgradeShip: (tier: number) => void;
  onUpgradeRod: () => void;
  onUpgradeBait: () => void;
  onUpgradeBasket: () => void;
  onHireWorker: (workerId: string) => void;
  onBuildStore: (storeId: string) => void;
  onBuildPond: (pondId: string) => void;
  onBuildCommunity: (buildingId: string) => void;
}

type ShopTab = 'fleet' | 'workers' | 'community' | 'stores' | 'unity';

export const TycoonShopModal: React.FC<TycoonShopModalProps> = ({
  save,
  onClose,
  onUpgradeCar,
  onUpgradeShip,
  onUpgradeRod,
  onUpgradeBait,
  onUpgradeBasket,
  onHireWorker,
  onBuildStore,
  onBuildPond,
  onBuildCommunity,
}) => {
  const [tab, setTab] = useState<ShopTab>('fleet');
  const [copiedFile, setCopiedFile] = useState<string | null>(null);

  const rodCost = getRodUpgradeCost(save.rodLevel);
  const baitCost = getBaitUpgradeCost(save.baitLevel);
  const basketCost = getBasketUpgradeCost(save.basketLevel);
  const passiveIncome = getPassiveIncomePerSec(save);
  const communityPop = getCommunityPopulation(save);
  const crewCounts = getCrewActivityCounts(save);
  const pondLuck = Math.round(getPondRareLuckBonus(save) * 100);

  const copyScript = (filename: string, code: string) => {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopiedFile(filename);
    window.setTimeout(() => setCopiedFile(null), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.72)' }}
    >
      <div className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-slate-50 border-b border-slate-200">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">FishTown Tycoon & Community Shop</h2>
            <p className="text-xs text-slate-600 font-mono-num">
              Cash ${save.cash.toLocaleString()} · Passive +${passiveIncome}/sec · Community {communityPop} Fishers · Pond Luck +{pondLuck}%
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200 transition-colors"
            aria-label="Close Tycoon Shop"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-2 px-6 py-3 bg-slate-100 border-b border-slate-200 overflow-x-auto">
          <button
            onClick={() => setTab('fleet')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
              tab === 'fleet' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Ship className="w-4 h-4" />
            Vehicles, Ships & Gear
          </button>
          <button
            onClick={() => setTab('workers')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
              tab === 'workers' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Users className="w-4 h-4" />
            Build Fishing Team
          </button>
          <button
            onClick={() => setTab('community')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
              tab === 'community' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Home className="w-4 h-4" />
            Ponds & Community
          </button>
          <button
            onClick={() => setTab('stores')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
              tab === 'stores' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Building2 className="w-4 h-4" />
            Build Fish Stores
          </button>
          <button
            onClick={() => setTab('unity')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
              tab === 'unity' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Code2 className="w-4 h-4" />
            Unity C# Scripts
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {tab === 'fleet' && (
            <>
              <div>
                <h3 className="font-display text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-sky-600" />
                  Fishing Gear & Boat Basket
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-slate-900">Fishing Rod Strength</div>
                      <div className="text-xs text-slate-600 mt-1">Level {save.rodLevel} · Reels faster & prevents snaps</div>
                    </div>
                    <button
                      onClick={onUpgradeRod}
                      disabled={save.cash < rodCost}
                      className="w-full py-2 px-3 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:bg-slate-300 disabled:text-slate-500 text-white text-xs font-bold font-mono-num"
                    >
                      Upgrade (${rodCost.toLocaleString()})
                    </button>
                  </div>

                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-slate-900">Bait & Prey Quality</div>
                      <div className="text-xs text-slate-600 mt-1">Level {save.baitLevel} · Faster bites & +12% catch value</div>
                    </div>
                    <button
                      onClick={onUpgradeBait}
                      disabled={save.cash < baitCost}
                      className="w-full py-2 px-3 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:bg-slate-300 disabled:text-slate-500 text-white text-xs font-bold font-mono-num"
                    >
                      Upgrade (${baitCost.toLocaleString()})
                    </button>
                  </div>

                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-slate-900">Boat Fish Basket</div>
                      <div className="text-xs text-slate-600 mt-1">Level {save.basketLevel} · Holds {getBasketCapacity(save)} fish per trip</div>
                    </div>
                    <button
                      onClick={onUpgradeBasket}
                      disabled={save.cash < basketCost}
                      className="w-full py-2 px-3 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:bg-slate-300 disabled:text-slate-500 text-white text-xs font-bold font-mono-num"
                    >
                      Upgrade (${basketCost.toLocaleString()})
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-display text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
                  <Ship className="w-4 h-4 text-amber-600" />
                  Main Fishing Vessel Class
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {SHIP_TIERS.map((ship) => {
                    const owned = save.shipTier >= ship.tier;
                    const isNext = save.shipTier + 1 === ship.tier;
                    const levelMet = save.level >= ship.minLevel;
                    return (
                      <div
                        key={ship.tier}
                        className={`p-4 rounded-xl border flex items-center justify-between gap-4 ${
                          owned ? 'border-emerald-300 bg-emerald-50/60' : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div>
                          <div className="font-bold text-sm text-slate-900">{ship.name}</div>
                          <div className="text-xs text-slate-600 mt-0.5">{ship.description}</div>
                          <div className="text-xs text-slate-500 mt-1 font-mono-num">
                            Speed {ship.speed} kt · Basket +{ship.basketBonus} · Fuel {ship.fuelMax} · Lv.{ship.minLevel}+
                          </div>
                        </div>
                        {owned ? (
                          <span className="flex items-center gap-1 text-xs font-bold text-emerald-700 shrink-0">
                            <Check className="w-4 h-4" /> Owned
                          </span>
                        ) : (
                          <button
                            onClick={() => onUpgradeShip(ship.tier)}
                            disabled={!isNext || !levelMet || save.cash < ship.cost}
                            className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-200 disabled:text-slate-500 text-slate-950 text-xs font-bold font-mono-num shrink-0"
                          >
                            {!levelMet ? (
                              <span className="flex items-center gap-1"><Lock className="w-3.5 h-3.5" /> Lv.{ship.minLevel}</span>
                            ) : !isNext ? (
                              'Previous Req.'
                            ) : (
                              `Buy $${ship.cost.toLocaleString()}`
                            )}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="font-display text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
                  <Car className="w-4 h-4 text-orange-600" />
                  Commute Vehicles
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {CAR_TIERS.map((car) => {
                    const owned = save.carTier >= car.tier;
                    const isNext = save.carTier + 1 === car.tier;
                    return (
                      <div
                        key={car.tier}
                        className={`p-4 rounded-xl border flex items-center justify-between gap-4 ${
                          owned ? 'border-emerald-300 bg-emerald-50/60' : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div>
                          <div className="font-bold text-sm text-slate-900">{car.name}</div>
                          <div className="text-xs text-slate-600 mt-0.5">{car.description}</div>
                        </div>
                        {owned ? (
                          <span className="flex items-center gap-1 text-xs font-bold text-emerald-700 shrink-0">
                            <Check className="w-4 h-4" /> Owned
                          </span>
                        ) : (
                          <button
                            onClick={() => onUpgradeCar(car.tier)}
                            disabled={!isNext || save.cash < car.cost}
                            className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-500 text-white text-xs font-bold font-mono-num shrink-0"
                          >
                            {isNext ? `Buy $${car.cost.toLocaleString()}` : 'Previous Req.'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === 'workers' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
                <span>
                  Working Crew Roles: <strong className="text-sky-800">{crewCounts.catchers} Fishers Catching</strong> (Pier &amp; Boats) ·{' '}
                  <strong className="text-emerald-700">{crewCounts.counters} Counter Clerks</strong> selling at Fish Market &amp; Stores
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {WORKER_DEFS.map((w) => {
                const count = save.hiredWorkers[w.id] || 0;
                const cost = Math.round(w.cost * Math.pow(1.45, count));
                const unlocked = save.level >= w.minLevel;
                return (
                  <div key={w.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-slate-900">{w.name}</span>
                        <span className="text-xs font-mono-num font-bold text-sky-700">Team Size: {count}</span>
                      </div>
                      <div className="text-xs text-slate-600 mt-1">{w.role}</div>
                      <div className="text-xs text-emerald-700 font-semibold mt-1.5 font-mono-num">
                        +${w.incomePerSec}/sec passive team income · Unlocks Lv.{w.minLevel}
                      </div>
                    </div>
                    <button
                      onClick={() => onHireWorker(w.id)}
                      disabled={!unlocked || save.cash < cost}
                      className="w-full py-2.5 px-4 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:bg-slate-300 disabled:text-slate-500 text-white text-xs font-bold font-mono-num"
                    >
                      {!unlocked ? `Unlocks at Level ${w.minLevel}` : `Recruit to Team ($${cost.toLocaleString()})`}
                    </button>
                  </div>
                );
              })}
              </div>
            </div>
          )}

          {tab === 'community' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
                  <Fish className="w-4 h-4 text-cyan-600" />
                  Coastal Fish Hatchery Ponds (Visible on Shoreline)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {POND_DEFS.map((pond) => {
                    const lvl = save.builtPonds[pond.id] || 0;
                    const cost = getPondUpgradeCost(pond, lvl);
                    const unlocked = save.level >= pond.minLevel;
                    return (
                      <div
                        key={pond.id}
                        className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                          lvl > 0 ? 'border-cyan-300 bg-cyan-50/50' : 'border-slate-200 bg-slate-50'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-sm text-slate-900">{pond.name}</span>
                            <span className="text-xs font-mono-num font-bold text-cyan-700">
                              {lvl === 0 ? 'Unbuilt' : `Lv.${lvl}`}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 mt-1">{pond.description}</p>
                        </div>
                        <button
                          onClick={() => onBuildPond(pond.id)}
                          disabled={!unlocked || save.cash < cost}
                          className="w-full py-2.5 px-4 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-300 disabled:text-slate-500 text-white text-xs font-bold font-mono-num"
                        >
                          {!unlocked
                            ? `Unlocks Lv.${pond.minLevel}`
                            : lvl === 0
                              ? `Build Fish Pond ($${cost.toLocaleString()})`
                              : `Expand Pond ($${cost.toLocaleString()})`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="font-display text-base font-bold text-slate-900 mb-2 flex items-center gap-2">
                  <Home className="w-4 h-4 text-orange-600" />
                  Fisherman Community Village
                </h3>
                <p className="text-xs text-slate-600 mb-3">
                  Building your community deploys active NPC workers automatically: <strong>{crewCounts.catchers} Catcher(s)</strong> (catching fish from the pier &amp; skiffs) and{' '}
                  <strong>{crewCounts.counters} Counter Clerk(s)</strong> (tending counters &amp; selling catches).
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {COMMUNITY_DEFS.map((comm) => {
                    const lvl = save.builtCommunity[comm.id] || 0;
                    const cost = getCommunityUpgradeCost(comm, lvl);
                    const unlocked = save.level >= comm.minLevel;
                    return (
                      <div
                        key={comm.id}
                        className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                          lvl > 0 ? 'border-orange-300 bg-orange-50/50' : 'border-slate-200 bg-slate-50'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-sm text-slate-900">{comm.name}</span>
                            <span className="text-xs font-mono-num font-bold text-orange-700">
                              {lvl === 0 ? 'Empty Lot' : `Tier ${lvl}`}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 mt-1">{comm.description}</p>
                          <div className="text-xs text-emerald-700 font-semibold mt-1.5 font-mono-num">
                            +{comm.communityMembersGain} Fishers · +${comm.passivePerSec}/sec · Lv.{comm.minLevel}+
                          </div>
                        </div>
                        <button
                          onClick={() => onBuildCommunity(comm.id)}
                          disabled={!unlocked || save.cash < cost}
                          className="w-full py-2.5 px-4 rounded-lg bg-orange-500 hover:bg-orange-400 disabled:bg-slate-300 disabled:text-slate-500 text-slate-950 text-xs font-bold font-mono-num"
                        >
                          {!unlocked
                            ? `Unlocks Lv.${comm.minLevel}`
                            : lvl === 0
                              ? `Build Community ($${cost.toLocaleString()})`
                              : `Upgrade Tier ${lvl + 1} ($${cost.toLocaleString()})`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'stores' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-slate-700">
                Construct Fish Stores along the coastal boardwalk to <strong className="text-amber-800">sell your caught fish directly at each store (+15% bonus)</strong>, boost market prices, and grow the customer car line at the Takeaway Cash Counter.
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {STORE_DEFS.map((store) => {
                const lvl = save.builtStores[store.id] || 0;
                const cost = getStoreUpgradeCost(store, lvl);
                const unlocked = save.level >= store.minLevel;
                return (
                  <div
                    key={store.id}
                    className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                      lvl > 0 ? 'border-emerald-300 bg-emerald-50/50' : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-slate-900">{store.name}</span>
                        <span className="text-xs font-mono-num font-bold text-amber-700">
                          {lvl === 0 ? 'Not Built' : `Tier ${lvl}`}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 mt-1">{store.description}</div>
                      <div className="text-xs text-emerald-700 font-semibold mt-1.5 font-mono-num">
                        +{Math.round(store.incomeMultiplierBonus * 100)}% market price · +${store.passivePerSec}/sec · Lv.{store.minLevel}+
                      </div>
                    </div>
                    <button
                      onClick={() => onBuildStore(store.id)}
                      disabled={!unlocked || save.cash < cost}
                      className="w-full py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-300 disabled:text-slate-500 text-slate-950 text-xs font-bold font-mono-num"
                    >
                      {!unlocked
                        ? `Unlocks at Level ${store.minLevel}`
                        : lvl === 0
                          ? `Build Store ($${cost.toLocaleString()})`
                          : `Upgrade to Tier ${lvl + 1} ($${cost.toLocaleString()})`}
                    </button>
                  </div>
                );
              })}
              </div>
            </div>
          )}

          {tab === 'unity' && (
            <div className="space-y-4">
              <p className="text-sm text-slate-600">
                Drop these complete C# scripts into Unity and assign your imported Asset Store <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">.fbx</code> prefabs directly in the Inspector arrays.
              </p>
              {UNITY_CSHARP_SCRIPTS.map((script) => (
                <div key={script.filename} className="rounded-xl border border-slate-200 overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900 text-white">
                    <span className="text-xs font-mono font-semibold">{script.title}</span>
                    <button
                      onClick={() => copyScript(script.filename, script.code)}
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-700 hover:bg-slate-600 text-xs font-medium"
                    >
                      {copiedFile === script.filename ? (
                        <><Check className="w-3.5 h-3.5 text-emerald-400" /> Copied</>
                      ) : (
                        <><Copy className="w-3.5 h-3.5" /> Copy C#</>
                      )}
                    </button>
                  </div>
                  <pre className="p-4 text-xs bg-slate-950 text-slate-200 overflow-x-auto max-h-60 font-mono leading-relaxed">
                    {script.code}
                  </pre>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
