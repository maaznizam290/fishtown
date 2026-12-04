import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  createCarMesh,
  createCommunityBuildingMesh,
  createCommunityNpcMesh,
  createCrabTrapBuoyMesh,
  createDriftingFlotsamMesh,
  createFishMarketMesh,
  createFishPondMesh,
  createFrenzyZoneMesh,
  createGearShedMesh,
  createHarborBoatMesh,
  createHomeMesh,
  createMainShipMesh,
  createOilSlickPatchMesh,
  createPalmTreeMesh,
  createPlayerMesh,
  createRoadBarrierMesh,
  createRoadTexture,
  createRockReefMesh,
  createRogueWaveMesh,
  createSalvageCrateMesh,
  createSeaHazardMesh,
  createSeaStackIcebergMesh,
  createSharkMesh,
  createSignalBuoyMesh,
  createStorePlotMesh,
  createStrandedBoatMesh,
  createTakeawayCashCounterMesh,
  createTakeawayCustomerCarMesh,
  createTreasureChestEventMesh,
  createTunaSchoolEventMesh,
  createVipChefMesh,
  createWaterNormalStripeTexture,
  createWhaleMesh,
  createWhirlpoolMesh,
  createWoodPlankTexture,
  createWorkerBoatMesh,
} from './meshes';
import {
  CAR_TIERS,
  COMMUNITY_DEFS,
  POND_DEFS,
  SHIP_TIERS,
  STORE_DEFS,
  WORKER_DEFS,
  getBasketCapacity,
  getFuelMax,
  getLevelConfig,
} from './progression';
import { soundFX } from './audio';
import { ActiveOceanEvent, ActivePrompt, HudSnapshot, LoopPhase, SaveState } from './types';

// Pre-allocated scratch math helpers (zero per-frame GC)
const _moveVec = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _desiredLookAt = new THREE.Vector3();
const _currentLookAt = new THREE.Vector3(0, 1, -15);
const _targetPos = new THREE.Vector3();
const _eventTargetPos = new THREE.Vector3();

export const LANDMARKS = {
  HOME_SPAWN: new THREE.Vector3(-31, 0, -32),
  CAR_SPAWN: new THREE.Vector3(-25, 0, -30),
  VIP_CHEF_PICKUP: new THREE.Vector3(-20, 0, -28.5),
  PIER_PARKING: new THREE.Vector3(0, 0, -13),
  GEAR_SHED: new THREE.Vector3(-3.2, 0.7, 2),
  HARBOR_BOAT_DOCK: new THREE.Vector3(0, 0, 14.5),
  MAIN_SHIP_MOORING: new THREE.Vector3(0, 0, 29),
  FISH_MARKET: new THREE.Vector3(16, 0, -6),
  TAKEAWAY_COUNTER: new THREE.Vector3(22, 0, -31.8),
  TAKEAWAY_PICKUP_WINDOW: new THREE.Vector3(22, 0, -28.4),
};

const FISHING_ZONES = [
  new THREE.Vector3(-18, 0, 58),
  new THREE.Vector3(20, 0, 68),
  new THREE.Vector3(0, 0, 88),
  new THREE.Vector3(-28, 0, 102),
  new THREE.Vector3(26, 0, 106),
];

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onPickupGear: () => void;
  onStartFishing: (inFrenzy: boolean, inDynamicEvent: boolean) => void;
  onSellCatch: (storeName?: string, directBonusMult?: number) => void;
  onFuelDelta: (delta: number, refill?: boolean) => void;
  onSalvageCrate: (bonusCash: number) => void;
  onHaulCrabTrap: () => boolean;
  onRescueBoat: () => void;
  onPatrolBuoy: () => void;
  onDeliverVip: () => void;
  onDynamicEventProgress: (count: number) => void;
  onCrewCatchDelivered: (catchValue: number, sourceLabel: string) => void;
  onToast: (message: string) => void;
  onWebglFallback: () => void;
}

