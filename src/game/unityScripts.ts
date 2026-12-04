export interface UnityScriptEntry {
  filename: string;
  title: string;
  code: string;
}

export const UNITY_CSHARP_SCRIPTS: UnityScriptEntry[] = [
  {
    filename: 'PlayerStateMachine.cs',
    title: 'PlayerStateMachine.cs — Sequential Loop, Store/Counter Selling & Prefab Slots',
    code: `using UnityEngine;
using UnityEngine.Events;

namespace FishTown
{
    public enum PlayerLoopState
    {
        HomeOnFoot,
        DrivingCar,
        PierGearPickup,
        HarborBoatRide,
        SailingMainShip,
        FishingMinigame,
        ReturningToHarbor,
        DeliveringToMarket
    }

    public class PlayerStateMachine : MonoBehaviour
    {
        [Header("Core References")]
        [SerializeField] private Transform playerCharacter;
        [SerializeField] private FloatingJoystick mobileJoystick;
        [SerializeField] private Transform homeSpawnPoint;
        [SerializeField] private Transform pierParkingZone;
        [SerializeField] private Transform pierGearShed;
        [SerializeField] private Transform harborBoatDock;
        [SerializeField] private Transform mainShipMooring;
        [SerializeField] private Transform fishMarketZone;
        [SerializeField] private Transform takeawayCashCounterZone;

        [Header("System Links")]
        [SerializeField] private TycoonUpgradeManager upgradeManager;
        [SerializeField] private StoreBuilder storeBuilder;
        [SerializeField] private LevelProgressionEngine progressionEngine;

        [Header("Inspector Drag-and-Drop Prefabs (Asset Store .fbx)")]
        [SerializeField] public GameObject[] carTierPrefabs;       // Low Poly Free Vehicles Pack / 4 Low Poly Toon Cars
        [SerializeField] public GameObject[] harborBoatPrefabs;    // Kenney Watercraft Kit / Boats Pack
        [SerializeField] public GameObject[] mainShipPrefabs;      // Wooden Skiff -> Trawler -> Yacht -> Mini Luxury Ship -> Cruise Liner

        [Header("Movement Tuning")]
        [SerializeField] private float walkSpeed = 6.5f;
        [SerializeField] private float turnSmoothSpeed = 10f;

        public PlayerLoopState CurrentState { get; private set; } = PlayerLoopState.HomeOnFoot;
        public UnityEvent<PlayerLoopState> onStateChanged;

        private GameObject activeCarInstance;
        private GameObject activeHarborBoat;
        private GameObject activeMainShip;
        private int activeCarTier;
        private int activeShipTier;

        private void Start()
        {
            var save = SaveSystem.Load();
            ApplyVehiclePrefabs(save.carTier, save.shipTier);
            if (playerCharacter != null && homeSpawnPoint != null)
                playerCharacter.position = homeSpawnPoint.position;
            TransitionTo(PlayerLoopState.HomeOnFoot);
        }

        public void ApplyVehiclePrefabs(int carTier, int shipTier)
        {
            if (carTierPrefabs != null && carTierPrefabs.Length > 0)
            {
                activeCarTier = Mathf.Clamp(carTier, 0, carTierPrefabs.Length - 1);
                Vector3 carPos = activeCarInstance != null
                    ? activeCarInstance.transform.position
                    : (homeSpawnPoint != null ? homeSpawnPoint.position + Vector3.right * 4f : Vector3.zero);
                Quaternion carRot = activeCarInstance != null ? activeCarInstance.transform.rotation : Quaternion.identity;
                if (activeCarInstance != null) Destroy(activeCarInstance);
                if (carTierPrefabs[activeCarTier] != null)
                    activeCarInstance = Instantiate(carTierPrefabs[activeCarTier], carPos, carRot);
            }

            if (activeHarborBoat == null && harborBoatPrefabs != null && harborBoatPrefabs.Length > 0 && harborBoatPrefabs[0] != null)
            {
                Vector3 dockPos = harborBoatDock != null ? harborBoatDock.position : Vector3.zero;
                activeHarborBoat = Instantiate(harborBoatPrefabs[0], dockPos, Quaternion.identity);
            }

            if (mainShipPrefabs != null && mainShipPrefabs.Length > 0)
            {
                activeShipTier = Mathf.Clamp(shipTier, 0, mainShipPrefabs.Length - 1);
                Vector3 shipPos = activeMainShip != null
                    ? activeMainShip.transform.position
                    : (mainShipMooring != null ? mainShipMooring.position : Vector3.forward * 25f);
                Quaternion shipRot = activeMainShip != null ? activeMainShip.transform.rotation : Quaternion.identity;
                if (activeMainShip != null) Destroy(activeMainShip);
                if (mainShipPrefabs[activeShipTier] != null)
                    activeMainShip = Instantiate(mainShipPrefabs[activeShipTier], shipPos, shipRot);
            }
        }

        private void Update()
        {
            if (Time.timeScale <= 0f) return;

            Vector2 input = GetMovementInput();
            Vector3 moveDir = new Vector3(input.x, 0f, input.y);

            switch (CurrentState)
            {
                case PlayerLoopState.HomeOnFoot:
                case PlayerLoopState.PierGearPickup:
                case PlayerLoopState.DeliveringToMarket:
                    MoveTransform(playerCharacter, moveDir, walkSpeed);
                    break;
                case PlayerLoopState.DrivingCar:
                    if (activeCarInstance != null)
                    {
                        MoveTransform(activeCarInstance.transform, moveDir, 15f + activeCarTier * 5f);
                        if (playerCharacter != null) playerCharacter.position = activeCarInstance.transform.position;
                    }
                    break;
                case PlayerLoopState.HarborBoatRide:
                    if (activeHarborBoat != null)
                    {
                        MoveTransform(activeHarborBoat.transform, moveDir, 10.5f);
                        if (playerCharacter != null) playerCharacter.position = activeHarborBoat.transform.position;
                    }
                    break;
                case PlayerLoopState.SailingMainShip:
                case PlayerLoopState.ReturningToHarbor:
                    if (activeMainShip != null)
                    {
                        MoveTransform(activeMainShip.transform, moveDir, 12f + activeShipTier * 3.8f);
                        if (playerCharacter != null) playerCharacter.position = activeMainShip.transform.position;
                    }
                    break;
            }
        }

        public void InteractAction()
        {
            if (playerCharacter == null) return;

            switch (CurrentState)
            {
                case PlayerLoopState.HomeOnFoot:
                    if (activeCarInstance != null && (playerCharacter.position - activeCarInstance.transform.position).sqrMagnitude < 20.25f)
                        TransitionTo(PlayerLoopState.DrivingCar);
                    break;
                case PlayerLoopState.DrivingCar:
                    if (activeCarInstance != null && pierParkingZone != null &&
                        (activeCarInstance.transform.position - pierParkingZone.position).sqrMagnitude < 25f)
                        TransitionTo(PlayerLoopState.PierGearPickup);
                    break;
                case PlayerLoopState.PierGearPickup:
                    if (pierGearShed != null && (playerCharacter.position - pierGearShed.position).sqrMagnitude < 16f)
                        TransitionTo(PlayerLoopState.HarborBoatRide);
                    break;
                case PlayerLoopState.HarborBoatRide:
                    if (activeHarborBoat != null && activeMainShip != null &&
                        (activeHarborBoat.transform.position - activeMainShip.transform.position).sqrMagnitude < 36f)
                        TransitionTo(PlayerLoopState.SailingMainShip);
                    break;
                case PlayerLoopState.SailingMainShip:
                    TransitionTo(PlayerLoopState.FishingMinigame);
                    break;
                case PlayerLoopState.FishingMinigame:
                    TransitionTo(PlayerLoopState.ReturningToHarbor);
                    break;
                case PlayerLoopState.ReturningToHarbor:
                    if (activeMainShip != null && mainShipMooring != null &&
                        (activeMainShip.transform.position - mainShipMooring.position).sqrMagnitude < 49f)
                        TransitionTo(PlayerLoopState.DeliveringToMarket);
                    break;
                case PlayerLoopState.DeliveringToMarket:
                    TrySellAtNearbyCounter();
                    break;
            }
        }

        private void TrySellAtNearbyCounter()
        {
            Vector3 pPos = playerCharacter.position;
            if (fishMarketZone != null && (pPos - fishMarketZone.position).sqrMagnitude < 25f)
            {
                CompleteSale(1.0f);
                return;
            }

            if (takeawayCashCounterZone != null && (pPos - takeawayCashCounterZone.position).sqrMagnitude < 23.04f)
            {
                CompleteSale(1.10f);
                return;
            }

            if (storeBuilder != null && storeBuilder.IsNearBuiltStoreCounter(pPos, 4.8f))
            {
                CompleteSale(1.15f);
            }
        }

        private void CompleteSale(float counterBonusMultiplier)
        {
            var save = SaveSystem.Load();
            double saleValue = Mathf.Max(25f, save.basketFishCount * (22f + save.baitLevel * 4f) * counterBonusMultiplier);
            save.basketFishCount = 0;
            SaveSystem.Save(save);

            if (upgradeManager != null)
                upgradeManager.AddCash(saleValue);

            if (progressionEngine != null)
                progressionEngine.EvaluateLevelProgress(save.levelCashEarned, save.levelFishCaught);

            TransitionTo(PlayerLoopState.PierGearPickup);
        }

        public void TransitionTo(PlayerLoopState nextState)
        {
            CurrentState = nextState;
            onStateChanged?.Invoke(nextState);
        }

        public Transform GetActiveShipTransform() => activeMainShip != null ? activeMainShip.transform : null;
        public Transform GetActiveCarTransform() => activeCarInstance != null ? activeCarInstance.transform : null;

        private Vector2 GetMovementInput()
        {
            float h = Input.GetAxisRaw("Horizontal");
            float v = Input.GetAxisRaw("Vertical");
            if (mobileJoystick != null && mobileJoystick.Direction.sqrMagnitude > 0.01f)
            {
                h = mobileJoystick.Horizontal;
                v = mobileJoystick.Vertical;
            }
            return Vector2.ClampMagnitude(new Vector2(h, v), 1f);
        }

        private void MoveTransform(Transform target, Vector3 dir, float speed)
        {
            if (target == null || dir.sqrMagnitude < 0.01f) return;
            target.position += dir * (speed * Time.deltaTime);
            Quaternion look = Quaternion.LookRotation(dir);
            target.rotation = Quaternion.Slerp(target.rotation, look, turnSmoothSpeed * Time.deltaTime);
        }
    }
}`,
  },
  {
    filename: 'TycoonUpgradeManager.cs',
    title: 'TycoonUpgradeManager.cs — Vehicles, Ships, Gear & Active Crew Workers',
    code: `using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Events;

namespace FishTown
{
    public class WorkerNpcAgent : MonoBehaviour
    {
        private Vector3 patrolStart;
        private Vector3 patrolEnd;
        private float speed;
        private float timer;
        private bool headingOut = true;
        private TycoonUpgradeManager manager;
        private float payout;

        public void Initialize(Vector3 start, Vector3 end, float moveSpeed, float catchPayout, TycoonUpgradeManager owner)
        {
            patrolStart = start;
            patrolEnd = end;
            speed = moveSpeed;
            payout = catchPayout;
            manager = owner;
        }

        private void Update()
        {
            if (Time.timeScale <= 0f) return;
            Vector3 target = headingOut ? patrolEnd : patrolStart;
            Vector3 delta = target - transform.position;
            delta.y = 0f;

            if (delta.sqrMagnitude < 1.2f)
            {
                timer += Time.deltaTime;
                if (timer >= 2.0f)
                {
                    timer = 0f;
                    if (!headingOut && manager != null)
                        manager.AddCash(payout);
                    headingOut = !headingOut;
                }
            }
            else
            {
                Vector3 dir = delta.normalized;
                transform.position += dir * (speed * Time.deltaTime);
                transform.rotation = Quaternion.Slerp(transform.rotation, Quaternion.LookRotation(dir), 8f * Time.deltaTime);
            }
        }
    }

    public class TycoonUpgradeManager : MonoBehaviour
    {
        [Header("Inspector Prefab Arrays")]
        [SerializeField] public GameObject[] carUpgradePrefabs;
        [SerializeField] public GameObject[] shipUpgradePrefabs;
        [SerializeField] public GameObject[] workerNpcPrefabs;
        [SerializeField] public Transform[] workerPatrolSpawns;
        [SerializeField] public Transform[] workerFishingZones;

        [Header("System Links")]
        [SerializeField] private PlayerStateMachine playerStateMachine;
        [SerializeField] private LevelProgressionEngine progressionEngine;

        public UnityEvent<double> onCashChanged;
        private readonly List<WorkerNpcAgent> activeWorkers = new List<WorkerNpcAgent>();
        private float passiveTimer;

        private void Start()
        {
            var save = SaveSystem.Load();
            for (int i = 0; i < save.hiredWorkerCount; i++)
                SpawnWorkerAgent(i);
        }

        private void Update()
        {
            float rate = CalculatePassiveIncomePerSecond();
            if (rate <= 0f) return;
            passiveTimer += Time.deltaTime;
            if (passiveTimer >= 1f)
            {
                passiveTimer -= 1f;
                AddCash(rate);
            }
        }

        public bool TryUpgradeCar(int nextTier, double cost)
        {
            var save = SaveSystem.Load();
            int maxTiers = playerStateMachine != null && playerStateMachine.carTierPrefabs != null
                ? playerStateMachine.carTierPrefabs.Length
                : (carUpgradePrefabs != null ? carUpgradePrefabs.Length : 0);

            if (save.cash < cost || nextTier <= save.carTier || nextTier >= maxTiers) return false;
            save.cash -= cost;
            save.carTier = nextTier;
            SaveSystem.Save(save);
            if (playerStateMachine != null) playerStateMachine.ApplyVehiclePrefabs(save.carTier, save.shipTier);
            onCashChanged?.Invoke(save.cash);
            return true;
        }

        public bool TryUpgradeShip(int nextTier, double cost, int requiredLevel)
        {
            var save = SaveSystem.Load();
            int maxTiers = playerStateMachine != null && playerStateMachine.mainShipPrefabs != null
                ? playerStateMachine.mainShipPrefabs.Length
                : (shipUpgradePrefabs != null ? shipUpgradePrefabs.Length : 0);

            if (save.cash < cost || save.level < requiredLevel || nextTier <= save.shipTier || nextTier >= maxTiers) return false;
            save.cash -= cost;
            save.shipTier = nextTier;
            SaveSystem.Save(save);
            if (playerStateMachine != null) playerStateMachine.ApplyVehiclePrefabs(save.carTier, save.shipTier);
            onCashChanged?.Invoke(save.cash);
            return true;
        }

        public bool TryHireWorker(int workerIndex, double cost, int requiredLevel)
        {
            var save = SaveSystem.Load();
            if (save.cash < cost || save.level < requiredLevel) return false;
            save.cash -= cost;
            save.hiredWorkerCount++;
            SaveSystem.Save(save);

            SpawnWorkerAgent(workerIndex);
            onCashChanged?.Invoke(save.cash);
            return true;
        }

        private void SpawnWorkerAgent(int index)
        {
            if (workerNpcPrefabs == null || workerNpcPrefabs.Length == 0) return;
            if (workerPatrolSpawns == null || workerPatrolSpawns.Length == 0) return;

            int prefabIdx = Mathf.Clamp(index % workerNpcPrefabs.Length, 0, workerNpcPrefabs.Length - 1);
            int spawnIdx = Mathf.Clamp(index % workerPatrolSpawns.Length, 0, workerPatrolSpawns.Length - 1);
            GameObject prefab = workerNpcPrefabs[prefabIdx];
            Transform spawn = workerPatrolSpawns[spawnIdx];
            if (prefab == null || spawn == null) return;

            Vector3 zonePos = (workerFishingZones != null && workerFishingZones.Length > 0 && workerFishingZones[spawnIdx % workerFishingZones.Length] != null)
                ? workerFishingZones[spawnIdx % workerFishingZones.Length].position
                : spawn.position + Vector3.forward * 28f;

            GameObject go = Instantiate(prefab, spawn.position, Quaternion.identity);
            var agent = go.GetComponent<WorkerNpcAgent>() ?? go.AddComponent<WorkerNpcAgent>();
            agent.Initialize(spawn.position, zonePos, 6.5f + (index % 3) * 1.1f, 16f + index * 4f, this);
            activeWorkers.Add(agent);
        }

        public void AddCash(double amount)
        {
            var save = SaveSystem.Load();
            save.cash += amount;
            save.levelCashEarned += amount;
            SaveSystem.Save(save);
            onCashChanged?.Invoke(save.cash);
            if (progressionEngine != null)
                progressionEngine.EvaluateLevelProgress(save.levelCashEarned, save.levelFishCaught);
        }

        public float CalculatePassiveIncomePerSecond()
        {
            var save = SaveSystem.Load();
            return save.hiredWorkerCount * 10f + save.builtStoreCount * 18f;
        }
    }
}`,
  },
  {
    filename: 'StoreBuilder.cs',
    title: 'StoreBuilder.cs — Early Fish Stores & Direct Counter Selling',
    code: `using UnityEngine;

namespace FishTown
{
    public class StoreBuilder : MonoBehaviour
    {
        [Header("Coastal Plot Anchors (Stall Lv2, Grill Lv10, Sushi Lv22, Cannery Lv38)")]
        [SerializeField] private Transform[] coastalPlotTransforms;
        [SerializeField] private Transform[] storeCounterSellPoints;

        [Header("KayKit / Kenney Building Prefabs")]
        [SerializeField] public GameObject[] storePrefabs;
        [SerializeField] public GameObject[] upgradedStorePrefabs;

        [Header("System Links")]
        [SerializeField] private TakeawayCounterQueue takeawayQueue;

        private GameObject[] spawnedStores;

        private void Start()
        {
            if (coastalPlotTransforms == null) return;
            spawnedStores = new GameObject[coastalPlotTransforms.Length];
            var save = SaveSystem.Load();
            for (int i = 0; i < save.storeLevels.Length && i < coastalPlotTransforms.Length; i++)
            {
                if (save.storeLevels[i] > 0)
                    SpawnOrUpgradeVisual(i, save.storeLevels[i]);
            }
            if (takeawayQueue != null)
                takeawayQueue.RefreshQueueSize(save.builtStoreCount);
        }

        public bool TryBuildOrUpgradeStore(int plotIndex, double cost, int requiredLevel)
        {
            var save = SaveSystem.Load();
            if (coastalPlotTransforms == null || plotIndex < 0 || plotIndex >= coastalPlotTransforms.Length) return false;
            if (save.cash < cost || save.level < requiredLevel) return false;

            save.cash -= cost;
            bool isNewStore = save.storeLevels[plotIndex] == 0;
            save.storeLevels[plotIndex]++;
            if (isNewStore) save.builtStoreCount++;
            SaveSystem.Save(save);

            SpawnOrUpgradeVisual(plotIndex, save.storeLevels[plotIndex]);
            if (takeawayQueue != null)
                takeawayQueue.RefreshQueueSize(save.builtStoreCount);
            return true;
        }

        public bool IsNearBuiltStoreCounter(Vector3 playerPos, float maxRadius)
        {
            var save = SaveSystem.Load();
            if (coastalPlotTransforms == null) return false;
            float rSq = maxRadius * maxRadius;

            for (int i = 0; i < coastalPlotTransforms.Length && i < save.storeLevels.Length; i++)
            {
                if (save.storeLevels[i] <= 0) continue;
                Vector3 counterPos = (storeCounterSellPoints != null && i < storeCounterSellPoints.Length && storeCounterSellPoints[i] != null)
                    ? storeCounterSellPoints[i].position
                    : coastalPlotTransforms[i].position + coastalPlotTransforms[i].forward * 3.5f;

                if ((playerPos - counterPos).sqrMagnitude <= rSq)
                    return true;
            }
            return false;
        }

        private void SpawnOrUpgradeVisual(int plotIndex, int storeLevel)
        {
            if (spawnedStores == null || coastalPlotTransforms[plotIndex] == null) return;
            if (spawnedStores[plotIndex] != null) Destroy(spawnedStores[plotIndex]);

            GameObject prefab = null;
            if (storeLevel > 1 && upgradedStorePrefabs != null && plotIndex < upgradedStorePrefabs.Length)
                prefab = upgradedStorePrefabs[plotIndex];
            else if (storePrefabs != null && storePrefabs.Length > 0)
                prefab = storePrefabs[Mathf.Min(plotIndex, storePrefabs.Length - 1)];

            if (prefab != null)
                spawnedStores[plotIndex] = Instantiate(prefab, coastalPlotTransforms[plotIndex].position, coastalPlotTransforms[plotIndex].rotation);
        }
    }
}`,
  },
  {
    filename: 'TakeawayCounterQueue.cs',
    title: 'TakeawayCounterQueue.cs — Customer Takeaway Car Line & Cash Counter',
    code: `using System.Collections.Generic;
using UnityEngine;

namespace FishTown
{
    public class TakeawayCounterQueue : MonoBehaviour
    {
        [Header("Takeaway Cash Counter Setup")]
        [SerializeField] private Transform laneEntryPoint;
        [SerializeField] private Transform cashCounterWindowPoint;
        [SerializeField] private Transform laneExitPoint;
        [SerializeField] private GameObject[] customerCarPrefabs;
        [SerializeField] private Animator cashierNpcAnimator;
        [SerializeField] private TycoonUpgradeManager upgradeManager;

        [Header("Queue Tuning")]
        [SerializeField] private float carSpacing = 6.8f;
        [SerializeField] private float carSpeed = 6.5f;
        [SerializeField] private float serviceDuration = 2.2f;

        private enum CarQueueState { Queueing, ServingAtCounter, Exiting }

        private class QueuedCar
        {
            public GameObject instance;
            public Transform fishBoxProp;
            public CarQueueState state;
            public float progressX;
            public float waitTimer;
        }

        private readonly List<QueuedCar> cars = new List<QueuedCar>();

        private void Start()
        {
            var save = SaveSystem.Load();
            RefreshQueueSize(save.builtStoreCount);
        }

        public void RefreshQueueSize(int builtStoreCount)
        {
            int targetCount = Mathf.Clamp(2 + builtStoreCount, 2, 4);
            if (customerCarPrefabs == null || customerCarPrefabs.Length == 0 || laneEntryPoint == null || cashCounterWindowPoint == null)
                return;

            Vector3 laneDir = (cashCounterWindowPoint.position - laneEntryPoint.position).normalized;
            float laneLen = Vector3.Distance(laneEntryPoint.position, cashCounterWindowPoint.position);

            while (cars.Count < targetCount)
            {
                int idx = cars.Count;
                GameObject prefab = customerCarPrefabs[idx % customerCarPrefabs.Length];
                if (prefab == null) break;

                float startDist = Mathf.Max(0f, laneLen - (idx + 1) * carSpacing);
                Vector3 pos = laneEntryPoint.position + laneDir * startDist;
                GameObject carGo = Instantiate(prefab, pos, Quaternion.LookRotation(laneDir));
                Transform boxProp = carGo.transform.Find("TakeawayFishBox");
                if (boxProp != null) boxProp.gameObject.SetActive(false);

                cars.Add(new QueuedCar
                {
                    instance = carGo,
                    fishBoxProp = boxProp,
                    state = CarQueueState.Queueing,
                    progressX = startDist,
                    waitTimer = 0f
                });
            }
        }

        private void Update()
        {
            if (Time.timeScale <= 0f || laneEntryPoint == null || cashCounterWindowPoint == null || laneExitPoint == null) return;

            Vector3 laneDir = (cashCounterWindowPoint.position - laneEntryPoint.position).normalized;
            float windowDist = Vector3.Distance(laneEntryPoint.position, cashCounterWindowPoint.position);
            float exitDist = Vector3.Distance(laneEntryPoint.position, laneExitPoint.position);

            for (int i = 0; i < cars.Count; i++)
            {
                QueuedCar car = cars[i];
                if (car.instance == null) continue;

                if (car.state == CarQueueState.Queueing)
                {
                    if (car.fishBoxProp != null) car.fishBoxProp.gameObject.SetActive(false);

                    float aheadDist = float.MaxValue;
                    for (int j = 0; j < cars.Count; j++)
                    {
                        if (i == j || cars[j].state == CarQueueState.Exiting) continue;
                        if (cars[j].progressX > car.progressX && cars[j].progressX < aheadDist)
                            aheadDist = cars[j].progressX;
                    }

                    float targetDist = aheadDist < float.MaxValue ? Mathf.Min(windowDist, aheadDist - carSpacing) : windowDist;
                    if (car.progressX < targetDist - 0.1f)
                    {
                        car.progressX = Mathf.Min(targetDist, car.progressX + carSpeed * Time.deltaTime);
                    }
                    else if (targetDist >= windowDist - 0.2f && aheadDist > windowDist + 0.5f)
                    {
                        car.state = CarQueueState.ServingAtCounter;
                        car.waitTimer = serviceDuration;
                    }
                }
                else if (car.state == CarQueueState.ServingAtCounter)
                {
                    car.waitTimer -= Time.deltaTime;
                    if (car.waitTimer <= 1.0f && car.fishBoxProp != null && !car.fishBoxProp.gameObject.activeSelf)
                    {
                        car.fishBoxProp.gameObject.SetActive(true);
                        if (cashierNpcAnimator != null) cashierNpcAnimator.SetTrigger("RingCash");
                        if (upgradeManager != null)
                        {
                            var save = SaveSystem.Load();
                            upgradeManager.AddCash(10 + save.level * 2 + save.builtStoreCount * 6);
                        }
                    }
                    if (car.waitTimer <= 0f) car.state = CarQueueState.Exiting;
                }
                else
                {
                    car.progressX += carSpeed * 1.25f * Time.deltaTime;
                    if (car.progressX >= exitDist)
                    {
                        float minDist = -carSpacing;
                        for (int j = 0; j < cars.Count; j++)
                        {
                            if (i != j && cars[j].state != CarQueueState.Exiting && cars[j].progressX < minDist)
                                minDist = cars[j].progressX;
                        }
                        car.progressX = Mathf.Min(0f, minDist - carSpacing);
                        car.state = CarQueueState.Queueing;
                        if (car.fishBoxProp != null) car.fishBoxProp.gameObject.SetActive(false);
                    }
                }

                car.instance.transform.position = laneEntryPoint.position + laneDir * car.progressX;
            }
        }
    }
}`,
  },
  {
    filename: 'ObstacleDifficultyManager.cs',
    title: 'ObstacleDifficultyManager.cs — Optimized & Max-Level Sea Obstacles',
    code: `using System.Collections.Generic;
using UnityEngine;

namespace FishTown
{
    public class ObstacleDifficultyManager : MonoBehaviour
    {
        [Header("Obstacle Prefabs")]
        [SerializeField] private GameObject rockReefPrefab;
        [SerializeField] private GameObject sharkPrefab;
        [SerializeField] private GameObject whalePrefab;
        [SerializeField] private GameObject whirlpoolPrefab;
        [SerializeField] private GameObject rogueWavePrefab;
        [SerializeField] private GameObject patrollingHazardPrefab;
        [SerializeField] private PlayerStateMachine playerStateMachine;

        private struct SpatialObstacle
        {
            public Transform transform;
            public float radiusSq;
            public float pullRadiusSq;
            public bool isWhirlpool;
            public bool isShark;
            public Vector3 basePos;
            public float phase;
            public float spinDir;
        }

        private readonly List<SpatialObstacle> obstacles = new List<SpatialObstacle>();

        public void RebuildForLevel(int level)
        {
            foreach (var obs in obstacles)
                if (obs.transform != null) Destroy(obs.transform.gameObject);
            obstacles.Clear();

            int rocks = Mathf.Min(26, 3 + level / 4);
            for (int i = 0; i < rocks; i++)
            {
                Vector3 pos = new Vector3(Mathf.Sin(i * 7.3f + level * 1.9f) * 44f, 0f, 42f + (i * 19 + level * 7) % 72);
                if (IsSpotFree(pos, 18f) && rockReefPrefab != null)
                {
                    var go = Instantiate(rockReefPrefab, pos, Quaternion.Euler(0f, i * 45f, 0f));
                    obstacles.Add(new SpatialObstacle { transform = go.transform, radiusSq = 9f, basePos = pos });
                }
            }

            // Prowling Sharks (biting sinks the ship!) & Giant Whales
            int sharks = level == 1 ? 1 : Mathf.Min(7, 1 + level / 12);
            for (int i = 0; i < sharks && sharkPrefab != null; i++)
            {
                Vector3 pos = new Vector3(Mathf.Cos(i * 3.9f + level) * 28f, 0f, 52f + (i * 17) % 58);
                var go = Instantiate(sharkPrefab, pos, Quaternion.identity);
                obstacles.Add(new SpatialObstacle { transform = go.transform, radiusSq = 14.4f, isShark = true, basePos = pos, phase = i * 1.5f });
            }

            int whales = Mathf.Min(5, 1 + level / 20);
            for (int i = 0; i < whales && whalePrefab != null; i++)
            {
                Vector3 pos = new Vector3(Mathf.Sin(i * 4.4f + level) * 24f, 0f, 64f + (i * 19) % 44);
                var go = Instantiate(whalePrefab, pos, Quaternion.identity);
                obstacles.Add(new SpatialObstacle { transform = go.transform, radiusSq = 32f, basePos = pos, phase = i * 2.1f });
            }

            // Paired Reef Chokepoint Gates at Level 60+
            if (level >= 60 && rockReefPrefab != null)
            {
                float centerX = Mathf.Sin(level * 1.4f) * 16f;
                SpawnGateRock(new Vector3(centerX - 6.6f, 0f, 56f));
                SpawnGateRock(new Vector3(centerX + 6.6f, 0f, 56f));
            }

            int whirlpools = level >= 10 ? Mathf.Min(8, 1 + (level - 9) / 11) : 0;
            float pullRadius = level >= 55 ? 11.5f : 9.5f;
            for (int i = 0; i < whirlpools; i++)
            {
                Vector3 pos = new Vector3(Mathf.Cos(i * 4.8f + level * 1.7f) * 30f, 0f, 52f + (i * 23 + level * 13) % 58);
                if (IsSpotFree(pos, 25f) && whirlpoolPrefab != null)
                {
                    var go = Instantiate(whirlpoolPrefab, pos, Quaternion.identity);
                    if (level >= 55) go.transform.localScale *= 1.22f;
                    obstacles.Add(new SpatialObstacle
                    {
                        transform = go.transform,
                        radiusSq = 12f,
                        pullRadiusSq = pullRadius * pullRadius,
                        isWhirlpool = true,
                        basePos = pos,
                        phase = i * 1.9f,
                        spinDir = i % 2 == 0 ? 1f : -1f
                    });
                }
            }
        }

        private void SpawnGateRock(Vector3 pos)
        {
            var go = Instantiate(rockReefPrefab, pos, Quaternion.identity);
            obstacles.Add(new SpatialObstacle { transform = go.transform, radiusSq = 10.24f, basePos = pos });
        }

        private bool IsSpotFree(Vector3 candidate, float minGapSq)
        {
            foreach (var obs in obstacles)
            {
                if ((obs.basePos - candidate).sqrMagnitude < minGapSq)
                    return false;
            }
            return true;
        }

        private void Update()
        {
            if (Time.timeScale <= 0f || playerStateMachine == null) return;
            Transform ship = playerStateMachine.GetActiveShipTransform();
            if (ship == null || (playerStateMachine.CurrentState != PlayerLoopState.SailingMainShip &&
                                 playerStateMachine.CurrentState != PlayerLoopState.ReturningToHarbor))
                return;

            Vector3 shipPos = ship.position;
            for (int i = 0; i < obstacles.Count; i++)
            {
                var obs = obstacles[i];
                if (obs.transform == null) continue;

                if (obs.isWhirlpool)
                {
                    obs.transform.Rotate(Vector3.up, 95f * obs.spinDir * Time.deltaTime);
                    Vector3 toCenter = obs.basePos - shipPos;
                    toCenter.y = 0f;
                    float sqrDist = toCenter.sqrMagnitude;
                    if (sqrDist < obs.pullRadiusSq && sqrDist > 0.25f)
                        ship.position += toCenter.normalized * (4.5f * Time.deltaTime);
                }
                else
                {
                    Vector3 away = shipPos - obs.basePos;
                    away.y = 0f;
                    if (away.sqrMagnitude < obs.radiusSq && away.sqrMagnitude > 0.001f)
                        ship.position = obs.basePos + away.normalized * Mathf.Sqrt(obs.radiusSq);
                }
            }
        }
    }
}`,
  },
  {
    filename: 'LevelProgressionEngine.cs',
    title: 'LevelProgressionEngine.cs — 100-Level Difficulty & Completion Modal',
    code: `using UnityEngine;
using UnityEngine.UI;
using TMPro;

namespace FishTown
{
    public class LevelProgressionEngine : MonoBehaviour
    {
        [Header("Level Success Modal UI")]
        [SerializeField] private GameObject levelModalRoot;
        [SerializeField] private TMP_Text modalHeadingText;
        [SerializeField] private TMP_Text modalRewardSummaryText;
        [SerializeField] private TMP_Text continueButtonLabel;
        [SerializeField] private Button continueButton;
        [SerializeField] private ObstacleDifficultyManager obstacleManager;

        private bool modalOpen;

        private void Start()
        {
            var save = SaveSystem.Load();
            if (levelModalRoot != null) levelModalRoot.SetActive(false);
            if (continueButton != null) continueButton.onClick.AddListener(OnContinueNextLevel);
            if (obstacleManager != null) obstacleManager.RebuildForLevel(save.level);
        }

        public void EvaluateLevelProgress(double currentLevelCash, int currentLevelFish)
        {
            if (modalOpen) return;
            var save = SaveSystem.Load();
            double quotaCash = GetTargetCash(save.level);
            int quotaFish = GetTargetFish(save.level);

            if (currentLevelCash >= quotaCash && currentLevelFish >= quotaFish)
                TriggerLevelCompleted(save.level);
        }

        private void TriggerLevelCompleted(int completedLevel)
        {
            modalOpen = true;
            Time.timeScale = 0f;
            if (levelModalRoot != null) levelModalRoot.SetActive(true);
            if (modalHeadingText != null) modalHeadingText.text = $"Congratulations Level {completedLevel} Is Completed";

            var save = SaveSystem.Load();
            double bonus = Mathf.RoundToInt(35f + (float)GetTargetCash(completedLevel) * 0.35f);
            save.cash += bonus;
            SaveSystem.Save(save);

            if (modalRewardSummaryText != null)
                modalRewardSummaryText.text = $"Bonus Cash: +$" + bonus + " | XP: +" + (50 + completedLevel * 25);
            if (continueButtonLabel != null)
                continueButtonLabel.text = completedLevel >= 100
                    ? "You Beat All 100 Levels! Play Endless Mode"
                    : $"Continue to Level {completedLevel + 1}";
        }

        private void OnContinueNextLevel()
        {
            var save = SaveSystem.Load();
            save.level++;
            save.levelCashEarned = 0;
            save.levelFishCaught = 0;
            SaveSystem.Save(save);

            if (obstacleManager != null) obstacleManager.RebuildForLevel(save.level);

            modalOpen = false;
            if (levelModalRoot != null) levelModalRoot.SetActive(false);
            Time.timeScale = 1f;
        }

        public static double GetTargetCash(int level) => Mathf.Round(45f * Mathf.Pow(1.088f, level - 1) + (level - 1) * 18f);
        public static int GetTargetFish(int level) => Mathf.Min(20, 2 + (level - 1) / 6);
    }
}`,
  },
  {
    filename: 'SaveSystem.cs',
    title: 'SaveSystem.cs — Shared Persistent JSON Save Architecture',
    code: `using System;
using System.IO;
using UnityEngine;

namespace FishTown
{
    [Serializable]
    public class SaveData
    {
        public int level = 1;
        public double cash = 60;
        public double levelCashEarned = 0;
        public int levelFishCaught = 0;
        public int basketFishCount = 0;
        public int carTier = 0;
        public int shipTier = 0;
        public int rodLevel = 1;
        public int baitLevel = 1;
        public int basketLevel = 1;
        public int hiredWorkerCount = 0;
        public int builtStoreCount = 0;
        public int[] storeLevels = new int[4];
    }

    public static class SaveSystem
    {
        private static SaveData cachedSave;
        private static string FilePath => Path.Combine(Application.persistentDataPath, "fishtown_save.json");

        public static void Save(SaveData data)
        {
            cachedSave = data;
            File.WriteAllText(FilePath, JsonUtility.ToJson(data, true));
        }

        public static SaveData Load()
        {
            if (cachedSave != null) return cachedSave;
            if (!File.Exists(FilePath))
            {
                cachedSave = new SaveData();
                return cachedSave;
            }
            cachedSave = JsonUtility.FromJson<SaveData>(File.ReadAllText(FilePath)) ?? new SaveData();
            return cachedSave;
        }
    }
}`,
  },
];