export class FishTownEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private isSoftwareGl = false;
  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();

  public phase: LoopPhase = 'HOME_ON_FOOT';
  public isPaused = false;
  public keyboardEnabled = true;
  public cameraMode: 'follow' | 'overview' = 'follow';
  private saveSnapshot: SaveState;

  private keys = new Set<string>();
  private joyX = 0;
  private joyY = 0;
  private speedDisplay = 0;
  private lastHudPush = 0;
  private hazardCooldown = 0;
  private fuelAccum = 0;
  private currentWaveIntensity = 0.2;
  private isShipSinking = false;
  private shipSinkingTimer = 0;
  private sinkReason: 'fuel' | 'shark' = 'fuel';
  private playerFallingTimer = 0;
  private lastSafeLandPos = new THREE.Vector3(-31, 0.25, -32);

  private hemiLight!: THREE.HemisphereLight;
  private sunLight!: THREE.DirectionalLight;
  private shipLantern!: THREE.PointLight;

  private playerMesh!: THREE.Group;
  private carMesh!: THREE.Group;
  private harborBoatMesh!: THREE.Group;
  private mainShipMesh!: THREE.Group;
  private beaconGroup!: THREE.Group;
  private beaconRing!: THREE.Mesh;
  private beaconArrow!: THREE.Mesh;

  private storeGroups = new Map<string, THREE.Group>();
  private pondGroups = new Map<string, THREE.Group>();
  private communityGroups = new Map<string, THREE.Group>();
  private rockMeshes: { mesh: THREE.Group; radius: number }[] = [];
  private sharkMeshes: {
    mesh: THREE.Group;
    baseX: number;
    baseZ: number;
    speed: number;
    chaseRange: number;
    phase: number;
  }[] = [];
  private whaleMeshes: {
    mesh: THREE.Group;
    baseX: number;
    baseZ: number;
    rangeX: number;
    rangeZ: number;
    speed: number;
    phase: number;
  }[] = [];
  private roadBarriers: { mesh: THREE.Group; radius: number }[] = [];
  private flotsamMeshes: {
    mesh: THREE.Group;
    baseX: number;
    baseZ: number;
    ampX: number;
    speed: number;
    phase: number;
  }[] = [];
  private whirlpoolMeshes: { mesh: THREE.Group; pullStrength: number; pullRadius: number; spinDir: number; phase: number }[] = [];
  private rogueWaveMeshes: { mesh: THREE.Group; baseX: number; speed: number; phase: number }[] = [];
  private hazardMeshes: {
    mesh: THREE.Group;
    baseX: number;
    baseZ: number;
    phase: number;
    pattern: 'linear' | 'orbit' | 'figure8' | 'slalom_sweep';
    range: number;
    speed: number;
  }[] = [];
  private lastTownSignature = '';
  private workerBoats: {
    mesh: THREE.Group;
    state: 'SAIL_OUT' | 'FISHING' | 'RETURN' | 'UNLOAD';
    timer: number;
    homeX: number;
    homeZ: number;
    zoneX: number;
    zoneZ: number;
    speed: number;
    payout: number;
    label: string;
    phase: number;
  }[] = [];
  private pierFishers: {
    mesh: THREE.Group;
    state: 'WALK_TO_PIER' | 'CASTING' | 'WALK_TO_COUNTER' | 'DELIVERING';
    timer: number;
    waypointIdx: number;
    laneOffset: number;
    payout: number;
    label: string;
  }[] = [];
  private counterClerks: {
    mesh: THREE.Group;
    coinTimer: number;
    baseY: number;
    phase: number;
  }[] = [];
  private takeawayCounterMesh!: THREE.Group;
  private takeawayClerk: {
    mesh: THREE.Group;
    coinTimer: number;
    baseY: number;
  } | null = null;
  private customerTakeawayCars: {
    mesh: THREE.Group;
    state: 'QUEUE' | 'WAIT_AT_COUNTER' | 'EXIT';
    waitTimer: number;
    x: number;
    z: number;
    speed: number;
    colorIdx: number;
  }[] = [];
  private zoneFish: { mesh: THREE.Mesh; center: THREE.Vector3; angle: number; r: number }[] = [];
  private waterMesh!: THREE.Mesh;
  private waterTex!: THREE.CanvasTexture;

  // Per-level innovative activity props
  private salvageCrates: { mesh: THREE.Group; collected: boolean; phase: number }[] = [];
  private crabTraps: { mesh: THREE.Group; hauled: boolean; phase: number }[] = [];
  private rescueBoats: { mesh: THREE.Group; rescued: boolean; phase: number }[] = [];
  private patrolBuoys: { mesh: THREE.Group; inspected: boolean; phase: number }[] = [];
  private vipChefMesh: THREE.Group | null = null;
  private carryingVip = false;
  private vipDelivered = false;
  private frenzyZoneMesh: THREE.Group | null = null;

  // Ocean-based Timed Dynamic Event Props
  private activeOceanEvent: ActiveOceanEvent | null = null;
  private eventZoneGroup: THREE.Group | null = null;
  private eventTargets: { mesh: THREE.Group; collected: boolean; phase: number }[] = [];

  constructor(container: HTMLElement, initialSave: SaveState, callbacks: EngineCallbacks) {
    this.container = container;
    this.saveSnapshot = initialSave;
    this.callbacks = callbacks;
    this.initRendererAndScene();
  }

  private detectSoftwareWebGL(): boolean {
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  }

  private initRendererAndScene(): void {
    this.isSoftwareGl = this.detectSoftwareWebGL();
    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      this.callbacks.onWebglFallback();
      return;
    }

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    this.container.appendChild(canvas);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#7dd3fc');
    this.scene.fog = new THREE.FogExp2('#bae6fd', 0.0046);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(52, width / height, 0.5, 420);
    this.camera.position.set(-28, 16, -50);

    this.setupLighting();
    this.buildStaticWorld();
    this.buildDynamicActors();
    this.syncWorldWithSave(this.saveSnapshot);
    this.rebuildLevelFeatures(this.saveSnapshot.level);
    this.updateAtmosphereForLevel(this.saveSnapshot.level);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);

    this.clock.start();
    this.startLoop();
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onWebglFallback();
  };

  private setupLighting(): void {
    this.hemiLight = new THREE.HemisphereLight('#e0f2fe', '#d97706', 0.82);
    this.hemiLight.position.set(0, 60, 0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff7ed', 1.65);
    this.sunLight.position.set(42, 68, -28);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 200;
    const d = 85;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);

    const rim = new THREE.DirectionalLight('#bae6fd', 0.45);
    rim.position.set(-40, 28, 65);
    this.scene.add(rim);

    this.shipLantern = new THREE.PointLight('#fde047', 0, 38, 1.4);
    this.shipLantern.position.set(0, 4.5, 1.5);
  }

  private buildStaticWorld(): void {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    const grass = new THREE.Mesh(
      new THREE.BoxGeometry(340, 2, 120),
      new THREE.MeshStandardMaterial({ color: '#4ade80', roughness: 0.88, metalness: 0.02, flatShading: true }),
    );
    grass.position.set(0, -0.8, -68);
    grass.receiveShadow = true;
    this.scene.add(grass);

    const sand = new THREE.Mesh(
      new THREE.BoxGeometry(340, 1.4, 14),
      new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.92, metalness: 0.01, flatShading: true }),
    );
    sand.position.set(0, -0.68, -5.5);
    sand.receiveShadow = true;
    this.scene.add(sand);

    this.waterTex = createWaterNormalStripeTexture(maxAniso);
    const waterGeo = new THREE.PlaneGeometry(420, 320, 44, 36);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshStandardMaterial({
      color: '#0284c7',
      map: this.waterTex,
      roughness: 0.22,
      metalness: 0.15,
      flatShading: true,
    });
    this.waterMesh = new THREE.Mesh(waterGeo, waterMat);
    this.waterMesh.position.set(0, 0, 125);
    this.waterMesh.receiveShadow = true;
    this.scene.add(this.waterMesh);

    const roadTex = createRoadTexture(maxAniso);
    const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.8, metalness: 0.05 });
    const mainRoad = new THREE.Mesh(new THREE.BoxGeometry(108, 0.12, 6.2), roadMat);
    mainRoad.position.set(4, 0.22, -24);
    mainRoad.receiveShadow = true;
    this.scene.add(mainRoad);

    // Takeaway Car Drive-Thru Lane & Separate Cash Counter
    const takeawayLaneMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.84, metalness: 0.05 });
    const takeawayLane = new THREE.Mesh(new THREE.BoxGeometry(58, 0.12, 3.8), takeawayLaneMat);
    takeawayLane.position.set(14, 0.21, -28.4);
    takeawayLane.receiveShadow = true;
    this.scene.add(takeawayLane);

    const laneEntryPad = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 3.2), takeawayLaneMat);
    laneEntryPad.position.set(-14, 0.21, -26.2);
    this.scene.add(laneEntryPad);

    const laneExitPad = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 3.2), takeawayLaneMat);
    laneExitPad.position.set(41, 0.21, -26.2);
    this.scene.add(laneExitPad);

    this.takeawayCounterMesh = createTakeawayCashCounterMesh();
    this.takeawayCounterMesh.position.set(LANDMARKS.TAKEAWAY_COUNTER.x, 0.2, LANDMARKS.TAKEAWAY_COUNTER.z);
    this.scene.add(this.takeawayCounterMesh);

    const takeawayCashier = createCommunityNpcMesh('counter', '#f59e0b');
    takeawayCashier.position.set(LANDMARKS.TAKEAWAY_COUNTER.x, 0.36, LANDMARKS.TAKEAWAY_COUNTER.z + 1.05);
    takeawayCashier.rotation.y = 0;
    this.scene.add(takeawayCashier);
    this.takeawayClerk = {
      mesh: takeawayCashier,
      coinTimer: 0,
      baseY: 0.36,
    };

    this.ensureTakeawayCars(2);

    const approachRoad = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.14, 12), roadMat);
    approachRoad.position.set(0, 0.23, -16);
    approachRoad.receiveShadow = true;
    this.scene.add(approachRoad);

    const parkingPad = new THREE.Mesh(
      new THREE.BoxGeometry(10, 0.16, 7),
      new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.85, metalness: 0.05 }),
    );
    parkingPad.position.set(0, 0.24, -12.5);
    parkingPad.receiveShadow = true;
    this.scene.add(parkingPad);

    const parkRing = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 3.0, 24),
      new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide }),
    );
    parkRing.rotation.x = -Math.PI / 2;
    parkRing.position.set(0, 0.34, -13);
    this.scene.add(parkRing);

    const driveway = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.13, 10),
      new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.88, metalness: 0.02 }),
    );
    driveway.position.set(-25, 0.22, -29);
    driveway.receiveShadow = true;
    this.scene.add(driveway);

    const plankTex = createWoodPlankTexture(maxAniso);
    const woodDeckMat = new THREE.MeshStandardMaterial({ map: plankTex, roughness: 0.78, metalness: 0.02 });
    const boardwalk = new THREE.Mesh(new THREE.BoxGeometry(66, 0.35, 5.2), woodDeckMat);
    boardwalk.position.set(0, 0.32, -8.5);
    boardwalk.receiveShadow = true;
    this.scene.add(boardwalk);

    const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.38, 24), woodDeckMat);
    pierDeck.position.set(0, 0.55, 4);
    pierDeck.receiveShadow = true;
    pierDeck.castShadow = !this.isSoftwareGl;
    this.scene.add(pierDeck);

    const pilingGeo = new THREE.CylinderGeometry(0.24, 0.26, 2.6, 6);
    const pilingMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.88 });
    for (let z = -5; z <= 15; z += 4) {
      [-2.4, 2.4].forEach((x) => {
        const post = new THREE.Mesh(pilingGeo, pilingMat);
        post.position.set(x, -0.35, z);
        this.scene.add(post);
      });
    }

    const home = createHomeMesh();
    home.position.set(-32, 0.2, -37);
    this.scene.add(home);

    const shed = createGearShedMesh();
    shed.position.set(-3.4, 0.72, 2);
    shed.rotation.y = Math.PI / 2;
    this.scene.add(shed);

    const market = createFishMarketMesh();
    market.position.set(16, 0.2, -6);
    this.scene.add(market);

    const hillMat = new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.9, flatShading: true });
    [
      [-70, -82, 26], [-22, -92, 30], [35, -88, 28], [82, -78, 25], [-92, -35, 22], [92, -32, 24],
    ].forEach(([hx, hz, hr]) => {
      const hill = new THREE.Mesh(new THREE.ConeGeometry(hr, hr * 0.72, 7), hillMat);
      hill.position.set(hx, hr * 0.24, hz);
      hill.receiveShadow = true;
      this.scene.add(hill);
    });

    [
      [-42, -34], [-40, -14], [-30, -14], [32, -14], [42, -28], [46, -12],
      [-14, -36], [8, -36], [39, -35], [-52, -20], [56, -22],
    ].forEach(([px, pz], idx) => {
      const palm = createPalmTreeMesh();
      palm.scale.setScalar(0.85 + (idx % 3) * 0.16);
      palm.position.set(px, 0.2, pz);
      palm.rotation.y = idx * 1.1;
      this.scene.add(palm);
    });

    const zoneRingMat = new THREE.MeshBasicMaterial({
      color: '#22d3ee',
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    });
    const fishGeo = new THREE.ConeGeometry(0.32, 1.1, 5);
    fishGeo.rotateX(Math.PI / 2);

    FISHING_ZONES.forEach((zoneCenter) => {
      const zg = new THREE.Group();
      zg.position.copy(zoneCenter);
      const outer = new THREE.Mesh(new THREE.RingGeometry(5.6, 6.4, 28), zoneRingMat);
      outer.rotation.x = -Math.PI / 2;
      outer.position.y = 0.18;
      zg.add(outer);

      const inner = new THREE.Mesh(
        new THREE.CircleGeometry(5.4, 24),
        new THREE.MeshBasicMaterial({ color: '#06b6d4', transparent: true, opacity: 0.2, side: THREE.DoubleSide }),
      );
      inner.rotation.x = -Math.PI / 2;
      inner.position.y = 0.15;
      zg.add(inner);
      this.scene.add(zg);

      for (let f = 0; f < 4; f++) {
        const fm = new THREE.Mesh(
          fishGeo,
          new THREE.MeshStandardMaterial({ color: f % 2 === 0 ? '#38bdf8' : '#fbbf24', roughness: 0.35 }),
        );
        this.scene.add(fm);
        this.zoneFish.push({
          mesh: fm,
          center: zoneCenter,
          angle: (f / 4) * Math.PI * 2,
          r: 2.2 + (f % 2) * 1.4,
        });
      }
    });

    this.frenzyZoneMesh = createFrenzyZoneMesh();
    this.frenzyZoneMesh.position.set(0, 0, 72);
    this.frenzyZoneMesh.visible = false;
    this.scene.add(this.frenzyZoneMesh);

    this.beaconGroup = new THREE.Group();
    this.beaconRing = new THREE.Mesh(
      new THREE.RingGeometry(1.9, 2.35, 24),
      new THREE.MeshBasicMaterial({ color: '#facc15', transparent: true, opacity: 0.9, side: THREE.DoubleSide }),
    );
    this.beaconRing.rotation.x = -Math.PI / 2;
    this.beaconRing.position.y = 0.45;
    this.beaconGroup.add(this.beaconRing);

    this.beaconArrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.65, 1.4, 6),
      new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#eab308', emissiveIntensity: 0.65 }),
    );
    this.beaconArrow.rotation.x = Math.PI;
    this.beaconArrow.position.y = 4.2;
    this.beaconGroup.add(this.beaconArrow);
    this.scene.add(this.beaconGroup);
  }

  private buildDynamicActors(): void {
    this.playerMesh = createPlayerMesh();
    this.playerMesh.position.set(LANDMARKS.HOME_SPAWN.x, 0.2, LANDMARKS.HOME_SPAWN.z);
    this.scene.add(this.playerMesh);

    this.carMesh = createCarMesh(this.saveSnapshot.carTier);
    this.carMesh.position.set(LANDMARKS.CAR_SPAWN.x, 0.22, LANDMARKS.CAR_SPAWN.z);
    this.carMesh.rotation.y = Math.PI * 0.5;
    this.scene.add(this.carMesh);

    this.harborBoatMesh = createHarborBoatMesh();
    this.harborBoatMesh.position.copy(LANDMARKS.HARBOR_BOAT_DOCK);
    this.scene.add(this.harborBoatMesh);

    this.mainShipMesh = createMainShipMesh(this.saveSnapshot.shipTier);
    this.mainShipMesh.position.copy(LANDMARKS.MAIN_SHIP_MOORING);
    this.mainShipMesh.add(this.shipLantern);
    this.scene.add(this.mainShipMesh);
  }

  private updateAtmosphereForLevel(level: number): void {
    const cfg = getLevelConfig(level);
    let skyHex = '#7dd3fc';
    let fogHex = '#bae6fd';
    let fogDensity = 0.0046;
    let waterHex = '#0284c7';
    let sunHex = '#fff7ed';
    let sunInt = 1.65;
    let hemiInt = 0.82;
    let lanternInt = 0;

    switch (cfg.weather) {
      case 'Golden Sunset':
        skyHex = '#fb923c';
        fogHex = '#fdba74';
        fogDensity = 0.0052;
        waterHex = '#0e7490';
        sunHex = '#ffedd5';
        sunInt = 1.48;
        hemiInt = 0.78;
        break;
      case 'Dense Fog':
        skyHex = '#cbd5e1';
        fogHex = '#e2e8f0';
        fogDensity = 0.0135;
        waterHex = '#334155';
        sunHex = '#f8fafc';
        sunInt = 1.05;
        hemiInt = 0.92;
        lanternInt = 2.2;
        break;
      case 'Bioluminescent Night':
        skyHex = '#0f172a';
        fogHex = '#1e293b';
        fogDensity = 0.0068;
        waterHex = '#082f49';
        sunHex = '#93c5fd';
        sunInt = 0.52;
        hemiInt = 0.45;
        lanternInt = 4.2;
        break;
      case 'Breezy Currents':
        skyHex = '#38bdf8';
        fogHex = '#7dd3fc';
        waterHex = '#0369a1';
        break;
      case 'Stormy Seas':
        skyHex = '#64748b';
        fogHex = '#94a3b8';
        fogDensity = 0.0056;
        waterHex = '#0f4c81';
        sunInt = 1.08;
        hemiInt = 0.65;
        break;
      case 'Tempest Gale':
        skyHex = '#334155';
        fogHex = '#475569';
        fogDensity = 0.0072;
        waterHex = '#0c2d48';
        sunInt = 0.82;
        hemiInt = 0.55;
        lanternInt = 2.6;
        break;
    }

    this.scene.background = new THREE.Color(skyHex);
    this.scene.fog = new THREE.FogExp2(fogHex, fogDensity);
    if (this.waterMesh) {
      (this.waterMesh.material as THREE.MeshStandardMaterial).color.set(waterHex);
    }
    this.sunLight.color.set(sunHex);
    this.sunLight.intensity = sunInt;
    this.hemiLight.intensity = hemiInt;
    this.shipLantern.intensity = lanternInt;
  }

  public syncWorldWithSave(save: SaveState): void {
    const prevCar = this.saveSnapshot.carTier;
    const prevShip = this.saveSnapshot.shipTier;
    const prevLevel = this.saveSnapshot.level;
    this.saveSnapshot = save;

    if (prevCar !== save.carTier && this.carMesh) {
      const pos = this.carMesh.position.clone();
      const rot = this.carMesh.rotation.y;
      this.scene.remove(this.carMesh);
      this.carMesh = createCarMesh(save.carTier);
      this.carMesh.position.copy(pos);
      this.carMesh.rotation.y = rot;
      this.scene.add(this.carMesh);
    }

    if (prevShip !== save.shipTier && this.mainShipMesh) {
      const pos = this.mainShipMesh.position.clone();
      const rot = this.mainShipMesh.rotation.y;
      this.mainShipMesh.remove(this.shipLantern);
      this.scene.remove(this.mainShipMesh);
      this.mainShipMesh = createMainShipMesh(save.shipTier);
      this.mainShipMesh.position.copy(pos);
      this.mainShipMesh.rotation.y = rot;
      this.mainShipMesh.add(this.shipLantern);
      this.scene.add(this.mainShipMesh);
    }

    const rod = this.playerMesh.getObjectByName('CarriedRod');
    const basket = this.playerMesh.getObjectByName('CarriedBasket');
    if (rod) rod.visible = save.hasGear && save.basket.length === 0;
    if (basket) basket.visible = save.basket.length > 0;

    const townSignature = JSON.stringify({
      s: save.builtStores,
      p: save.builtPonds,
      c: save.builtCommunity,
      w: save.hiredWorkers,
    });

    if (townSignature !== this.lastTownSignature) {
      this.lastTownSignature = townSignature;

      for (const def of STORE_DEFS) {
        const lvl = save.builtStores[def.id] || 0;
        const existing = this.storeGroups.get(def.id);
        if (existing) this.scene.remove(existing);
        const storeMesh = createStorePlotMesh(def.id, lvl, def.color);
        storeMesh.position.set(def.plotPosition.x, 0.2, def.plotPosition.z);
        this.scene.add(storeMesh);
        this.storeGroups.set(def.id, storeMesh);
      }

      for (const def of POND_DEFS) {
        const lvl = save.builtPonds[def.id] || 0;
        const existing = this.pondGroups.get(def.id);
        if (existing) this.scene.remove(existing);
        const pondMesh = createFishPondMesh(lvl, def.color);
        pondMesh.position.set(def.plotPosition.x, 0.2, def.plotPosition.z);
        this.scene.add(pondMesh);
        this.pondGroups.set(def.id, pondMesh);
      }

      for (const def of COMMUNITY_DEFS) {
        const lvl = save.builtCommunity[def.id] || 0;
        const existing = this.communityGroups.get(def.id);
        if (existing) this.scene.remove(existing);
        const commMesh = createCommunityBuildingMesh(def.id, lvl, def.color);
        commMesh.position.set(def.plotPosition.x, 0.2, def.plotPosition.z);
        this.scene.add(commMesh);
        this.communityGroups.set(def.id, commMesh);
      }

      // Rebuild active Community + Hired Worker Fishing Boats (Catch -> Return -> Unload loop)
      this.workerBoats.forEach((wb) => this.scene.remove(wb.mesh));
      this.workerBoats = [];

      const boatSpecs: { color: string; payout: number; label: string; speed: number }[] = [];
      for (const def of COMMUNITY_DEFS) {
        const lvl = save.builtCommunity[def.id] || 0;
        for (let i = 0; i < Math.min(2, lvl); i++) {
          boatSpecs.push({
            color: def.color,
            payout: 12 + def.passivePerSec * 2,
            label: `${def.name} Skiff`,
            speed: 7.2 + (i % 2) * 1.1,
          });
        }
      }
      for (const def of WORKER_DEFS) {
        const count = Math.min(3, save.hiredWorkers[def.id] || 0);
        for (let i = 0; i < count; i++) {
          boatSpecs.push({
            color: def.boatColor,
            payout: Math.max(15, Math.round(def.incomePerSec * 2.5)),
            label: def.name,
            speed: 8.5 + (i % 3) * 1.2,
          });
        }
      }

      boatSpecs.slice(0, 6).forEach((spec, idx) => {
        const boat = createWorkerBoatMesh(spec.color);
        const homeX = -16 + (idx % 4) * 11 + (idx >= 4 ? 5.5 : 0);
        const homeZ = 18 + (idx % 2) * 4;
        const zone = FISHING_ZONES[idx % FISHING_ZONES.length];
        boat.position.set(homeX, 0, homeZ);
        this.scene.add(boat);
        this.workerBoats.push({
          mesh: boat,
          state: 'SAIL_OUT',
          timer: idx * 0.7,
          homeX,
          homeZ,
          zoneX: zone.x + ((idx % 3) - 1) * 3.5,
          zoneZ: zone.z - 8 + (idx % 2) * 5,
          speed: spec.speed,
          payout: spec.payout,
          label: spec.label,
          phase: idx * 1.4,
        });
      });

      // Rebuild Pier Catcher NPCs (walk to pier edge -> cast rod -> catch fish -> deliver to Fish Market counter)
      this.pierFishers.forEach((pf) => this.scene.remove(pf.mesh));
      this.pierFishers = [];

      const totalCommLvl = COMMUNITY_DEFS.reduce((acc, c) => acc + (save.builtCommunity[c.id] || 0), 0);
      const totalWorkerCount = WORKER_DEFS.reduce((acc, w) => acc + (save.hiredWorkers[w.id] || 0), 0);
      const builtStoreCount = STORE_DEFS.filter((s) => (save.builtStores[s.id] || 0) > 0).length;

      const pierCount = totalCommLvl + totalWorkerCount > 0 ? (totalCommLvl + totalWorkerCount >= 3 ? 2 : 1) : 0;
      for (let i = 0; i < pierCount; i++) {
        const npc = createCommunityNpcMesh('fisher', i === 0 ? '#0ea5e9' : '#f97316');
        const laneOffset = i === 0 ? 1.55 : -1.55;
        npc.position.set(laneOffset, 0.74, 4 + i * 4);
        this.scene.add(npc);
        this.pierFishers.push({
          mesh: npc,
          state: 'WALK_TO_PIER',
          timer: 0,
          waypointIdx: 0,
          laneOffset,
          payout: 14 + totalCommLvl * 4 + totalWorkerCount * 5,
          label: i === 0 ? 'Community Pier Fisher' : 'Harbor Team Angler',
        });
      }

      // Rebuild Counter Clerks (behind Fish Market counter + every built Coastal Store counter)
      this.counterClerks.forEach((cc) => this.scene.remove(cc.mesh));
      this.counterClerks = [];

      if (totalCommLvl > 0 || totalWorkerCount > 0 || builtStoreCount > 0) {
        const marketClerk = createCommunityNpcMesh('counter', '#10b981');
        marketClerk.position.set(LANDMARKS.FISH_MARKET.x, 0.45, LANDMARKS.FISH_MARKET.z - 0.15);
        marketClerk.rotation.y = Math.PI;
        this.scene.add(marketClerk);
        this.counterClerks.push({
          mesh: marketClerk,
          coinTimer: 0,
          baseY: 0.45,
          phase: 0,
        });
      }

      STORE_DEFS.forEach((def, idx) => {
        const lvl = save.builtStores[def.id] || 0;
        if (lvl > 0) {
          const storeClerk = createCommunityNpcMesh('counter', def.color);
          storeClerk.position.set(def.plotPosition.x, 0.25, def.plotPosition.z + 3.2);
          storeClerk.rotation.y = 0;
          this.scene.add(storeClerk);
          this.counterClerks.push({
            mesh: storeClerk,
            coinTimer: 0,
            baseY: 0.25,
            phase: idx * 1.1 + 0.7,
          });
        }
      });

      this.ensureTakeawayCars(Math.min(4, 2 + builtStoreCount));
    }

    if (prevLevel !== save.level) {
      this.updateAtmosphereForLevel(save.level);
      this.rebuildLevelFeatures(save.level);
    }
  }

  private ensureTakeawayCars(targetCount: number): void {
    const carColors = ['#ec4899', '#38bdf8', '#22c55e', '#a855f7'];
    while (this.customerTakeawayCars.length < targetCount) {
      const idx = this.customerTakeawayCars.length;
      let minX = LANDMARKS.TAKEAWAY_PICKUP_WINDOW.x - 10;
      for (const c of this.customerTakeawayCars) {
        if (c.x < minX) minX = c.x;
      }
      const startX = idx === 0 ? 11 : minX - 7.5;
      const carMesh = createTakeawayCustomerCarMesh(carColors[idx % carColors.length]);
      carMesh.position.set(startX, 0.24, LANDMARKS.TAKEAWAY_PICKUP_WINDOW.z);
      carMesh.rotation.y = Math.PI * 0.5;
      this.scene.add(carMesh);
      this.customerTakeawayCars.push({
        mesh: carMesh,
        state: 'QUEUE',
        waitTimer: 0,
        x: startX,
        z: LANDMARKS.TAKEAWAY_PICKUP_WINDOW.z,
        speed: 6.4 + (idx % 2) * 0.6,
        colorIdx: idx,
      });
    }
  }

  public setActiveDynamicEvent(event: ActiveOceanEvent | null): void {
    this.activeOceanEvent = event;
    if (this.eventZoneGroup) {
      this.scene.remove(this.eventZoneGroup);
      this.eventZoneGroup = null;
    }
    this.eventTargets.forEach((t) => this.scene.remove(t.mesh));
    this.eventTargets = [];

    if (!event) return;

    if (event.type === 'RARE_TUNA_SCHOOL') {
      const g = createTunaSchoolEventMesh();
      g.position.set(event.x, 0, event.z);
      this.scene.add(g);
      this.eventZoneGroup = g;
    } else if (event.type === 'OIL_SPILL_CLEANUP') {
      const offsets = [
        [-7, -5],
        [7, -4],
        [-5, 7],
        [8, 6],
      ];
      offsets.forEach(([ox, oz], idx) => {
        const slick = createOilSlickPatchMesh();
        slick.position.set(event.x + ox, 0, event.z + oz);
        this.scene.add(slick);
        this.eventTargets.push({ mesh: slick, collected: false, phase: idx * 1.2 });
      });
    } else if (event.type === 'SUNKEN_TREASURE_HUNT') {
      const offsets = [
        [-8, -3],
        [9, 5],
      ];
      offsets.forEach(([ox, oz], idx) => {
        const chest = createTreasureChestEventMesh();
        chest.position.set(event.x + ox, 0, event.z + oz);
        this.scene.add(chest);
        this.eventTargets.push({ mesh: chest, collected: false, phase: idx * 1.7 });
      });
    }
  }

  private rebuildLevelFeatures(level: number): void {
    const cfg = getLevelConfig(level);

    // Clear rocks, sharks, whales & escalating obstacle sets
    this.rockMeshes.forEach((r) => this.scene.remove(r.mesh));
    this.rockMeshes = [];
    this.sharkMeshes.forEach((s) => this.scene.remove(s.mesh));
    this.sharkMeshes = [];
    this.whaleMeshes.forEach((w) => this.scene.remove(w.mesh));
    this.whaleMeshes = [];
    this.roadBarriers.forEach((b) => this.scene.remove(b.mesh));
    this.roadBarriers = [];
    this.flotsamMeshes.forEach((f) => this.scene.remove(f.mesh));
    this.flotsamMeshes = [];
    this.whirlpoolMeshes.forEach((w) => this.scene.remove(w.mesh));
    this.whirlpoolMeshes = [];
    this.rogueWaveMeshes.forEach((rw) => this.scene.remove(rw.mesh));
    this.rogueWaveMeshes = [];
    this.hazardMeshes.forEach((h) => this.scene.remove(h.mesh));
    this.hazardMeshes = [];

    // Clear activity props
    this.salvageCrates.forEach((s) => this.scene.remove(s.mesh));
    this.salvageCrates = [];
    this.crabTraps.forEach((c) => this.scene.remove(c.mesh));
    this.crabTraps = [];
    this.rescueBoats.forEach((r) => this.scene.remove(r.mesh));
    this.rescueBoats = [];
    this.patrolBuoys.forEach((b) => this.scene.remove(b.mesh));
    this.patrolBuoys = [];

    if (this.vipChefMesh) {
      this.scene.remove(this.vipChefMesh);
      this.vipChefMesh = null;
    }
    this.carryingVip = false;
    this.vipDelivered = false;

    if (this.frenzyZoneMesh) {
      this.frenzyZoneMesh.visible = cfg.hasFrenzyZone;
    }

    const placedObstacles: { x: number; z: number; r: number }[] = [];
    const isClearOceanSpot = (x: number, z: number, radius = 2.0, minZoneDist = 10.2) => {
      const mDx = x - LANDMARKS.MAIN_SHIP_MOORING.x;
      const mDz = z - LANDMARKS.MAIN_SHIP_MOORING.z;
      if (mDx * mDx + mDz * mDz < 156.25) return false; // 12.5^2
      const minZoneSq = minZoneDist * minZoneDist;
      for (const fz of FISHING_ZONES) {
        const fx = x - fz.x;
        const fzDz = z - fz.z;
        if (fx * fx + fzDz * fzDz < minZoneSq) return false;
      }
      for (const o of placedObstacles) {
        const ox = x - o.x;
        const oz = z - o.z;
        const minGap = o.r + radius + 2.2;
        if (ox * ox + oz * oz < minGap * minGap) return false;
      }
      return true;
    };

    // 1. Coastal Road Detour Barriers (Lv 3+, Zig-Zag Chicane S-Curves at Lv 45+)
    const roadStep = level >= 45 ? 4.4 : 3.4;
    const roadStart = level >= 45 ? -22 : -18.5;
    for (let i = 0; i < cfg.roadBarrierCount; i++) {
      const bx = roadStart + i * roadStep;
      const bz = i % 2 === 0 ? -25.6 : -22.4;
      const barrier = createRoadBarrierMesh();
      barrier.position.set(bx, 0.28, bz);
      this.scene.add(barrier);
      this.roadBarriers.push({ mesh: barrier, radius: 1.55 });
    }

    // 2. Paired Reef Chokepoint Gates (Lv 60+: navigable twin-reef slalom channels)
    if (level >= 60) {
      const gateCount = level >= 85 ? 2 : 1;
      for (let g = 0; g < gateCount; g++) {
        const gateZ = g === 0 ? 54 : 84;
        const gateCenterX = Math.sin(level * 1.4 + g * 2.1) * 16;
        const halfGap = 6.6;
        [-halfGap, halfGap].forEach((offsetX, sideIdx) => {
          const gx = gateCenterX + offsetX;
          if (!isClearOceanSpot(gx, gateZ, 3.0, 10.5)) return;
          const gateRock = createRockReefMesh(1.32);
          gateRock.position.set(gx, 0, gateZ);
          gateRock.rotation.y = (g + sideIdx) * 1.1;
          this.scene.add(gateRock);
          this.rockMeshes.push({ mesh: gateRock, radius: 3.0 });
          placedObstacles.push({ x: gx, z: gateZ, r: 3.0 });
        });
      }
    }

    // 3. Rock Reefs & Multi-Rock Clusters (scales with level)
    for (let i = 0; i < cfg.rockCount; i++) {
      const rx = Math.sin(i * 7.3 + level * 1.9) * 46;
      const rz = 41 + ((i * 19 + level * 7) % 74);
      const scale = 0.85 + (i % 3) * 0.28 + (level >= 25 ? 0.18 : 0);
      const rRadius = 2.3 * scale;
      if (!isClearOceanSpot(rx, rz, rRadius, 10.0)) continue;

      const rock = createRockReefMesh(scale);
      rock.position.set(rx, 0, rz);
      rock.rotation.y = i * 0.9;
      this.scene.add(rock);
      this.rockMeshes.push({ mesh: rock, radius: rRadius });
      placedObstacles.push({ x: rx, z: rz, r: rRadius });
    }

    // 4. Towering Sea Stacks / Icebergs (Lv 40+)
    for (let i = 0; i < cfg.icebergCount; i++) {
      const ix = Math.cos(i * 5.7 + level * 1.3) * 40;
      const iz = 62 + ((i * 21 + level * 5) % 52);
      const scale = 1.05 + (i % 2) * 0.3;
      const iRadius = 2.9 * scale;
      if (!isClearOceanSpot(ix, iz, iRadius, 11.5)) continue;
      const stack = createSeaStackIcebergMesh(scale);
      stack.position.set(ix, 0, iz);
      stack.rotation.y = i * 1.2;
      this.scene.add(stack);
      this.rockMeshes.push({ mesh: stack, radius: iRadius });
      placedObstacles.push({ x: ix, z: iz, r: iRadius });
    }

    // 5. Prowling Great White Sharks (bite sinks ship!) & Giant Whales (Lv 1+)
    for (let i = 0; i < cfg.sharkCount; i++) {
      const shX = i === 0 ? -14 + Math.sin(level * 1.3) * 8 : Math.cos(i * 3.9 + level) * 32;
      const shZ = i === 0 ? 54 : 52 + ((i * 19 + level * 7) % 58);
      const shark = createSharkMesh();
      shark.position.set(shX, 0, shZ);
      this.scene.add(shark);
      this.sharkMeshes.push({
        mesh: shark,
        baseX: shX,
        baseZ: shZ,
        speed: 5.8 + Math.min(4.6, level * 0.055),
        chaseRange: 20 + Math.min(10, level * 0.14),
        phase: i * 1.7,
      });
    }

    for (let i = 0; i < cfg.whaleCount; i++) {
      const whX = i === 0 ? 18 : Math.sin(i * 4.4 + level) * 28;
      const whZ = i === 0 ? 74 : 62 + ((i * 21 + level * 9) % 48);
      const whale = createWhaleMesh();
      whale.position.set(whX, 0, whZ);
      this.scene.add(whale);
      this.whaleMeshes.push({
        mesh: whale,
        baseX: whX,
        baseZ: whZ,
        rangeX: 12 + (i % 2) * 5,
        rangeZ: 8 + (i % 3) * 3,
        speed: 0.35 + (i % 2) * 0.1,
        phase: i * 2.2,
      });
    }

    // 6. Drifting Timber & Barrel Flotsam (Lv 5+)
    for (let i = 0; i < cfg.driftingLogCount; i++) {
      const fx = Math.sin(i * 3.7 + level * 1.5) * 24;
      const fz = 44 + ((i * 16 + level * 9) % 62);
      if (!isClearOceanSpot(fx, fz, 2.5, 8.5)) continue;
      const flotsam = createDriftingFlotsamMesh();
      flotsam.position.set(fx, 0, fz);
      this.scene.add(flotsam);
      this.flotsamMeshes.push({
        mesh: flotsam,
        baseX: fx,
        baseZ: fz,
        ampX: 7 + Math.min(8, level * 0.14),
        speed: 0.45 + Math.min(0.65, level * 0.012),
        phase: i * 1.5,
      });
    }

    // 7. Swirling Ocean Whirlpools & Counter-Rotating Maelstroms (Lv 10+, Wider at Lv 55+)
    for (let i = 0; i < cfg.whirlpoolCount; i++) {
      const wx = Math.cos(i * 4.8 + level * 1.7) * 30;
      const wz = 52 + ((i * 23 + level * 13) % 58);
      if (!isClearOceanSpot(wx, wz, 5.2, 11.5)) continue;
      const whirlpool = createWhirlpoolMesh();
      const maelstromScale = level >= 55 ? 1.22 : 1.0;
      whirlpool.scale.setScalar(maelstromScale);
      whirlpool.position.set(wx, 0, wz);
      this.scene.add(whirlpool);
      this.whirlpoolMeshes.push({
        mesh: whirlpool,
        pullStrength: 4.5 + Math.min(6.0, level * 0.085),
        pullRadius: level >= 55 ? 11.5 : 9.5,
        spinDir: i % 2 === 0 ? 1 : -1,
        phase: i * 1.9,
      });
      placedObstacles.push({ x: wx, z: wz, r: 5.2 });
    }

    // 8. Sweeping Rogue Wave Walls (Lv 22+, Faster Staggered Sweeps at Lv 70+)
    for (let i = 0; i < cfg.rogueWaveCount; i++) {
      const rwx =
        (cfg.rogueWaveCount === 1 ? 0 : -28 + i * (56 / (cfg.rogueWaveCount - 1))) + Math.sin(level + i) * 5;
      const rwz = 46 + i * 15;
      const wave = createRogueWaveMesh();
      wave.position.set(rwx, 0, rwz);
      this.scene.add(wave);
      this.rogueWaveMeshes.push({
        mesh: wave,
        baseX: rwx,
        speed: (level >= 70 ? 6.4 : 5.0) + Math.min(6.8, (level - 20) * 0.095),
        phase: i * 1.7,
      });
    }

    // 9. Patrolling Sea Hazards (Lv 15+: linear -> orbital -> figure-8 -> slalom sweep)
    for (let i = 0; i < cfg.hazardCount; i++) {
      const hx = Math.cos(i * 4.1 + level) * 32;
      const hz = 48 + ((i * 23) % 62);
      const hazard = createSeaHazardMesh();
      hazard.position.set(hx, 0, hz);
      this.scene.add(hazard);
      const pattern: 'linear' | 'orbit' | 'figure8' | 'slalom_sweep' =
        level >= 75 && i % 2 === 0
          ? 'slalom_sweep'
          : level >= 55
            ? 'figure8'
            : level >= 30
              ? 'orbit'
              : 'linear';
      this.hazardMeshes.push({
        mesh: hazard,
        baseX: hx,
        baseZ: hz,
        phase: i * 1.3,
        pattern,
        range: 5.5 + Math.min(7.5, level * 0.085),
        speed: 0.75 + Math.min(1.25, level * 0.015),
      });
    }

    // Floating Salvage Crates
    for (let i = 0; i < cfg.salvageCount; i++) {
      const sx = -26 + ((i * 23 + level * 5) % 52);
      const sz = 38 + i * 14;
      const crate = createSalvageCrateMesh();
      crate.position.set(sx, 0, sz);
      this.scene.add(crate);
      this.salvageCrates.push({ mesh: crate, collected: false, phase: i * 1.4 });
    }

    // Crab Trap Buoys
    for (let i = 0; i < cfg.crabTrapCount; i++) {
      const cx = (i % 2 === 0 ? -1 : 1) * (14 + ((i * 9 + level * 3) % 26));
      const cz = 46 + i * 13;
      const trap = createCrabTrapBuoyMesh();
      trap.position.set(cx, 0, cz);
      this.scene.add(trap);
      this.crabTraps.push({ mesh: trap, hauled: false, phase: i * 1.1 });
    }

    // Stranded Rescue Boats
    for (let i = 0; i < cfg.rescueCount; i++) {
      const rx = (i === 0 ? -24 : 26) + Math.sin(level + i) * 6;
      const rz = 76 + i * 18;
      const dinghy = createStrandedBoatMesh();
      dinghy.position.set(rx, 0, rz);
      this.scene.add(dinghy);
      this.rescueBoats.push({ mesh: dinghy, rescued: false, phase: i * 2.0 });
    }

    // Offshore Signal Patrol Buoys
    for (let i = 0; i < cfg.buoyPatrolCount; i++) {
      const bx = -28 + i * (56 / Math.max(1, cfg.buoyPatrolCount - 1));
      const bz = 50 + (i % 2 === 0 ? 10 : 32);
      const buoy = createSignalBuoyMesh();
      buoy.position.set(bx, 0, bz);
      this.scene.add(buoy);
      this.patrolBuoys.push({ mesh: buoy, inspected: false, phase: i * 0.9 });
    }

    // VIP Harbor Chef
    if (cfg.hasVipChef) {
      this.vipChefMesh = createVipChefMesh();
      this.vipChefMesh.position.set(LANDMARKS.VIP_CHEF_PICKUP.x, 0.2, LANDMARKS.VIP_CHEF_PICKUP.z);
      this.scene.add(this.vipChefMesh);
    }
  }

  public resetPlayerForNewLevel(): void {
    this.phase = 'HOME_ON_FOOT';
    this.isShipSinking = false;
    this.shipSinkingTimer = 0;
    this.sinkReason = 'fuel';
    this.playerFallingTimer = 0;
    this.playerMesh.visible = true;
    this.playerMesh.position.set(LANDMARKS.HOME_SPAWN.x, 0.25, LANDMARKS.HOME_SPAWN.z);
    this.playerMesh.rotation.set(0, 0, 0);
    this.lastSafeLandPos.set(LANDMARKS.HOME_SPAWN.x, 0.25, LANDMARKS.HOME_SPAWN.z);
    this.carMesh.position.set(LANDMARKS.CAR_SPAWN.x, 0.22, LANDMARKS.CAR_SPAWN.z);
    this.carMesh.rotation.y = Math.PI * 0.5;
    this.harborBoatMesh.position.copy(LANDMARKS.HARBOR_BOAT_DOCK);
    this.harborBoatMesh.rotation.set(0, 0, 0);
    this.mainShipMesh.position.copy(LANDMARKS.MAIN_SHIP_MOORING);
    this.mainShipMesh.rotation.set(0, 0, 0);
    this.rebuildLevelFeatures(this.saveSnapshot.level);
    this.updateAtmosphereForLevel(this.saveSnapshot.level);
  }

  public setJoystickInput(x: number, y: number): void {
    this.joyX = x;
    this.joyY = y;
  }

  public toggleCameraMode(): 'follow' | 'overview' {
    this.cameraMode = this.cameraMode === 'follow' ? 'overview' : 'follow';
    return this.cameraMode;
  }

  public finishFishingTrip(): void {
    if (this.phase !== 'FISHING_MINIGAME') return;
    if (this.saveSnapshot.basket.length > 0) {
      this.phase = 'RETURN_TO_MOORING';
      this.callbacks.onToast('Anchor raised! Steer back to the Harbor Mooring Buoy.');
    } else {
      this.phase = 'SAIL_TO_FISHING_ZONE';
    }
  }

  public quickDockToHarbor(): void {
    const cfg = getLevelConfig(this.saveSnapshot.level);
    if (this.isShipSinking || (cfg.fuelEnabled && this.saveSnapshot.fuel <= 0)) {
      this.callbacks.onToast('Engine dead — out of fuel! Ship is sinking!');
      return;
    }
    if (this.phase === 'SAIL_TO_FISHING_ZONE' || this.phase === 'RETURN_TO_MOORING') {
      this.mainShipMesh.position.copy(LANDMARKS.MAIN_SHIP_MOORING);
      this.mainShipMesh.rotation.set(0, Math.PI, 0);
      this.saveSnapshot = { ...this.saveSnapshot, fuel: getFuelMax(this.saveSnapshot) };
      this.callbacks.onFuelDelta(0, true);
      if (this.saveSnapshot.basket.length > 0) {
        this.phase = 'HARBOR_BOAT_RETURN';
        this.playerMesh.visible = false;
        this.harborBoatMesh.position.set(
          LANDMARKS.MAIN_SHIP_MOORING.x,
          0,
          LANDMARKS.MAIN_SHIP_MOORING.z - 5,
        );
        soundFX.playSplash();
        this.callbacks.onToast('Docked & refueled! Ride the Harbor Boat to the Pier.');
      }
    }
  }

  public triggerPrimaryAction(): void {
    if (this.isPaused) return;
    const prompt = this.computeActivePrompt();
    if (!prompt || !prompt.canInteract) return;

    switch (prompt.zoneId) {
      case 'ENTER_CAR':
        this.phase = 'DRIVING_CAR';
        this.playerMesh.visible = false;
        soundFX.playStep(320);
        this.callbacks.onToast(
          this.vipChefMesh && !this.carryingVip && !this.vipDelivered
            ? 'Pick up the Harbor Chef beside the driveway, then drive to Pier Parking!'
            : 'Driving to Pier Parking Zone!',
        );
        break;
      case 'PARK_CAR':
        this.phase = 'PIER_GEAR_PICKUP';
        this.playerFallingTimer = 0;
        this.playerMesh.visible = true;
        this.playerMesh.position.set(this.carMesh.position.x, 0.25, this.carMesh.position.z + 3.2);
        this.playerMesh.rotation.set(0, 0, 0);
        this.lastSafeLandPos.copy(this.playerMesh.position);
        soundFX.playStep(420);
        if (this.carryingVip) {
          this.carryingVip = false;
          this.vipDelivered = true;
          this.callbacks.onDeliverVip();
        } else {
          this.callbacks.onToast('Parked! Pick up your Rod & Bait at the Pier Shed.');
        }
        break;
      case 'PARK_HOME':
        this.phase = 'HOME_ON_FOOT';
        this.playerFallingTimer = 0;
        this.playerMesh.visible = true;
        this.playerMesh.position.set(LANDMARKS.HOME_SPAWN.x, 0.25, LANDMARKS.HOME_SPAWN.z);
        this.playerMesh.rotation.set(0, 0, 0);
        this.lastSafeLandPos.copy(this.playerMesh.position);
        soundFX.playStep(420);
        break;
      case 'PICKUP_GEAR':
        this.callbacks.onPickupGear();
        this.phase = 'WALK_TO_HARBOR_BOAT';
        soundFX.playStep(540);
        this.callbacks.onToast('Rod & Bait equipped! Walk to the Small Harbor Boat.');
        break;
      case 'BOARD_HARBOR_BOAT':
        this.phase = 'HARBOR_BOAT_RIDE';
        this.playerMesh.visible = false;
        soundFX.playSplash();
        this.callbacks.onToast('Steer the Small Harbor Boat to your Main Fishing Ship.');
        break;
      case 'BOARD_MAIN_SHIP':
        this.phase = 'SAIL_TO_FISHING_ZONE';
        this.isShipSinking = false;
        this.shipSinkingTimer = 0;
        this.sinkReason = 'fuel';
        this.mainShipMesh.rotation.set(0, this.mainShipMesh.rotation.y, 0);
        this.playerMesh.visible = false;
        this.saveSnapshot = { ...this.saveSnapshot, fuel: getFuelMax(this.saveSnapshot) };
        this.callbacks.onFuelDelta(0, true);
        soundFX.playSplash();
        this.callbacks.onToast(getLevelConfig(this.saveSnapshot.level).activityTwist);
        break;
      case 'HAUL_CRAB_TRAP': {
        const trap = this.crabTraps.find(
          (c) =>
            !c.hauled &&
            Math.hypot(this.mainShipMesh.position.x - c.mesh.position.x, this.mainShipMesh.position.z - c.mesh.position.z) <
              6.5,
        );
        if (trap) {
          const ok = this.callbacks.onHaulCrabTrap();
          if (ok) {
            trap.hauled = true;
            trap.mesh.visible = false;
            soundFX.playCatchSuccess();
          }
        }
        break;
      }
      case 'RESCUE_BOAT': {
        const dinghy = this.rescueBoats.find(
          (r) =>
            !r.rescued &&
            Math.hypot(this.mainShipMesh.position.x - r.mesh.position.x, this.mainShipMesh.position.z - r.mesh.position.z) <
              7.8,
        );
        if (dinghy) {
          dinghy.rescued = true;
          dinghy.mesh.visible = false;
          soundFX.playCatchSuccess();
          this.callbacks.onRescueBoat();
        }
        break;
      }
      case 'START_FISHING':
        if (this.saveSnapshot.basket.length >= getBasketCapacity(this.saveSnapshot)) {
          this.callbacks.onToast('Fish Basket is full! Return to Harbor to sell.');
          this.phase = 'RETURN_TO_MOORING';
          return;
        }
        this.phase = 'FISHING_MINIGAME';
        soundFX.playSplash();
        this.callbacks.onStartFishing(this.isShipInFrenzyZone(), this.isShipInDynamicEventZone());
        break;
      case 'HOIST_TREASURE': {
        const chest = this.eventTargets.find(
          (t) =>
            !t.collected &&
            Math.hypot(this.mainShipMesh.position.x - t.mesh.position.x, this.mainShipMesh.position.z - t.mesh.position.z) <
              7.2,
        );
        if (chest) {
          chest.collected = true;
          chest.mesh.visible = false;
          soundFX.playCatchSuccess();
          this.callbacks.onDynamicEventProgress(1);
        }
        break;
      }
      case 'MOOR_MAIN_SHIP':
        this.saveSnapshot = { ...this.saveSnapshot, fuel: getFuelMax(this.saveSnapshot) };
        this.callbacks.onFuelDelta(0, true);
        this.phase = 'HARBOR_BOAT_RETURN';
        this.harborBoatMesh.position.set(
          this.mainShipMesh.position.x,
          0,
          this.mainShipMesh.position.z - 5,
        );
        soundFX.playSplash();
        this.callbacks.onToast('Mooring secured & tank refueled! Ride Harbor Boat to Pier.');
        break;
      case 'DISEMBARK_PIER':
        this.phase = 'DELIVER_TO_MARKET';
        this.playerFallingTimer = 0;
        this.playerMesh.visible = true;
        this.playerMesh.position.set(0, 0.74, 11.5);
        this.playerMesh.rotation.set(0, 0, 0);
        this.lastSafeLandPos.set(0, 0.74, 11.5);
        soundFX.playStep(480);
        this.callbacks.onToast('Carry your Fish Basket to the Fish Market, a built Store, or the Takeaway Counter!');
        break;
      case 'SELL_MARKET':
        this.triggerCounterSalePop();
        this.callbacks.onSellCatch();
        this.phase = 'PIER_GEAR_PICKUP';
        break;
      case 'SELL_TAKEAWAY':
        if (this.takeawayClerk) this.takeawayClerk.coinTimer = 1.8;
        this.callbacks.onSellCatch('Takeaway Cash Counter', 1.1);
        this.phase = 'PIER_GEAR_PICKUP';
        break;
      default:
        if (prompt.zoneId.startsWith('SELL_STORE:')) {
          const storeId = prompt.zoneId.slice('SELL_STORE:'.length);
          const def = STORE_DEFS.find((s) => s.id === storeId);
          this.triggerCounterSalePop();
          this.callbacks.onSellCatch(def?.name ?? 'Coastal Store', 1.15);
          this.phase = 'PIER_GEAR_PICKUP';
        }
        break;
    }
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const active = document.activeElement;
    if (
      active instanceof HTMLInputElement ||
      active instanceof HTMLTextAreaElement ||
      active instanceof HTMLSelectElement
    ) {
      return;
    }
    this.keys.add(e.code);
    if (this.isPaused) return;
    if (e.code === 'Space' || e.code === 'KeyE') {
      if (this.phase !== 'FISHING_MINIGAME') {
        e.preventDefault();
        this.triggerPrimaryAction();
      }
    } else if (e.code === 'KeyC') {
      this.toggleCameraMode();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handleResize = (): void => {
    if (this.disposed || !this.renderer) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private startLoop(): void {
    const afterDraw = (cb: () => void) => {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (this.disposed) return;
      const dt = Math.min(this.clock.getDelta(), 0.08);
      const elapsed = this.clock.elapsedTime;

      if (!this.isPaused) {
        this.updateGameplay(dt, elapsed);
        this.updateCrewRoles(dt, elapsed);
        this.updateCustomerTakeawayQueue(dt, elapsed);
      }
      this.updateEnvironmentAnimations(dt, elapsed);
      this.updateCamera(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private getMovementInput(): { x: number; z: number } {
    let ix = -this.joyX;
    let iz = -this.joyY;
    if (this.keyboardEnabled) {
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix += 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix -= 1;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iz += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iz -= 1;
    }

    const len = Math.hypot(ix, iz);
    if (len > 1) {
      ix /= len;
      iz /= len;
    }
    return { x: ix, z: iz };
  }

  private updateGameplay(dt: number, elapsed: number): void {
    const input = this.getMovementInput();
    const hasInput = Math.hypot(input.x, input.z) > 0.05;
    if (this.hazardCooldown > 0) this.hazardCooldown -= dt;

    const cfg = getLevelConfig(this.saveSnapshot.level);
    this.currentWaveIntensity = cfg.waveIntensity;
    let activeActor: THREE.Object3D = this.playerMesh;
    let moveSpeed = 0;

    if (
      this.phase === 'HOME_ON_FOOT' ||
      this.phase === 'PIER_GEAR_PICKUP' ||
      this.phase === 'WALK_TO_HARBOR_BOAT' ||
      this.phase === 'DELIVER_TO_MARKET'
    ) {
      activeActor = this.playerMesh;
      if (this.playerFallingTimer > 0) {
        this.playerFallingTimer -= dt;
        this.speedDisplay = 0;
        const fallProgress = 1 - Math.max(0, this.playerFallingTimer) / 1.05;
        const waveY = this.getOceanWaveHeightAt(
          this.playerMesh.position.x,
          this.playerMesh.position.z,
          elapsed,
          cfg.waveIntensity,
        );
        this.playerMesh.position.y = THREE.MathUtils.lerp(0.25, waveY - 1.35, Math.min(1, fallProgress * 1.25));
        this.playerMesh.rotation.x = Math.min(Math.PI * 0.48, fallProgress * Math.PI * 0.65);
        this.playerMesh.rotation.z = Math.sin(elapsed * 16) * 0.28;
        if (this.playerFallingTimer <= 0) {
          this.playerFallingTimer = 0;
          this.playerMesh.position.copy(this.lastSafeLandPos);
          this.playerMesh.rotation.set(0, this.playerMesh.rotation.y, 0);
        }
      } else {
        const px = this.playerMesh.position.x;
        const pz = this.playerMesh.position.z;
        if (!this.isPointOverOpenWater(px, pz)) {
          // Record a slightly inset safe shore/pier anchor so rescue never lands on the edge
          if (pz <= 1.25) {
            this.lastSafeLandPos.set(
              THREE.MathUtils.clamp(px, -40, 40),
              0.25,
              Math.min(pz, 0.35),
            );
          } else {
            this.lastSafeLandPos.set(
              THREE.MathUtils.clamp(px, -2.0, 2.0),
              0.74,
              THREE.MathUtils.clamp(pz, -7.5, 14.5),
            );
          }
        }

        moveSpeed = 8.5;
        if (hasInput) {
          _moveVec.set(input.x, 0, input.z).normalize().multiplyScalar(moveSpeed * dt);
          this.playerMesh.position.add(_moveVec);
          this.playerMesh.position.x = THREE.MathUtils.clamp(this.playerMesh.position.x, -42, 42);
          this.playerMesh.position.z = THREE.MathUtils.clamp(this.playerMesh.position.z, -42, 18.5);
          this.playerMesh.rotation.y = this.lerpAngle(this.playerMesh.rotation.y, Math.atan2(input.x, input.z), 12 * dt);

          if (this.isPointOverOpenWater(this.playerMesh.position.x, this.playerMesh.position.z)) {
            this.playerFallingTimer = 1.05;
            this.speedDisplay = 0;
            soundFX.playSplash();
            this.callbacks.onToast('Splash! You fell into the sea — you cannot walk on the ocean!');
          } else {
            const onPier =
              Math.abs(this.playerMesh.position.x) <= 2.95 &&
              this.playerMesh.position.z >= -8.5 &&
              this.playerMesh.position.z <= 16.0;
            this.playerMesh.position.y = (onPier ? 0.74 : 0.25) + Math.abs(Math.sin(elapsed * 12)) * 0.08;
            this.speedDisplay = Math.round(moveSpeed * 1.4);
          }
        } else {
          this.speedDisplay = 0;
        }
      }
    } else if (this.phase === 'DRIVING_CAR') {
      activeActor = this.carMesh;
      const carCfg = CAR_TIERS[this.saveSnapshot.carTier] ?? CAR_TIERS[0];
      moveSpeed = carCfg.speed;
      if (hasInput) {
        _moveVec.set(input.x, 0, input.z).normalize().multiplyScalar(moveSpeed * dt);
        this.carMesh.position.add(_moveVec);
        this.carMesh.position.x = THREE.MathUtils.clamp(this.carMesh.position.x, -44, 44);
        this.carMesh.position.z = THREE.MathUtils.clamp(this.carMesh.position.z, -38, -11.5);
        this.carMesh.rotation.y = this.lerpAngle(this.carMesh.rotation.y, Math.atan2(input.x, input.z), 9 * dt);
        this.speedDisplay = Math.round(moveSpeed * 2.4);
      } else {
        this.speedDisplay = 0;
      }

      // Collide car with coastal road detour barriers (squared-distance fast check)
      for (const b of this.roadBarriers) {
        const dx = this.carMesh.position.x - b.mesh.position.x;
        const dz = this.carMesh.position.z - b.mesh.position.z;
        const minDist = b.radius + 1.35;
        const distSq = dx * dx + dz * dz;
        if (distSq < minDist * minDist && distSq > 0.0001) {
          const dist = Math.sqrt(distSq);
          const push = minDist - dist + 0.25;
          this.carMesh.position.x += (dx / dist) * push;
          this.carMesh.position.z += (dz / dist) * push;
          if (this.hazardCooldown <= 0) {
            this.hazardCooldown = 1.4;
            soundFX.playWarning();
            this.callbacks.onToast('Watch out for coastal road detour cones!');
          }
        }
      }

      // Auto-board VIP Chef when driving near pickup spot
      if (this.vipChefMesh && !this.carryingVip && !this.vipDelivered) {
        const vx = this.carMesh.position.x - LANDMARKS.VIP_CHEF_PICKUP.x;
        const vz = this.carMesh.position.z - LANDMARKS.VIP_CHEF_PICKUP.z;
        if (vx * vx + vz * vz < 30.25) {
          this.carryingVip = true;
          this.vipChefMesh.visible = false;
          soundFX.playStep(600);
          this.callbacks.onToast('Harbor Chef onboard! Drive to Pier Parking to drop them off.');
        }
      }
    } else if (this.phase === 'HARBOR_BOAT_RIDE' || this.phase === 'HARBOR_BOAT_RETURN') {
      activeActor = this.harborBoatMesh;
      moveSpeed = 11.5;
      if (hasInput) {
        _moveVec.set(input.x, 0, input.z).normalize().multiplyScalar(moveSpeed * dt);
        this.harborBoatMesh.position.add(_moveVec);
        this.harborBoatMesh.position.x = THREE.MathUtils.clamp(this.harborBoatMesh.position.x, -30, 30);
        this.harborBoatMesh.position.z = THREE.MathUtils.clamp(this.harborBoatMesh.position.z, 13.5, 34);
        this.harborBoatMesh.rotation.y = this.lerpAngle(this.harborBoatMesh.rotation.y, Math.atan2(input.x, input.z), 8 * dt);
        this.speedDisplay = Math.round(moveSpeed * 1.6);
      } else {
        this.speedDisplay = 0;
      }
    } else if (this.phase === 'SAIL_TO_FISHING_ZONE' || this.phase === 'RETURN_TO_MOORING') {
      activeActor = this.mainShipMesh;
      const shipCfg = SHIP_TIERS[this.saveSnapshot.shipTier] ?? SHIP_TIERS[0];
      const outOfFuel = cfg.fuelEnabled && this.saveSnapshot.fuel <= 0;

      if (outOfFuel || this.isShipSinking) {
        moveSpeed = 0;
        this.speedDisplay = 0;
        if (!this.isShipSinking) {
          this.isShipSinking = true;
          this.sinkReason = 'fuel';
          this.shipSinkingTimer = 2.6;
          soundFX.playWarning();
          soundFX.playSplash();
          this.callbacks.onToast('Out of fuel! Ship lost power and is sinking into the sea!');
        }
        this.shipSinkingTimer -= dt;
        const sinkProgress = THREE.MathUtils.clamp((2.6 - this.shipSinkingTimer) / 2.6, 0, 1);
        const baseWaveY = this.getOceanWaveHeightAt(
          this.mainShipMesh.position.x,
          this.mainShipMesh.position.z,
          elapsed,
          cfg.waveIntensity,
        );
        this.mainShipMesh.position.y = baseWaveY - sinkProgress * 4.4;
        this.mainShipMesh.rotation.z = sinkProgress * 0.72;
        this.mainShipMesh.rotation.x = sinkProgress * 0.44;

        if (this.shipSinkingTimer <= 0) {
          const reason = this.sinkReason;
          this.isShipSinking = false;
          this.shipSinkingTimer = 0;
          this.sinkReason = 'fuel';
          this.mainShipMesh.position.copy(LANDMARKS.MAIN_SHIP_MOORING);
          this.mainShipMesh.rotation.set(0, 0, 0);
          this.harborBoatMesh.position.copy(LANDMARKS.HARBOR_BOAT_DOCK);
          this.harborBoatMesh.rotation.set(0, 0, 0);
          for (const sh of this.sharkMeshes) {
            sh.mesh.position.set(sh.baseX, 0, sh.baseZ);
          }
          this.saveSnapshot = { ...this.saveSnapshot, fuel: getFuelMax(this.saveSnapshot) };
          this.callbacks.onFuelDelta(0, true);
          this.phase = 'PIER_GEAR_PICKUP';
          this.playerFallingTimer = 0;
          this.playerMesh.visible = true;
          this.playerMesh.position.set(0, 0.74, 2.0);
          this.playerMesh.rotation.set(0, 0, 0);
          this.lastSafeLandPos.set(0, 0.74, 2.0);
          soundFX.playSplash();
          this.callbacks.onToast(
            reason === 'shark'
              ? 'Your ship sank from a Shark bite! Coast Guard rescued you back to Harbor.'
              : 'Ship sank on empty fuel! Coast Guard rescued & refueled you at Harbor.',
          );
        }
      } else {
        moveSpeed = shipCfg.speed;

        if (cfg.currentStrength > 0 && this.mainShipMesh.position.z > 40) {
          const surge = cfg.level >= 80 ? 1 + 0.5 * Math.sin(elapsed * 1.1) : 1;
          const drift = (Math.sin(elapsed * 0.45) + (cfg.level >= 28 ? Math.cos(elapsed * 0.28) * 0.55 : 0)) * surge;
          this.mainShipMesh.position.x += drift * cfg.currentStrength * dt;
        }

        if (hasInput) {
          _moveVec.set(input.x, 0, input.z).normalize().multiplyScalar(moveSpeed * dt);
          this.mainShipMesh.position.add(_moveVec);
          this.mainShipMesh.rotation.y = this.lerpAngle(this.mainShipMesh.rotation.y, Math.atan2(input.x, input.z), 6 * dt);
          this.speedDisplay = Math.round(moveSpeed * 1.8);

          if (cfg.fuelEnabled && this.saveSnapshot.fuel > 0) {
            this.fuelAccum += dt * 2.2;
            if (this.fuelAccum >= 1) {
              const drop = Math.floor(this.fuelAccum);
              this.fuelAccum -= drop;
              this.callbacks.onFuelDelta(-drop);
            }
          }
        } else {
          this.speedDisplay = 0;
        }

        this.mainShipMesh.position.x = THREE.MathUtils.clamp(this.mainShipMesh.position.x, -56, 56);
        this.mainShipMesh.position.z = THREE.MathUtils.clamp(this.mainShipMesh.position.z, 26, 128);

        const sx = this.mainShipMesh.position.x;
        const sz = this.mainShipMesh.position.z;

      // Auto-scoop Salvage Crates on touch
      for (const crate of this.salvageCrates) {
        if (crate.collected) continue;
        const dx = sx - crate.mesh.position.x;
        const dz = sz - crate.mesh.position.z;
        if (dx * dx + dz * dz < 31.36) {
          crate.collected = true;
          crate.mesh.visible = false;
          soundFX.playCatchSuccess();
          this.callbacks.onSalvageCrate(18 + cfg.level * 6);
        }
      }

      // Auto-check Offshore Signal Buoys on sail-through
      for (const buoy of this.patrolBuoys) {
        if (buoy.inspected) continue;
        const dx = sx - buoy.mesh.position.x;
        const dz = sz - buoy.mesh.position.z;
        if (dx * dx + dz * dz < 46.24) {
          buoy.inspected = true;
          const ring = buoy.mesh.getObjectByName('BuoyRing') as THREE.Mesh | undefined;
          const lantern = buoy.mesh.getObjectByName('BuoyLantern') as THREE.Mesh | undefined;
          if (ring) (ring.material as THREE.MeshBasicMaterial).color.set('#22c55e');
          if (lantern) {
            const lm = lantern.material as THREE.MeshStandardMaterial;
            lm.color.set('#4ade80');
            lm.emissive.set('#22c55e');
          }
          soundFX.playStep(640);
          this.callbacks.onPatrolBuoy();
        }
      }

      // Dynamic Ocean Event interactions
      if (this.activeOceanEvent) {
        const triggerDistSq = this.activeOceanEvent.type === 'OIL_SPILL_CLEANUP' ? 31.36 : 17.64;
        for (const target of this.eventTargets) {
          if (target.collected) continue;
          const dx = sx - target.mesh.position.x;
          const dz = sz - target.mesh.position.z;
          if (dx * dx + dz * dz < triggerDistSq) {
            target.collected = true;
            target.mesh.visible = false;
            soundFX.playCatchSuccess();
            this.callbacks.onDynamicEventProgress(1);
          }
        }
      }

      // Rock & Iceberg Reef Collisions (squared-distance guard)
      for (const r of this.rockMeshes) {
        const dx = sx - r.mesh.position.x;
        const dz = sz - r.mesh.position.z;
        const minDist = r.radius + 2.2;
        const distSq = dx * dx + dz * dz;
        if (distSq < minDist * minDist && distSq > 0.0001) {
          const dist = Math.sqrt(distSq);
          const push = minDist - dist + 0.4;
          this.mainShipMesh.position.x += (dx / dist) * push;
          this.mainShipMesh.position.z += (dz / dist) * push;
          if (this.hazardCooldown <= 0) {
            this.hazardCooldown = 1.4;
            soundFX.playWarning();
            this.callbacks.onToast('Watch out for rocky reefs!');
          }
        }
      }

      // Drifting Timber Flotsam Collisions (Lv 5+)
      for (const fl of this.flotsamMeshes) {
        const dx = sx - fl.mesh.position.x;
        const dz = sz - fl.mesh.position.z;
        const distSq = dx * dx + dz * dz;
        if (distSq < 11.56 && distSq > 0.0001) {
          const dist = Math.sqrt(distSq);
          const push = 3.4 - dist + 0.5;
          this.mainShipMesh.position.x += (dx / dist) * push;
          this.mainShipMesh.position.z += (dz / dist) * push;
          if (this.hazardCooldown <= 0) {
            this.hazardCooldown = 1.5;
            soundFX.playWarning();
            this.callbacks.onToast('Bumped drifting flotsam! Watch the shipping lanes.');
          }
        }
      }

      // Whirlpool Vortex Pull & Core Spin (Lv 10+, Stronger Maelstroms at Lv 55+)
      for (const wp of this.whirlpoolMeshes) {
        const dx = wp.mesh.position.x - sx;
        const dz = wp.mesh.position.z - sz;
        const distSq = dx * dx + dz * dz;
        const pullRadSq = wp.pullRadius * wp.pullRadius;
        if (distSq < pullRadSq && distSq > 0.16) {
          const dist = Math.sqrt(distSq);
          const pull = (1 - dist / wp.pullRadius) * wp.pullStrength * dt;
          this.mainShipMesh.position.x += (dx / dist) * pull;
          this.mainShipMesh.position.z += (dz / dist) * pull;
          if (dist < 3.6) {
            this.mainShipMesh.rotation.y += dt * 2.4 * wp.spinDir;
            if (this.hazardCooldown <= 0) {
              this.hazardCooldown = 1.8;
              soundFX.playWarning();
              if (cfg.fuelEnabled) this.callbacks.onFuelDelta(-2);
              this.callbacks.onToast('Caught in Whirlpool vortex! Steer full throttle out!');
            }
          }
        }
      }

      // Sweeping Rogue Wave Wall Pushback (Lv 22+)
      for (const rw of this.rogueWaveMeshes) {
        const dx = sx - rw.mesh.position.x;
        const dz = sz - rw.mesh.position.z;
        if (Math.abs(dx) < 7.4 && Math.abs(dz) < 2.2) {
          this.mainShipMesh.position.z = Math.max(28, this.mainShipMesh.position.z - 16 * dt);
          this.mainShipMesh.position.x += (dx >= 0 ? 1 : -1) * 5.5 * dt;
          if (this.hazardCooldown <= 0) {
            this.hazardCooldown = 1.7;
            soundFX.playWarning();
            this.callbacks.onToast('Rogue Wave crest hit! Steer around the oncoming swell!');
          }
        }
      }

      // Patrolling Sea Hazard Knockback & Fuel Drain (Lv 15+)
      for (const h of this.hazardMeshes) {
        const dx = sx - h.mesh.position.x;
        const dz = sz - h.mesh.position.z;
        const distSq = dx * dx + dz * dz;
        if (distSq < 9.61 && distSq > 0.0001) {
          const dist = Math.sqrt(distSq);
          const push = 3.1 - dist + 0.9;
          this.mainShipMesh.position.x += (dx / dist) * push;
          this.mainShipMesh.position.z += (dz / dist) * push;
          if (this.hazardCooldown <= 0) {
            this.hazardCooldown = 1.9;
            soundFX.playWarning();
            if (cfg.fuelEnabled) this.callbacks.onFuelDelta(cfg.level >= 75 ? -5 : -3);
            this.callbacks.onToast('Sea hazard strike! Evade patrolling buoys.');
          }
        }
      }

      // Giant Whale Collisions (Heavy hull knockback)
      for (const wh of this.whaleMeshes) {
        const dx = sx - wh.mesh.position.x;
        const dz = sz - wh.mesh.position.z;
        const distSq = dx * dx + dz * dz;
        if (distSq < 33.64 && distSq > 0.0001) {
          const dist = Math.sqrt(distSq);
          const push = 5.8 - dist + 0.85;
          this.mainShipMesh.position.x += (dx / dist) * push;
          this.mainShipMesh.position.z += (dz / dist) * push;
          if (this.hazardCooldown <= 0) {
            this.hazardCooldown = 1.6;
            soundFX.playWarning();
            soundFX.playSplash();
            this.callbacks.onToast('Whoa! Watch out for the giant Whale in the shipping lane!');
          }
        }
      }

      // Prowling Shark Stalking & Bite-to-Sink Hazard!
      for (const sh of this.sharkMeshes) {
        const dx = sx - sh.mesh.position.x;
        const dz = sz - sh.mesh.position.z;
        const distSq = dx * dx + dz * dz;

        if (sz > 38 && distSq < sh.chaseRange * sh.chaseRange) {
          const dist = Math.sqrt(Math.max(0.0001, distSq));
          if (dist < 3.85) {
            // Shark bit the ship -> trigger sinking!
            this.isShipSinking = true;
            this.sinkReason = 'shark';
            this.shipSinkingTimer = 2.6;
            this.speedDisplay = 0;
            soundFX.playWarning();
            soundFX.playSplash();
            this.callbacks.onToast('CHOMP! A Shark bit your ship — you are sinking!');
            break;
          }
          const step = sh.speed * dt;
          sh.mesh.position.x += (dx / dist) * step;
          sh.mesh.position.z += (dz / dist) * step;
          sh.mesh.rotation.y = this.lerpAngle(sh.mesh.rotation.y, Math.atan2(dx, dz), 7 * dt);
        }
      }
      }
    } else if (this.phase === 'FISHING_MINIGAME') {
      activeActor = this.mainShipMesh;
      this.speedDisplay = 0;
    }

    const showSellRings = this.phase === 'DELIVER_TO_MARKET';
    for (const def of STORE_DEFS) {
      if ((this.saveSnapshot.builtStores[def.id] || 0) > 0) {
        const grp = this.storeGroups.get(def.id);
        const ring = grp?.getObjectByName('StoreSellRing');
        if (ring) ring.visible = showSellRings;
      }
    }
    if (this.takeawayCounterMesh) {
      const tRing = this.takeawayCounterMesh.getObjectByName('StoreSellRing');
      if (tRing) tRing.visible = showSellRings;
    }

    this.harborBoatMesh.position.y =
      this.getOceanWaveHeightAt(
        this.harborBoatMesh.position.x,
        this.harborBoatMesh.position.z,
        elapsed,
        cfg.waveIntensity,
      ) + 0.04;
    this.harborBoatMesh.rotation.z = Math.sin(elapsed * 2.1) * (0.03 + cfg.waveIntensity * 0.04);

    if (!this.isShipSinking) {
      this.mainShipMesh.position.y =
        this.getOceanWaveHeightAt(
          this.mainShipMesh.position.x,
          this.mainShipMesh.position.z,
          elapsed,
          cfg.waveIntensity,
        ) + 0.06;
      this.mainShipMesh.rotation.z = Math.sin(elapsed * 1.6) * (0.03 + cfg.waveIntensity * 0.08);
      this.mainShipMesh.rotation.x = Math.cos(elapsed * 1.4) * (0.02 + cfg.waveIntensity * 0.06);
    }

    if (elapsed - this.lastHudPush > 0.065) {
      this.lastHudPush = elapsed;
      this.emitHudSnapshot(activeActor, cfg);
    }
  }

  private emitHudSnapshot(activeActor: THREE.Object3D, cfg: ReturnType<typeof getLevelConfig>): void {
    const prompt = this.computeActivePrompt();
    const target = this.getObjectiveWorldPosition();
    this.beaconGroup.position.set(target.x, 0, target.z);
    const dist = Math.round(Math.hypot(activeActor.position.x - target.x, activeActor.position.z - target.z));

    const inFrenzy = this.isShipInFrenzyZone();
    const inDynEvent = this.isShipInDynamicEventZone();
    const inZone = this.isShipInFishingZone() || inFrenzy || inDynEvent;
    const { objectiveText, subObjectiveText } = this.getObjectiveText(cfg);

    let nearHazardWarning: string | null = null;
    if (this.phase === 'SAIL_TO_FISHING_ZONE' || this.phase === 'RETURN_TO_MOORING') {
      const sx = this.mainShipMesh.position.x;
      const sz = this.mainShipMesh.position.z;
      const nearWhirlpool = this.whirlpoolMeshes.some((w) => {
        const dx = sx - w.mesh.position.x;
        const dz = sz - w.mesh.position.z;
        const r = w.pullRadius + 0.5;
        return dx * dx + dz * dz < r * r;
      });
      const nearWave = this.rogueWaveMeshes.some(
        (rw) => Math.abs(sx - rw.mesh.position.x) < 9.0 && Math.abs(sz - rw.mesh.position.z) < 7.5,
      );
      const nearPatrol = this.hazardMeshes.some((h) => {
        const dx = sx - h.mesh.position.x;
        const dz = sz - h.mesh.position.z;
        return dx * dx + dz * dz < 56.25;
      });

      const nearShark = this.sharkMeshes.some((sh) => {
        const dx = sx - sh.mesh.position.x;
        const dz = sz - sh.mesh.position.z;
        return dx * dx + dz * dz < 400; // < 20m
      });
      const nearWhale = this.whaleMeshes.some((wh) => {
        const dx = sx - wh.mesh.position.x;
        const dz = sz - wh.mesh.position.z;
        return dx * dx + dz * dz < 196; // < 14m
      });

      if (this.isShipSinking) {
        nearHazardWarning =
          this.sinkReason === 'shark' ? 'SHARK ATTACK — Ship Sinking!' : 'OUT OF FUEL — Ship Sinking!';
      } else if (nearShark) {
        nearHazardWarning = 'DANGER: Great White Shark Stalking Nearby!';
      } else if (nearWhale) {
        nearHazardWarning = 'Giant Whale Crossing Ahead!';
      } else if (nearWhirlpool) {
        nearHazardWarning = 'Whirlpool Vortex Pull Nearby!';
      } else if (nearWave) {
        nearHazardWarning = 'Rogue Wave Approaching Ahead!';
      } else if (nearPatrol) {
        nearHazardWarning = 'Patrolling Sea Hazard Nearby!';
      } else if (cfg.fuelEnabled && this.saveSnapshot.fuel <= 0) {
        nearHazardWarning = 'OUT OF FUEL — Ship Sinking!';
      } else if (inDynEvent && this.activeOceanEvent) {
        nearHazardWarning = `Ocean Event Zone: ${this.activeOceanEvent.title}!`;
      } else if (inFrenzy) {
        nearHazardWarning = 'Golden Frenzy Ring Active! (Double-Speed Bites)';
      } else if (cfg.currentStrength > 0 && sz > 40) {
        nearHazardWarning = `${cfg.weather} · Current ${cfg.currentStrength.toFixed(1)} kt`;
      }
    }

    this.callbacks.onHudUpdate({
      phase: this.phase,
      objectiveText,
      subObjectiveText,
      prompt,
      speedKnotsOrKmh: this.speedDisplay,
      distanceToTarget: dist,
      inFishingZone: inZone,
      inFrenzyZone: inFrenzy,
      inDynamicEventZone: inDynEvent,
      carryingVip: this.carryingVip,
      nearHazardWarning,
      isShipSinking: this.isShipSinking,
      cameraMode: this.cameraMode,
      activeEvent: this.activeOceanEvent,
    });
  }

  private isPointOverOpenWater(x: number, z: number): boolean {
    if (z <= 1.25) return false;
    const onPier = Math.abs(x) <= 2.85 && z <= 16.0;
    const onGearShedApron = x >= -4.2 && x <= 0 && z <= 3.6;
    return !onPier && !onGearShedApron;
  }

  private getOceanWaveHeightAt(worldX: number, worldZ: number, elapsed: number, waveIntensity: number): number {
    if (worldZ <= 1.2) return -0.14;
    const amp = 0.24 + waveIntensity * 0.62;
    const shoreFactor = THREE.MathUtils.clamp((worldZ - 1.2) / 22, 0.16, 1);
    const localAmp = amp * shoreFactor;
    let h =
      Math.sin(worldX * 0.11 + elapsed * 2.0) * localAmp +
      Math.cos(worldZ * 0.13 - elapsed * 1.65) * localAmp * 0.8 +
      Math.sin((worldX + worldZ) * 0.075 + elapsed * 2.4) * (localAmp * 0.42);
    if (worldZ < 18) {
      h = Math.min(h, 0.42);
    }
    return h;
  }

  private isShipInDynamicEventZone(): boolean {
    if (!this.activeOceanEvent || this.activeOceanEvent.type !== 'RARE_TUNA_SCHOOL') return false;
    const dx = this.mainShipMesh.position.x - this.activeOceanEvent.x;
    const dz = this.mainShipMesh.position.z - this.activeOceanEvent.z;
    return dx * dx + dz * dz < 73.96;
  }

  private isShipInFrenzyZone(): boolean {
    if (!this.frenzyZoneMesh || !this.frenzyZoneMesh.visible) return false;
    const dx = this.mainShipMesh.position.x - this.frenzyZoneMesh.position.x;
    const dz = this.mainShipMesh.position.z - this.frenzyZoneMesh.position.z;
    return dx * dx + dz * dz < 60.84;
  }

  private isShipInFishingZone(): boolean {
    const sx = this.mainShipMesh.position.x;
    const sz = this.mainShipMesh.position.z;
    for (const fz of FISHING_ZONES) {
      const dx = sx - fz.x;
      const dz = sz - fz.z;
      if (dx * dx + dz * dz < 51.84) return true;
    }
    return false;
  }

  private getNearestFishingZone(): THREE.Vector3 {
    if (this.frenzyZoneMesh && this.frenzyZoneMesh.visible) {
      return this.frenzyZoneMesh.position;
    }
    let best = FISHING_ZONES[0];
    let bestD = Infinity;
    for (const fz of FISHING_ZONES) {
      const d = Math.hypot(this.mainShipMesh.position.x - fz.x, this.mainShipMesh.position.z - fz.z);
      if (d < bestD) {
        bestD = d;
        best = fz;
      }
    }
    return best;
  }

  private getObjectiveWorldPosition(): THREE.Vector3 {
    switch (this.phase) {
      case 'HOME_ON_FOOT':
        return this.carMesh.position;
      case 'DRIVING_CAR':
        if (this.vipChefMesh && !this.carryingVip && !this.vipDelivered) {
          return LANDMARKS.VIP_CHEF_PICKUP;
        }
        return LANDMARKS.PIER_PARKING;
      case 'PIER_GEAR_PICKUP':
        return LANDMARKS.GEAR_SHED;
      case 'WALK_TO_HARBOR_BOAT':
        return LANDMARKS.HARBOR_BOAT_DOCK;
      case 'HARBOR_BOAT_RIDE':
        return this.mainShipMesh.position;
      case 'SAIL_TO_FISHING_ZONE': {
        if (this.activeOceanEvent) {
          if (this.activeOceanEvent.type === 'RARE_TUNA_SCHOOL') {
            _eventTargetPos.set(this.activeOceanEvent.x, 0, this.activeOceanEvent.z);
            return _eventTargetPos;
          }
          const nextEvtTarget = this.eventTargets.find((t) => !t.collected);
          if (nextEvtTarget) return nextEvtTarget.mesh.position;
        }
        const nextSalvage = this.salvageCrates.find((s) => !s.collected);
        if (nextSalvage) return nextSalvage.mesh.position;
        const nextTrap = this.crabTraps.find((c) => !c.hauled);
        if (nextTrap) return nextTrap.mesh.position;
        const nextRescue = this.rescueBoats.find((r) => !r.rescued);
        if (nextRescue) return nextRescue.mesh.position;
        const nextBuoy = this.patrolBuoys.find((b) => !b.inspected);
        if (nextBuoy) return nextBuoy.mesh.position;
        return this.getNearestFishingZone();
      }
      case 'FISHING_MINIGAME':
        return this.mainShipMesh.position;
      case 'RETURN_TO_MOORING':
        return LANDMARKS.MAIN_SHIP_MOORING;
      case 'HARBOR_BOAT_RETURN':
        return LANDMARKS.HARBOR_BOAT_DOCK;
      case 'DELIVER_TO_MARKET':
        return LANDMARKS.FISH_MARKET;
    }
  }

  private getObjectiveText(cfg: ReturnType<typeof getLevelConfig>): { objectiveText: string; subObjectiveText: string } {
    switch (this.phase) {
      case 'HOME_ON_FOOT':
        return { objectiveText: 'Step 1: Get into your Car', subObjectiveText: 'Walk to your parked car on the driveway' };
      case 'DRIVING_CAR':
        if (this.vipChefMesh && !this.carryingVip && !this.vipDelivered) {
          return { objectiveText: 'VIP Commute: Pick Up Harbor Chef', subObjectiveText: 'Pull up beside the Harbor Chef waiting by the driveway' };
        }
        return {
          objectiveText: this.carryingVip ? 'VIP Commute: Drop Chef at Pier Parking' : 'Step 1: Drive to Pier Parking',
          subObjectiveText: 'Follow the coastal road to the yellow Pier Parking zone',
        };
      case 'PIER_GEAR_PICKUP':
        return { objectiveText: 'Step 2: Pick Up Rod & Bait', subObjectiveText: 'Walk down the pier to the blue Gear Shed' };
      case 'WALK_TO_HARBOR_BOAT':
        return { objectiveText: 'Step 2: Board Small Harbor Boat', subObjectiveText: 'Head to the end of the wooden pier to board your harbor skiff' };
      case 'HARBOR_BOAT_RIDE':
        return { objectiveText: 'Step 2: Ride to Main Fishing Ship', subObjectiveText: 'Steer the Harbor Boat out to your moored Main Ship' };
      case 'SAIL_TO_FISHING_ZONE': {
        const remSalvage = this.salvageCrates.filter((s) => !s.collected).length;
        const remTraps = this.crabTraps.filter((c) => !c.hauled).length;
        const remRescue = this.rescueBoats.filter((r) => !r.rescued).length;
        const remBuoys = this.patrolBuoys.filter((b) => !b.inspected).length;
        if (remSalvage > 0) return { objectiveText: `Activity: Scoop ${remSalvage} Salvage Crate(s)`, subObjectiveText: 'Sail over glowing amber Salvage Crates, then fish!' };
        if (remTraps > 0) return { objectiveText: `Activity: Haul ${remTraps} Crab Trap Buoy(s)`, subObjectiveText: 'Pull next to red-and-white Crab Buoys and press Space' };
        if (remRescue > 0) return { objectiveText: `Activity: Rescue Stranded Boat (${remRescue})`, subObjectiveText: 'Follow the orange distress flare and press Space to rescue' };
        if (remBuoys > 0) return { objectiveText: `Activity: Patrol ${remBuoys} Signal Buoy(s)`, subObjectiveText: 'Sail through glowing amber Signal Buoys to chart the lane' };
        return {
          objectiveText: `Step 3: ${cfg.activityTitle}`,
          subObjectiveText: cfg.hasFrenzyZone
            ? 'Steer into the moving Golden Frenzy Ring or a cyan Fishing Zone'
            : 'Steer into a glowing cyan Fishing Ring and Drop Anchor',
        };
      }
      case 'FISHING_MINIGAME':
        return { objectiveText: `Step 3: ${cfg.activityTitle}`, subObjectiveText: cfg.activityTwist };
      case 'RETURN_TO_MOORING':
        return { objectiveText: 'Step 4: Return to Harbor Mooring', subObjectiveText: 'Sail back to the yellow Mooring Buoy near the pier' };
      case 'HARBOR_BOAT_RETURN':
        return { objectiveText: 'Step 4: Shuttle Back to Pier', subObjectiveText: 'Steer the Small Harbor Boat back to the pier dock' };
      case 'DELIVER_TO_MARKET':
        return {
          objectiveText: 'Step 4: Sell Catch at Market, Store, or Counter',
          subObjectiveText: 'Deliver to Fish Market, any built Fish Store (+15%), or the Takeaway Cash Counter',
        };
    }
  }

  private computeActivePrompt(): ActivePrompt | null {
    if (this.isShipSinking || this.playerFallingTimer > 0) return null;
    switch (this.phase) {
      case 'HOME_ON_FOOT':
        if (this.playerMesh.position.distanceTo(this.carMesh.position) < 5.0)
          return { label: 'Your Coastal Car', actionText: 'Enter Car', canInteract: true, zoneId: 'ENTER_CAR' };
        return null;
      case 'DRIVING_CAR':
        if (Math.hypot(this.carMesh.position.x - LANDMARKS.PIER_PARKING.x, this.carMesh.position.z - LANDMARKS.PIER_PARKING.z) < 6.0)
          return {
            label: 'Pier Parking Zone',
            actionText: this.carryingVip ? 'Drop Off Chef & Exit' : 'Park & Exit Car',
            canInteract: true,
            zoneId: 'PARK_CAR',
          };
        if (Math.hypot(this.carMesh.position.x - LANDMARKS.CAR_SPAWN.x, this.carMesh.position.z - LANDMARKS.CAR_SPAWN.z) < 5.0)
          return { label: 'Home Driveway', actionText: 'Park at Home', canInteract: true, zoneId: 'PARK_HOME' };
        return null;
      case 'PIER_GEAR_PICKUP':
        if (Math.hypot(this.playerMesh.position.x - LANDMARKS.GEAR_SHED.x, this.playerMesh.position.z - LANDMARKS.GEAR_SHED.z) < 4.6)
          return { label: 'Bait & Rod Shed', actionText: 'Grab Rod & Bait', canInteract: true, zoneId: 'PICKUP_GEAR' };
        if (this.playerMesh.position.distanceTo(this.carMesh.position) < 4.2)
          return { label: 'Parked Car', actionText: 'Enter Car', canInteract: true, zoneId: 'ENTER_CAR' };
        return null;
      case 'WALK_TO_HARBOR_BOAT':
        if (Math.hypot(this.playerMesh.position.x - this.harborBoatMesh.position.x, this.playerMesh.position.z - this.harborBoatMesh.position.z) < 4.8)
          return { label: 'Small Harbor Boat', actionText: 'Board Harbor Boat', canInteract: true, zoneId: 'BOARD_HARBOR_BOAT' };
        return null;
      case 'HARBOR_BOAT_RIDE':
        if (Math.hypot(this.harborBoatMesh.position.x - this.mainShipMesh.position.x, this.harborBoatMesh.position.z - this.mainShipMesh.position.z) < 7.0)
          return { label: 'Main Fishing Vessel', actionText: 'Board Main Ship', canInteract: true, zoneId: 'BOARD_MAIN_SHIP' };
        return null;
      case 'SAIL_TO_FISHING_ZONE': {
        const nearTrap = this.crabTraps.find(
          (c) =>
            !c.hauled &&
            Math.hypot(this.mainShipMesh.position.x - c.mesh.position.x, this.mainShipMesh.position.z - c.mesh.position.z) <
              6.5,
        );
        if (nearTrap) {
          return { label: 'Reef Crab Trap Buoy', actionText: 'Haul Crab Trap', canInteract: true, zoneId: 'HAUL_CRAB_TRAP' };
        }
        const nearRescue = this.rescueBoats.find(
          (r) =>
            !r.rescued &&
            Math.hypot(this.mainShipMesh.position.x - r.mesh.position.x, this.mainShipMesh.position.z - r.mesh.position.z) <
              7.8,
        );
        if (nearRescue) {
          return { label: 'Stranded Fisher Dinghy', actionText: 'Rescue Fisher', canInteract: true, zoneId: 'RESCUE_BOAT' };
        }
        if (this.activeOceanEvent?.type === 'SUNKEN_TREASURE_HUNT') {
          const nearChest = this.eventTargets.find(
            (t) =>
              !t.collected &&
              Math.hypot(this.mainShipMesh.position.x - t.mesh.position.x, this.mainShipMesh.position.z - t.mesh.position.z) <
                7.2,
          );
          if (nearChest) {
            return { label: 'Sunken Treasure Chest', actionText: 'Hoist Treasure Chest', canInteract: true, zoneId: 'HOIST_TREASURE' };
          }
        }
        if (this.isShipInFishingZone() || this.isShipInFrenzyZone() || this.isShipInDynamicEventZone()) {
          return {
            label: this.isShipInDynamicEventZone()
              ? 'Rare Tuna School'
              : this.isShipInFrenzyZone()
                ? 'Golden Frenzy Ring'
                : 'Fishing Zone',
            actionText: this.isShipInDynamicEventZone() ? 'Fish Rare Tuna!' : 'Drop Anchor & Fish',
            canInteract: true,
            zoneId: 'START_FISHING',
          };
        }
        if (
          Math.hypot(
            this.mainShipMesh.position.x - LANDMARKS.MAIN_SHIP_MOORING.x,
            this.mainShipMesh.position.z - LANDMARKS.MAIN_SHIP_MOORING.z,
          ) < 7.5 &&
          this.saveSnapshot.basket.length > 0
        ) {
          return { label: 'Harbor Mooring', actionText: 'Moor & Unload', canInteract: true, zoneId: 'MOOR_MAIN_SHIP' };
        }
        return null;
      }
      case 'RETURN_TO_MOORING':
        if (Math.hypot(this.mainShipMesh.position.x - LANDMARKS.MAIN_SHIP_MOORING.x, this.mainShipMesh.position.z - LANDMARKS.MAIN_SHIP_MOORING.z) < 7.8)
          return { label: 'Harbor Mooring', actionText: 'Moor & Unload', canInteract: true, zoneId: 'MOOR_MAIN_SHIP' };
        return null;
      case 'HARBOR_BOAT_RETURN':
        if (Math.hypot(this.harborBoatMesh.position.x - LANDMARKS.HARBOR_BOAT_DOCK.x, this.harborBoatMesh.position.z - LANDMARKS.HARBOR_BOAT_DOCK.z) < 5.5)
          return { label: 'Harbor Pier Dock', actionText: 'Step onto Pier', canInteract: true, zoneId: 'DISEMBARK_PIER' };
        return null;
      case 'DELIVER_TO_MARKET': {
        const px = this.playerMesh.position.x;
        const pz = this.playerMesh.position.z;
        const mx = px - LANDMARKS.FISH_MARKET.x;
        const mz = pz - LANDMARKS.FISH_MARKET.z;
        if (mx * mx + mz * mz < 33.64) {
          return { label: 'Fish Market Stall', actionText: 'Sell Fish Catch', canInteract: true, zoneId: 'SELL_MARKET' };
        }
        const tx = px - LANDMARKS.TAKEAWAY_COUNTER.x;
        const tz = pz - (LANDMARKS.TAKEAWAY_COUNTER.z + 2.6);
        if (tx * tx + tz * tz < 23.04) {
          return {
            label: 'Takeaway Cash Counter',
            actionText: 'Sell at Cash Counter (+10%)',
            canInteract: true,
            zoneId: 'SELL_TAKEAWAY',
          };
        }
        for (const def of STORE_DEFS) {
          if ((this.saveSnapshot.builtStores[def.id] || 0) <= 0) continue;
          const sx = px - def.plotPosition.x;
          const sz = pz - (def.plotPosition.z + 3.8);
          if (sx * sx + sz * sz < 23.04) {
            return {
              label: def.name,
              actionText: 'Sell Fish at Store (+15%)',
              canInteract: true,
              zoneId: `SELL_STORE:${def.id}`,
            };
          }
        }
        return null;
      }
      default:
        return null;
    }
  }

  private updateEnvironmentAnimations(dt: number, elapsed: number): void {
    if (this.waterTex) {
      this.waterTex.offset.y = (elapsed * 0.085) % 1;
      this.waterTex.offset.x = (Math.sin(elapsed * 0.4) * 0.12 + elapsed * 0.025) % 1;
    }

    if (this.waterMesh) {
      const posAttr = this.waterMesh.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i);
        const worldZ = posAttr.getZ(i) + 125;
        posAttr.setY(i, this.getOceanWaveHeightAt(vx, worldZ, elapsed, this.currentWaveIntensity));
      }
      posAttr.needsUpdate = true;
      this.waterMesh.geometry.computeVertexNormals();
    }

    this.beaconArrow.position.y = 4.0 + Math.sin(elapsed * 3.8) * 0.55;
    this.beaconArrow.rotation.y = elapsed * 1.8;
    const ringScale = 1 + Math.sin(elapsed * 3.2) * 0.12;
    this.beaconRing.scale.set(ringScale, ringScale, 1);

    if (this.frenzyZoneMesh && this.frenzyZoneMesh.visible) {
      this.frenzyZoneMesh.position.x = Math.sin(elapsed * 0.2) * 30;
      this.frenzyZoneMesh.position.z = 74 + Math.cos(elapsed * 0.15) * 20;
    }

    if (this.eventZoneGroup) {
      this.eventZoneGroup.rotation.y += dt * 0.9;
      this.eventZoneGroup.position.y = Math.sin(elapsed * 2.4) * 0.15;
    }

    for (const et of this.eventTargets) {
      if (et.collected) continue;
      et.mesh.position.y = Math.sin(elapsed * 2.3 + et.phase) * 0.18;
      et.mesh.rotation.y += dt * 0.5;
    }

    for (const s of this.salvageCrates) {
      if (s.collected) continue;
      s.mesh.position.y = Math.sin(elapsed * 2.5 + s.phase) * 0.18;
      s.mesh.rotation.y += dt * 0.6;
    }

    for (const c of this.crabTraps) {
      if (c.hauled) continue;
      c.mesh.position.y = Math.sin(elapsed * 2.8 + c.phase) * 0.15;
      c.mesh.rotation.z = Math.sin(elapsed * 2.1 + c.phase) * 0.12;
    }

    for (const r of this.rescueBoats) {
      if (r.rescued) continue;
      r.mesh.position.y = Math.sin(elapsed * 2.2 + r.phase) * 0.2;
    }

    for (const b of this.patrolBuoys) {
      b.mesh.position.y = Math.sin(elapsed * 2.0 + b.phase) * 0.15;
    }

    for (const zf of this.zoneFish) {
      zf.angle += dt * 1.3;
      zf.mesh.position.set(
        zf.center.x + Math.cos(zf.angle) * zf.r,
        0.15 + Math.max(0, Math.sin(elapsed * 3 + zf.angle)) * 0.45,
        zf.center.z + Math.sin(zf.angle) * zf.r,
      );
      zf.mesh.rotation.y = -zf.angle;
    }

    for (const fl of this.flotsamMeshes) {
      fl.mesh.position.x = fl.baseX + Math.sin(elapsed * fl.speed + fl.phase) * fl.ampX;
      fl.mesh.position.y = Math.sin(elapsed * 2.2 + fl.phase) * 0.14;
      fl.mesh.rotation.z = Math.sin(elapsed * 1.8 + fl.phase) * 0.08;
    }

    for (const wp of this.whirlpoolMeshes) {
      const outer = wp.mesh.getObjectByName('OuterVortex');
      const inner = wp.mesh.getObjectByName('InnerVortex');
      if (outer) outer.rotation.y += dt * 1.8 * wp.spinDir;
      if (inner) inner.rotation.y -= dt * 3.1 * wp.spinDir;
    }

    for (const rw of this.rogueWaveMeshes) {
      rw.mesh.position.z -= rw.speed * dt;
      if (rw.mesh.position.z < 38) {
        rw.mesh.position.z = 122;
      }
      rw.mesh.position.x = rw.baseX + Math.sin(elapsed * 0.5 + rw.phase) * 6;
      rw.mesh.position.y = Math.sin(elapsed * 2.6 + rw.phase) * 0.18;
    }

    for (const hz of this.hazardMeshes) {
      if (hz.pattern === 'slalom_sweep') {
        hz.mesh.position.x = hz.baseX + Math.sin(elapsed * hz.speed * 1.25 + hz.phase) * (hz.range * 1.25);
        hz.mesh.position.z = hz.baseZ + Math.cos(elapsed * hz.speed * 1.65 + hz.phase) * (hz.range * 0.65);
      } else if (hz.pattern === 'figure8') {
        hz.mesh.position.x = hz.baseX + Math.sin(elapsed * hz.speed + hz.phase) * hz.range;
        hz.mesh.position.z = hz.baseZ + Math.sin((elapsed * hz.speed + hz.phase) * 2) * (hz.range * 0.55);
      } else if (hz.pattern === 'orbit') {
        hz.mesh.position.x = hz.baseX + Math.cos(elapsed * hz.speed + hz.phase) * hz.range;
        hz.mesh.position.z = hz.baseZ + Math.sin(elapsed * hz.speed + hz.phase) * hz.range;
      } else {
        hz.mesh.position.x = hz.baseX + Math.sin(elapsed * hz.speed + hz.phase) * hz.range;
      }
      hz.mesh.position.y = Math.sin(elapsed * 2.5 + hz.phase) * 0.22;
    }

    // Animate Prowling Sharks (patrol swim when ship is outside chase range + tail swish)
    const shipActiveAtSea =
      (this.phase === 'SAIL_TO_FISHING_ZONE' || this.phase === 'RETURN_TO_MOORING') &&
      !this.isShipSinking &&
      this.mainShipMesh.position.z > 38;
    for (const sh of this.sharkMeshes) {
      const tail = sh.mesh.getObjectByName('SharkTail');
      if (tail) {
        tail.rotation.y = Math.sin(elapsed * 10 + sh.phase) * 0.42;
      }
      const dxShip = this.mainShipMesh.position.x - sh.mesh.position.x;
      const dzShip = this.mainShipMesh.position.z - sh.mesh.position.z;
      const chasing = shipActiveAtSea && dxShip * dxShip + dzShip * dzShip < sh.chaseRange * sh.chaseRange;

      if (!chasing && !this.isPaused) {
        const patrolAngle = elapsed * 0.55 + sh.phase;
        const targetX = sh.baseX + Math.sin(patrolAngle) * 10.5;
        const targetZ = Math.max(46, sh.baseZ + Math.cos(patrolAngle * 0.85) * 6.5);
        const pdx = targetX - sh.mesh.position.x;
        const pdz = targetZ - sh.mesh.position.z;
        const pDist = Math.hypot(pdx, pdz);
        if (pDist > 0.2) {
          const step = Math.min(pDist, sh.speed * 0.65 * dt);
          sh.mesh.position.x += (pdx / pDist) * step;
          sh.mesh.position.z += (pdz / pDist) * step;
          sh.mesh.rotation.y = this.lerpAngle(sh.mesh.rotation.y, Math.atan2(pdx, pdz), 5 * dt);
        }
      }
      sh.mesh.position.y =
        this.getOceanWaveHeightAt(sh.mesh.position.x, sh.mesh.position.z, elapsed, this.currentWaveIntensity) - 0.08;
    }

    // Animate Giant Whales (gliding patrols, tail fluke bob & blowhole spout mist)
    for (const wh of this.whaleMeshes) {
      if (!this.isPaused) {
        const t = elapsed * wh.speed + wh.phase;
        const nextX = wh.baseX + Math.sin(t) * wh.rangeX;
        const nextZ = wh.baseZ + Math.cos(t * 0.75) * wh.rangeZ;
        const wdx = nextX - wh.mesh.position.x;
        const wdz = nextZ - wh.mesh.position.z;
        wh.mesh.position.x = nextX;
        wh.mesh.position.z = nextZ;
        if (Math.abs(wdx) + Math.abs(wdz) > 0.001) {
          wh.mesh.rotation.y = this.lerpAngle(wh.mesh.rotation.y, Math.atan2(wdx, wdz), 4 * dt);
        }
      }
      wh.mesh.position.y =
        this.getOceanWaveHeightAt(wh.mesh.position.x, wh.mesh.position.z, elapsed, this.currentWaveIntensity) - 0.12;
      const tail = wh.mesh.getObjectByName('WhaleTail');
      if (tail) {
        tail.rotation.x = Math.sin(elapsed * 2.4 + wh.phase) * 0.25;
      }
      const spout = wh.mesh.getObjectByName('WhaleSpout');
      if (spout) {
        const pulse = Math.max(0, Math.sin(elapsed * 1.4 + wh.phase));
        spout.visible = pulse > 0.15;
        spout.scale.set(0.7 + pulse * 0.5, 0.35 + pulse * 0.95, 0.7 + pulse * 0.5);
        spout.position.y = 1.65 + pulse * 0.85;
      }
    }

    // Crew boat bobbing is updated in updateCrewRoles
  }

  private triggerCounterSalePop(): void {
    for (const cc of this.counterClerks) {
      cc.coinTimer = 1.7;
    }
  }

  private updateCrewRoles(dt: number, elapsed: number): void {
    // 1. Worker & Community Fishing Boats: Sail Out -> Fish at Zone -> Return -> Unload at Harbor
    for (const wb of this.workerBoats) {
      const catchMesh = wb.mesh.getObjectByName('BoatCatchFish');
      const rodMesh = wb.mesh.getObjectByName('BoatRod');
      wb.mesh.position.y = Math.sin(elapsed * 2.2 + wb.phase) * 0.1;

      if (wb.state === 'SAIL_OUT') {
        if (catchMesh) catchMesh.visible = false;
        if (rodMesh) rodMesh.rotation.x = -Math.PI * 0.18;
        const dx = wb.zoneX - wb.mesh.position.x;
        const dz = wb.zoneZ - wb.mesh.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 1.5) {
          wb.state = 'FISHING';
          wb.timer = 3.2;
        } else {
          wb.mesh.position.x += (dx / dist) * wb.speed * dt;
          wb.mesh.position.z += (dz / dist) * wb.speed * dt;
          wb.mesh.rotation.y = this.lerpAngle(wb.mesh.rotation.y, Math.atan2(dx, dz), 6 * dt);
        }
      } else if (wb.state === 'FISHING') {
        wb.timer -= dt;
        if (rodMesh) rodMesh.rotation.x = -Math.PI * 0.36 + Math.sin(elapsed * 6 + wb.phase) * 0.12;
        wb.mesh.rotation.z = Math.sin(elapsed * 2.5 + wb.phase) * 0.06;
        if (wb.timer <= 0) {
          wb.state = 'RETURN';
          if (catchMesh) catchMesh.visible = true;
        }
      } else if (wb.state === 'RETURN') {
        if (catchMesh) catchMesh.visible = true;
        if (rodMesh) rodMesh.rotation.x = -Math.PI * 0.18;
        const dx = wb.homeX - wb.mesh.position.x;
        const dz = wb.homeZ - wb.mesh.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 1.5) {
          wb.state = 'UNLOAD';
          wb.timer = 1.4;
          this.triggerCounterSalePop();
          this.callbacks.onCrewCatchDelivered(wb.payout, wb.label);
        } else {
          wb.mesh.position.x += (dx / dist) * wb.speed * dt;
          wb.mesh.position.z += (dz / dist) * wb.speed * dt;
          wb.mesh.rotation.y = this.lerpAngle(wb.mesh.rotation.y, Math.atan2(dx, dz), 6 * dt);
        }
      } else {
        wb.timer -= dt;
        if (catchMesh) catchMesh.visible = false;
        if (wb.timer <= 0) {
          wb.state = 'SAIL_OUT';
        }
      }
    }

    // 2. Pier Fisher NPCs: Walk to Pier Edge -> Cast Rod & Catch Fish -> Walk to Fish Market Counter -> Sell
    for (const pf of this.pierFishers) {
      const rodMesh = pf.mesh.getObjectByName('NpcRod');
      const fishMesh = pf.mesh.getObjectByName('NpcFish');
      const walkSpeed = 4.6;

      if (pf.state === 'WALK_TO_PIER') {
        if (rodMesh) rodMesh.visible = false;
        if (fishMesh) fishMesh.visible = false;
        const targetX = pf.laneOffset;
        const targetZ = 14.0;
        const dx = targetX - pf.mesh.position.x;
        const dz = targetZ - pf.mesh.position.z;
        const dist = Math.hypot(dx, dz);

        if (pf.mesh.position.z < -7.5 && Math.abs(pf.mesh.position.x) > 2.4) {
          // Walk along boardwalk back to pier junction first
          const jx = pf.laneOffset - pf.mesh.position.x;
          const jz = -7.8 - pf.mesh.position.z;
          const jDist = Math.hypot(jx, jz);
          if (jDist > 0.4) {
            pf.mesh.position.x += (jx / jDist) * walkSpeed * dt;
            pf.mesh.position.z += (jz / jDist) * walkSpeed * dt;
            pf.mesh.position.y = 0.52 + Math.abs(Math.sin(elapsed * 9)) * 0.06;
            pf.mesh.rotation.y = this.lerpAngle(pf.mesh.rotation.y, Math.atan2(jx, jz), 10 * dt);
            continue;
          }
        }

        if (dist < 0.45) {
          pf.state = 'CASTING';
          pf.timer = 3.8;
          pf.mesh.position.y = 0.74;
          pf.mesh.rotation.y = 0;
        } else {
          pf.mesh.position.x += (dx / dist) * walkSpeed * dt;
          pf.mesh.position.z += (dz / dist) * walkSpeed * dt;
          pf.mesh.position.y = 0.74 + Math.abs(Math.sin(elapsed * 9)) * 0.06;
          pf.mesh.rotation.y = this.lerpAngle(pf.mesh.rotation.y, Math.atan2(dx, dz), 10 * dt);
        }
      } else if (pf.state === 'CASTING') {
        pf.timer -= dt;
        if (rodMesh) {
          rodMesh.visible = true;
          rodMesh.rotation.x = Math.PI * 0.34 + Math.sin(elapsed * 4.5) * 0.09;
        }
        if (fishMesh) fishMesh.visible = false;
        pf.mesh.position.y = 0.74;
        pf.mesh.rotation.y = this.lerpAngle(pf.mesh.rotation.y, 0, 8 * dt);
        if (pf.timer <= 0) {
          pf.state = 'WALK_TO_COUNTER';
          pf.waypointIdx = 0;
          if (rodMesh) rodMesh.visible = false;
          if (fishMesh) fishMesh.visible = true;
        }
      } else if (pf.state === 'WALK_TO_COUNTER') {
        if (rodMesh) rodMesh.visible = false;
        if (fishMesh) fishMesh.visible = true;
        const targetX = pf.waypointIdx === 0 ? pf.laneOffset : 12.6;
        const targetZ = pf.waypointIdx === 0 ? -7.8 : -7.2;
        const dx = targetX - pf.mesh.position.x;
        const dz = targetZ - pf.mesh.position.z;
        const dist = Math.hypot(dx, dz);
        const onPier = pf.mesh.position.z > -6.5;

        if (dist < 0.45) {
          if (pf.waypointIdx === 0) {
            pf.waypointIdx = 1;
          } else {
            pf.state = 'DELIVERING';
            pf.timer = 1.25;
            pf.mesh.position.y = 0.5;
            this.triggerCounterSalePop();
            this.callbacks.onCrewCatchDelivered(pf.payout, pf.label);
          }
        } else {
          pf.mesh.position.x += (dx / dist) * walkSpeed * dt;
          pf.mesh.position.z += (dz / dist) * walkSpeed * dt;
          pf.mesh.position.y = (onPier ? 0.74 : 0.5) + Math.abs(Math.sin(elapsed * 9)) * 0.06;
          pf.mesh.rotation.y = this.lerpAngle(pf.mesh.rotation.y, Math.atan2(dx, dz), 10 * dt);
        }
      } else {
        pf.timer -= dt;
        if (fishMesh) fishMesh.visible = false;
        pf.mesh.rotation.y = this.lerpAngle(pf.mesh.rotation.y, Math.PI * 0.38, 8 * dt);
        if (pf.timer <= 0) {
          pf.state = 'WALK_TO_PIER';
          pf.waypointIdx = 0;
        }
      }
    }

    // 3. Counter Clerks at Fish Market & Built Stores: Tend counter & celebrate sales
    for (const cc of this.counterClerks) {
      cc.mesh.position.y = cc.baseY + Math.sin(elapsed * 2.6 + cc.phase) * 0.04;
      const saleCoin = cc.mesh.getObjectByName('SaleCoin');
      if (cc.coinTimer > 0) {
        cc.coinTimer -= dt;
        if (saleCoin) {
          saleCoin.visible = true;
          saleCoin.rotation.z += dt * 5.0;
          saleCoin.position.y = 2.55 + Math.sin(elapsed * 8) * 0.16;
        }
      } else if (saleCoin) {
        saleCoin.visible = false;
      }
    }

    if (this.takeawayClerk) {
      const tc = this.takeawayClerk;
      tc.mesh.position.y = tc.baseY + Math.sin(elapsed * 2.8) * 0.04;
      const saleCoin = tc.mesh.getObjectByName('SaleCoin');
      if (tc.coinTimer > 0) {
        tc.coinTimer -= dt;
        if (saleCoin) {
          saleCoin.visible = true;
          saleCoin.rotation.z += dt * 5.2;
          saleCoin.position.y = 2.55 + Math.sin(elapsed * 8) * 0.16;
        }
      } else if (saleCoin) {
        saleCoin.visible = false;
      }
    }
  }

  private updateCustomerTakeawayQueue(dt: number, elapsed: number): void {
    const windowX = LANDMARKS.TAKEAWAY_PICKUP_WINDOW.x;
    const laneZ = LANDMARKS.TAKEAWAY_PICKUP_WINDOW.z;

    for (const car of this.customerTakeawayCars) {
      const fishBox = car.mesh.getObjectByName('TakeawayFishBox');
      if (car.state === 'QUEUE') {
        if (fishBox) fishBox.visible = false;
        // Find closest car strictly ahead in queue or waiting at counter
        let aheadX = Infinity;
        for (const other of this.customerTakeawayCars) {
          if (other === car || other.state === 'EXIT') continue;
          if (other.x > car.x && other.x < aheadX) {
            aheadX = other.x;
          }
        }
        const targetX = aheadX < Infinity ? Math.min(windowX, aheadX - 6.8) : windowX;
        if (car.x < targetX - 0.12) {
          car.x = Math.min(targetX, car.x + car.speed * dt);
          car.mesh.position.y = 0.24 + Math.sin(elapsed * 14 + car.colorIdx) * 0.015;
        } else {
          car.mesh.position.y = 0.24;
          if (targetX >= windowX - 0.2 && aheadX > windowX + 0.5) {
            car.state = 'WAIT_AT_COUNTER';
            car.waitTimer = 2.2;
          }
        }
      } else if (car.state === 'WAIT_AT_COUNTER') {
        car.waitTimer -= dt;
        car.mesh.position.y = 0.24;
        if (car.waitTimer <= 1.0 && fishBox && !fishBox.visible) {
          fishBox.visible = true;
          if (this.takeawayClerk) this.takeawayClerk.coinTimer = 1.6;
          const builtStoresCount = STORE_DEFS.reduce(
            (acc, s) => acc + ((this.saveSnapshot.builtStores[s.id] || 0) > 0 ? 1 : 0),
            0,
          );
          const payout = 10 + this.saveSnapshot.level * 2 + builtStoresCount * 6;
          this.callbacks.onCrewCatchDelivered(payout, 'Takeaway Counter');
        }
        if (car.waitTimer <= 0) {
          car.state = 'EXIT';
        }
      } else {
        if (fishBox) fishBox.visible = true;
        car.x += car.speed * 1.25 * dt;
        car.mesh.position.y = 0.24 + Math.sin(elapsed * 16 + car.colorIdx) * 0.015;
        if (car.x > 46) {
          let tailX = -16;
          for (const other of this.customerTakeawayCars) {
            if (other !== car && other.state !== 'EXIT' && other.x < tailX) {
              tailX = other.x;
            }
          }
          car.x = Math.min(-16, tailX - 7.5);
          car.state = 'QUEUE';
          if (fishBox) fishBox.visible = false;
        }
      }
      car.mesh.position.x = car.x;
      car.mesh.position.z = laneZ;
      car.mesh.rotation.y = Math.PI * 0.5;
    }
  }

  private updateCamera(dt: number): void {
    if (this.cameraMode === 'overview') {
      _desiredCamPos.set(0, 68, -42);
      _desiredLookAt.set(0, 0, 26);
    } else {
      let focusObj: THREE.Object3D = this.playerMesh;
      let offsetY = 17;
      let offsetZ = -21;

      if (this.phase === 'DRIVING_CAR') {
        focusObj = this.carMesh;
        offsetY = 14;
        offsetZ = -20;
      } else if (this.phase === 'HARBOR_BOAT_RIDE' || this.phase === 'HARBOR_BOAT_RETURN') {
        focusObj = this.harborBoatMesh;
        offsetY = 15;
        offsetZ = -20;
      } else if (
        this.phase === 'SAIL_TO_FISHING_ZONE' ||
        this.phase === 'RETURN_TO_MOORING' ||
        this.phase === 'FISHING_MINIGAME'
      ) {
        focusObj = this.mainShipMesh;
        const tierBoost = this.saveSnapshot.shipTier * 3;
        offsetY = 20 + tierBoost;
        offsetZ = -26 - tierBoost;
      }

      _targetPos.copy(focusObj.position);
      _desiredCamPos.set(_targetPos.x * 0.92, offsetY, _targetPos.z + offsetZ);
      _desiredLookAt.set(_targetPos.x, 1.2, _targetPos.z + 4);
    }

    const lambda = 5.5;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _desiredCamPos.x, lambda, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _desiredCamPos.y, lambda, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _desiredCamPos.z, lambda, dt);

    _currentLookAt.x = THREE.MathUtils.damp(_currentLookAt.x, _desiredLookAt.x, lambda, dt);
    _currentLookAt.y = THREE.MathUtils.damp(_currentLookAt.y, _desiredLookAt.y, lambda, dt);
    _currentLookAt.z = THREE.MathUtils.damp(_currentLookAt.z, _desiredLookAt.z, lambda, dt);

    this.camera.lookAt(_currentLookAt);
  }

  private lerpAngle(a: number, b: number, t: number): number {
    let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * Math.min(1, t);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);

    if (this.scene) {
      this.scene.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.isMesh) {
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((matItem) => matItem.dispose());
          else m.material?.dispose();
        }
      });
    }
    if (this.renderer) {
      this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
      this.renderer.dispose();
      this.renderer.domElement.remove();
    }
  }
}
