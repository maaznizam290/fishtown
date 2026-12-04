import * as THREE from 'three';

function mat(
  color: string | number,
  roughness = 0.65,
  metalness = 0.05,
  extras: Partial<THREE.MeshStandardMaterialParameters> = {},
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    flatShading: true,
    ...extras,
  });
}

function enableShadows(group: THREE.Object3D, cast = true, receive = true): void {
  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = cast;
      obj.receiveShadow = receive;
    }
  });
}

export function createRoadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 512, 128);
  // Curbs
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, 0, 512, 8);
  ctx.fillRect(0, 120, 512, 8);
  // Dashed center line
  ctx.fillStyle = '#fbbf24';
  for (let x = 12; x < 512; x += 64) {
    ctx.fillRect(x, 60, 34, 8);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(10, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createWoodPlankTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#b46936';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = y % 64 === 0 ? '#a85d2d' : '#c0743f';
    ctx.fillRect(0, y, 256, 30);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(0, y + 30, 256, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createWaterNormalStripeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0ea5e9';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.32)';
  ctx.lineWidth = 4;
  for (let y = 16; y < 256; y += 36) {
    ctx.beginPath();
    for (let x = 0; x <= 256; x += 16) {
      const wy = y + Math.sin((x / 256) * Math.PI * 2) * 5;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

// 1. Stylized Low-Poly Fisherman Character (bottom-center pivot)
export function createPlayerMesh(): THREE.Group {
  const g = new THREE.Group();
  const skin = mat('#fed7aa', 0.72, 0.02);
  const overalls = mat('#0284c7', 0.75, 0.05);
  const shirt = mat('#facc15', 0.78, 0.02);
  const boots = mat('#1e293b', 0.45, 0.1);
  const hatMat = mat('#ea580c', 0.68, 0.04);

  // Left & Right Boots + Legs
  const bootGeo = new THREE.BoxGeometry(0.28, 0.25, 0.38);
  const legGeo = new THREE.BoxGeometry(0.24, 0.55, 0.24);
  [-0.17, 0.17].forEach((x) => {
    const boot = new THREE.Mesh(bootGeo, boots);
    boot.position.set(x, 0.125, 0.04);
    g.add(boot);
    const leg = new THREE.Mesh(legGeo, overalls);
    leg.position.set(x, 0.52, 0);
    g.add(leg);
  });

  // Torso + Life-vest/Overalls bib
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.75, 0.38), shirt);
  torso.position.set(0, 1.15, 0);
  g.add(torso);

  const bib = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.56, 0.41), overalls);
  bib.position.set(0, 1.06, 0);
  g.add(bib);

  // Arms
  const armGeo = new THREE.BoxGeometry(0.2, 0.62, 0.2);
  [-0.44, 0.44].forEach((x) => {
    const arm = new THREE.Mesh(armGeo, shirt);
    arm.position.set(x, 1.15, 0);
    g.add(arm);
  });

  // Head
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), skin);
  head.position.set(0, 1.78, 0);
  g.add(head);

  // Fishing Cap + Brim
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.22, 0.5), hatMat);
  cap.position.set(0, 2.05, 0);
  g.add(cap);
  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.07, 0.28), hatMat);
  brim.position.set(0, 1.96, 0.3);
  g.add(brim);

  // Carried Fishing Rod (toggled via name)
  const rodGroup = new THREE.Group();
  rodGroup.name = 'CarriedRod';
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.045, 2.1, 6), mat('#92400e', 0.5, 0.15));
  pole.rotation.x = Math.PI * 0.26;
  pole.position.set(0.48, 1.55, 0.65);
  rodGroup.add(pole);
  const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 8), mat('#94a3b8', 0.25, 0.85));
  reel.rotation.z = Math.PI / 2;
  reel.position.set(0.48, 1.18, 0.32);
  rodGroup.add(reel);
  rodGroup.visible = false;
  g.add(rodGroup);

  // Carried Fish Basket (toggled via name)
  const basketGroup = new THREE.Group();
  basketGroup.name = 'CarriedBasket';
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.36, 0.42), mat('#d97706', 0.78, 0.04));
  crate.position.set(0, 1.05, 0.42);
  basketGroup.add(crate);
  const fish1 = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.32, 5), mat('#38bdf8', 0.35, 0.2));
  fish1.rotation.z = 0.6;
  fish1.position.set(-0.1, 1.26, 0.42);
  basketGroup.add(fish1);
  const fish2 = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.3, 5), mat('#f97316', 0.35, 0.2));
  fish2.rotation.z = -0.5;
  fish2.position.set(0.12, 1.26, 0.44);
  basketGroup.add(fish2);
  basketGroup.visible = false;
  g.add(basketGroup);

  enableShadows(g);
  return g;
}

// 2. Stylized Low-Poly Cars (Tiers 0..3 matching Low Poly Free Vehicles / 4 Toon Cars)
export function createCarMesh(tier: number): THREE.Group {
  const g = new THREE.Group();
  const bodyColors = ['#f97316', '#0ea5e9', '#ef4444', '#eab308'];
  const bodyColor = bodyColors[tier % bodyColors.length];

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: bodyColor,
    roughness: 0.28,
    metalness: 0.45,
    clearcoat: 0.85,
    clearcoatRoughness: 0.15,
    flatShading: true,
  });
  const glassMat = mat('#bae6fd', 0.12, 0.25, { transparent: true, opacity: 0.78 });
  const tireMat = mat('#0f172a', 0.88, 0.05);
  const rimMat = mat('#e2e8f0', 0.22, 0.88);
  const bumperMat = mat('#475569', 0.4, 0.65);
  const headlightMat = mat('#fef08a', 0.2, 0.1, { emissive: '#fde047', emissiveIntensity: 0.8 });
  const tailLightMat = mat('#dc2626', 0.3, 0.1, { emissive: '#ef4444', emissiveIntensity: 0.7 });

  const length = tier === 1 ? 4.3 : tier === 3 ? 4.5 : 3.9;
  const width = tier === 3 ? 2.15 : 1.95;

  // Lower Chassis
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(width, 0.75, length), paintMat);
  chassis.position.set(0, 0.68, 0);
  g.add(chassis);

  // Cabin / Pickup Cab
  const cabinLen = tier === 1 ? 1.55 : tier === 3 ? 2.6 : 2.0;
  const cabinZ = tier === 1 ? 0.45 : -0.15;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(width * 0.84, 0.68, cabinLen), paintMat);
  cabin.position.set(0, 1.36, cabinZ);
  g.add(cabin);

  // Windshield & Rear glass
  const glass = new THREE.Mesh(new THREE.BoxGeometry(width * 0.86, 0.48, cabinLen * 0.82), glassMat);
  glass.position.set(0, 1.36, cabinZ);
  g.add(glass);

  // Pickup truck bed or Sport spoiler or Roof rack
  if (tier === 1) {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(width * 0.82, 0.26, 1.35), mat('#1e293b', 0.75, 0.1));
    bed.position.set(0, 1.02, -1.2);
    g.add(bed);
  } else if (tier === 2) {
    const spoilerWing = new THREE.Mesh(new THREE.BoxGeometry(width * 0.92, 0.1, 0.34), mat('#0f172a', 0.35, 0.5));
    spoilerWing.position.set(0, 1.32, -length / 2 + 0.25);
    g.add(spoilerWing);
  } else if (tier === 3) {
    const rack = new THREE.Mesh(new THREE.BoxGeometry(width * 0.7, 0.1, 1.8), rimMat);
    rack.position.set(0, 1.75, -0.15);
    g.add(rack);
  }

  // Bumpers
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, 0.22, 0.22), bumperMat);
  frontBumper.position.set(0, 0.42, length / 2 + 0.04);
  g.add(frontBumper);
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, 0.22, 0.22), bumperMat);
  rearBumper.position.set(0, 0.42, -length / 2 - 0.04);
  g.add(rearBumper);

  // Headlights & Taillights
  [-0.64, 0.64].forEach((x) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.1), headlightMat);
    hl.position.set(x, 0.74, length / 2 + 0.02);
    g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.1), tailLightMat);
    tl.position.set(x, 0.74, -length / 2 - 0.02);
    g.add(tl);
  });

  // 4 Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.28, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.31, 8);
  hubGeo.rotateZ(Math.PI / 2);

  const zOff = length * 0.32;
  [
    [-width * 0.5, zOff],
    [width * 0.5, zOff],
    [-width * 0.5, -zOff],
    [width * 0.5, -zOff],
  ].forEach(([wx, wz]) => {
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    tire.position.set(wx, 0.38, wz);
    g.add(tire);
    const hub = new THREE.Mesh(hubGeo, rimMat);
    hub.position.set(wx, 0.38, wz);
    g.add(hub);
  });

  enableShadows(g);
  return g;
}

// 3. Small Harbor Boat (Shuttle Skiff between Pier and Main Ship)
export function createHarborBoatMesh(): THREE.Group {
  const g = new THREE.Group();
  const hullMat = mat('#d97706', 0.75, 0.05);
  const trimMat = mat('#fef3c7', 0.6, 0.05);
  const motorMat = mat('#334155', 0.35, 0.75);

  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, 1.9);
  hullShape.lineTo(0.85, 0.8);
  hullShape.lineTo(0.75, -1.6);
  hullShape.lineTo(-0.75, -1.6);
  hullShape.lineTo(-0.85, 0.8);
  hullShape.closePath();

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.65,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.1,
    bevelSegments: 2,
  });
  hullGeo.rotateX(Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.position.y = 0.65;
  g.add(hull);

  // Seats
  [-0.5, 0.45].forEach((z) => {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.1, 0.36), trimMat);
    bench.position.set(0, 0.68, z);
    g.add(bench);
  });

  // Outboard Motor
  const motor = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.56, 0.38), motorMat);
  motor.position.set(0, 0.72, -1.8);
  g.add(motor);

  enableShadows(g);
  return g;
}

// 4. Main Fishing Vessels (Tiers 0..4: Skiff -> Trawler -> Sport Yacht -> Mini Luxury Ship -> Grand Cruise Liner)
export function createMainShipMesh(tier: number): THREE.Group {
  const g = new THREE.Group();

  const scale = 1 + tier * 0.28;
  const hullColors = ['#b45309', '#0284c7', '#f8fafc', '#ffffff', '#f8fafc'];
  const stripeColors = ['#fde68a', '#f97316', '#0f172a', '#f59e0b', '#d97706'];

  const hullMat = mat(hullColors[tier] ?? '#ffffff', tier >= 2 ? 0.32 : 0.75, tier >= 2 ? 0.25 : 0.05);
  const deckMat = mat(tier >= 3 ? '#e7cba9' : '#92400e', 0.72, 0.04);
  const cabinMat = mat('#f8fafc', 0.4, 0.12);
  const accentMat = mat(stripeColors[tier] ?? '#f59e0b', 0.3, 0.65);
  const glassMat = mat('#38bdf8', 0.12, 0.3, { transparent: true, opacity: 0.8 });
  const metalMat = mat('#94a3b8', 0.25, 0.85);

  const halfW = 1.45 * scale;
  const len = 4.6 * scale;

  // Tapered Low-Poly Extruded Hull
  const shape = new THREE.Shape();
  shape.moveTo(0, len * 0.56);
  shape.lineTo(halfW, len * 0.16);
  shape.lineTo(halfW * 0.9, -len * 0.5);
  shape.lineTo(-halfW * 0.9, -len * 0.5);
  shape.lineTo(-halfW, len * 0.16);
  shape.closePath();

  const hullGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.05 * (1 + tier * 0.12),
    bevelEnabled: true,
    bevelThickness: 0.18,
    bevelSize: 0.14,
    bevelSegments: 2,
  });
  hullGeo.rotateX(Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.position.y = 1.15 * (1 + tier * 0.12);
  g.add(hull);

  // Teak / Wooden Deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(halfW * 1.65, 0.12, len * 0.78), deckMat);
  deck.position.set(0, hull.position.y + 0.08, -len * 0.04);
  g.add(deck);

  // Accent Stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(halfW * 1.88, 0.2, len * 0.62), accentMat);
  stripe.position.set(0, hull.position.y - 0.28, -len * 0.05);
  g.add(stripe);

  // Wheelhouse / Superstructure (scales by tier)
  const deckY = hull.position.y + 0.14;
  if (tier === 0) {
    // Wooden Skiff: Small open helm + mast + crate
    const helm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.0, 1.0), cabinMat);
    helm.position.set(0, deckY + 0.5, 0.4);
    g.add(helm);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.5, 6), deckMat);
    mast.position.set(0, deckY + 1.25, 1.1);
    g.add(mast);
  } else {
    // Tier 1..4 Cabin + Multi-deck Superstructure
    const levels = tier >= 4 ? 3 : tier >= 3 ? 2 : 1;
    for (let lv = 0; lv < levels; lv++) {
      const w = halfW * (1.32 - lv * 0.22);
      const h = 1.1;
      const d = len * (0.48 - lv * 0.1);
      const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cabinMat);
      box.position.set(0, deckY + h * 0.5 + lv * h, len * 0.08 - lv * 0.35);
      g.add(box);

      const win = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.42, d * 0.72), glassMat);
      win.position.set(0, deckY + h * 0.58 + lv * h, len * 0.08 - lv * 0.35);
      g.add(win);
    }

    // Smokestack(s) or Radar Arch
    const stackCount = tier >= 3 ? 2 : 1;
    for (let s = 0; s < stackCount; s++) {
      const sx = stackCount === 1 ? 0 : s === 0 ? -0.65 : 0.65;
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 1.35, 8), accentMat);
      stack.position.set(sx, deckY + levels * 1.1 + 0.55, -len * 0.12);
      g.add(stack);
    }

    // Radar Dome on Luxury & Cruise ships
    if (tier >= 3) {
      const radarMast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 1.4, 6), metalMat);
      radarMast.position.set(0, deckY + levels * 1.1 + 0.7, len * 0.12);
      g.add(radarMast);
      const radarDish = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), cabinMat);
      radarDish.position.set(0, deckY + levels * 1.1 + 1.4, len * 0.12);
      g.add(radarDish);
    }
  }

  // Stern Fish Basket Crate
  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 0.85), mat('#d97706', 0.75, 0.05));
  crate.position.set(0, deckY + 0.28, -len * 0.32);
  g.add(crate);

  // Rear Fishing Rod Mount
  const rodPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 2.2, 6), metalMat);
  rodPole.rotation.x = -Math.PI * 0.28;
  rodPole.position.set(halfW * 0.65, deckY + 1.0, -len * 0.38);
  g.add(rodPole);

  // Lifebuoy Ring
  const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.09, 6, 12), mat('#ef4444', 0.5, 0.05));
  buoy.rotation.y = Math.PI / 2;
  buoy.position.set(halfW * 0.96, hull.position.y - 0.15, 0);
  g.add(buoy);

  enableShadows(g);
  return g;
}

// 5. Player's Starting Coastal Home (KayKit / Kenney Suburban aesthetic)
export function createHomeMesh(): THREE.Group {
  const g = new THREE.Group();
  const baseMat = mat('#94a3b8', 0.85, 0.02);
  const wallMat = mat('#fef3c7', 0.8, 0.02);
  const roofMat = mat('#ef4444', 0.65, 0.05);
  const woodMat = mat('#92400e', 0.75, 0.04);
  const glassMat = mat('#7dd3fc', 0.15, 0.2);

  // Stone foundation
  const foundation = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.6, 7.2), baseMat);
  foundation.position.set(0, 0.3, 0);
  g.add(foundation);

  // Main House Body
  const walls = new THREE.Mesh(new THREE.BoxGeometry(7.6, 3.4, 6.4), wallMat);
  walls.position.set(0, 2.3, 0);
  g.add(walls);

  // Pitched Roof (4-sided cone rotated 45 deg)
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.9, 2.8, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.set(0, 5.4, 0);
  g.add(roof);

  // Chimney
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.1, 0.85), mat('#b91c1c', 0.8, 0.05));
  chimney.position.set(2.1, 5.3, -1.2);
  g.add(chimney);

  // Front Porch + Door + Windows
  const porch = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.35, 1.8), woodMat);
  porch.position.set(0, 0.45, 4.1);
  g.add(porch);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.1, 0.15), woodMat);
  door.position.set(0, 1.65, 3.22);
  g.add(door);

  [-2.2, 2.2].forEach((x) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 0.15), glassMat);
    win.position.set(x, 2.4, 3.22);
    g.add(win);
  });

  enableShadows(g);
  return g;
}

// 6. Pier Gear Shed (Rod & Bait Pick-up Station)
export function createGearShedMesh(): THREE.Group {
  const g = new THREE.Group();
  const wallMat = mat('#38bdf8', 0.72, 0.04);
  const roofMat = mat('#1e3a8a', 0.55, 0.15);
  const woodMat = mat('#b45309', 0.78, 0.04);

  const body = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.4, 3.0), wallMat);
  body.position.set(0, 1.2, 0);
  g.add(body);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.35, 3.5), roofMat);
  roof.rotation.z = 0.08;
  roof.position.set(0, 2.55, 0);
  g.add(roof);

  // Bait Barrel & Rod Rack outside
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.9, 8), woodMat);
  barrel.position.set(2.2, 0.45, 0.5);
  g.add(barrel);

  const sign = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.65, 0.14), mat('#fef08a', 0.6, 0.05));
  sign.position.set(0, 2.0, 1.55);
  g.add(sign);

  enableShadows(g);
  return g;
}

// 7. Fish Market Pavilion (Delivery & Selling Zone)
export function createFishMarketMesh(): THREE.Group {
  const g = new THREE.Group();
  const baseMat = mat('#e2e8f0', 0.8, 0.04);
  const woodMat = mat('#92400e', 0.75, 0.04);
  const awningRed = mat('#ef4444', 0.7, 0.04);
  const awningWhite = mat('#ffffff', 0.7, 0.04);

  const platform = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.45, 5.5), baseMat);
  platform.position.set(0, 0.225, 0);
  g.add(platform);

  // 4 Corner Posts
  [
    [-3.7, -2.2],
    [3.7, -2.2],
    [-3.7, 2.2],
    [3.7, 2.2],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.1, 0.32), woodMat);
    post.position.set(px, 1.8, pz);
    g.add(post);
  });

  // Striped Awning Roof
  for (let i = 0; i < 6; i++) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 0.3, 5.8),
      i % 2 === 0 ? awningRed : awningWhite,
    );
    stripe.position.set(-3.55 + i * 1.42, 3.45, 0);
    g.add(stripe);
  }

  // Ice Fish Display Counters
  const counter = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.0, 1.4), woodMat);
  counter.position.set(0, 0.9, 1.2);
  g.add(counter);
  const ice = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.2, 1.1), mat('#bae6fd', 0.2, 0.1));
  ice.position.set(0, 1.46, 1.2);
  g.add(ice);

  // Decorative giant rooftop Fish Sign
  const fishBody = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.0, 6), mat('#0ea5e9', 0.4, 0.2));
  fishBody.rotation.z = Math.PI / 2;
  fishBody.position.set(0, 4.25, 2.4);
  g.add(fishBody);

  enableShadows(g);
  return g;
}

// 8. Coastal Store Plots (Empty Plot vs Built Store Tiers)
export function createStorePlotMesh(
  storeId: string,
  level: number,
  accentColor: string,
): THREE.Group {
  const g = new THREE.Group();

  if (level <= 0) {
    // Construction plot pad
    const pad = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.22, 5.2), mat('#cbd5e1', 0.85, 0.02));
    pad.position.y = 0.11;
    g.add(pad);
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.08, 4.6),
      mat('#f59e0b', 0.5, 0.1, { wireframe: false }),
    );
    frame.position.y = 0.24;
    g.add(frame);
    enableShadows(g, false, true);
    return g;
  }

  const wallMat = mat('#fff7ed', 0.75, 0.04);
  const roofMat = mat(accentColor, 0.55, 0.12);
  const trimMat = mat('#78350f', 0.72, 0.05);
  const heightScale = 1 + (level - 1) * 0.22;

  const base = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.4, 5.4), mat('#94a3b8', 0.85, 0.02));
  base.position.y = 0.2;
  g.add(base);

  const building = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.8 * heightScale, 4.6), wallMat);
  building.position.y = 0.4 + 1.4 * heightScale;
  g.add(building);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.65, 5.2), roofMat);
  roof.position.y = 0.4 + 2.8 * heightScale + 0.3;
  g.add(roof);

  if (storeId === 'sushi_bar') {
    const eaves = new THREE.Mesh(new THREE.ConeGeometry(4.4, 1.3, 4), roofMat);
    eaves.rotation.y = Math.PI / 4;
    eaves.position.y = 0.4 + 2.8 * heightScale + 1.1;
    g.add(eaves);
  } else if (storeId === 'cannery_store') {
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 2.4, 8), mat('#475569', 0.5, 0.6));
    stack.position.set(1.8, 0.4 + 2.8 * heightScale + 1.2, -1.2);
    g.add(stack);
  } else if (storeId === 'seafood_grill') {
    const umbrella = new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.6, 6), mat('#f59e0b', 0.6, 0.05));
    umbrella.position.set(-1.6, 2.1, 3.1);
    g.add(umbrella);
  }

  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.0, 0.8), trimMat);
  counter.position.set(0, 0.9, 2.45);
  g.add(counter);

  const register = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.42, 0.45),
    mat('#1e293b', 0.4, 0.4),
  );
  register.position.set(1.1, 1.6, 2.42);
  g.add(register);

  const sellRing = new THREE.Mesh(
    new THREE.RingGeometry(1.65, 2.15, 22),
    new THREE.MeshBasicMaterial({ color: '#10b981', transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
  );
  sellRing.name = 'StoreSellRing';
  sellRing.rotation.x = -Math.PI / 2;
  sellRing.position.set(0, 0.16, 3.85);
  sellRing.visible = false;
  g.add(sellRing);

  enableShadows(g);
  return g;
}

// 9. Low-Poly Coastal Pine & Palm Trees
export function createPalmTreeMesh(): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = mat('#92400e', 0.85, 0.02);
  const leafMat = mat('#22c55e', 0.68, 0.02);

  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.24 - i * 0.03, 0.3 - i * 0.03, 1.2, 6), trunkMat);
    seg.position.set(i * 0.14, 0.6 + i * 1.1, 0);
    seg.rotation.z = -0.09 * i;
    g.add(seg);
  }
  for (let a = 0; a < 5; a++) {
    const angle = (a / 5) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.2, 4), leafMat);
    frond.position.set(0.45 + Math.cos(angle) * 0.9, 4.7, Math.sin(angle) * 0.9);
    frond.rotation.z = -Math.PI * 0.38;
    frond.rotation.y = -angle;
    g.add(frond);
  }
  enableShadows(g);
  return g;
}

// 10. Ocean Rock Reef & Foam Ring
export function createRockReefMesh(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const rockMat = mat('#64748b', 0.88, 0.04);
  const darkRock = mat('#475569', 0.9, 0.04);

  const main = new THREE.Mesh(new THREE.DodecahedronGeometry(1.7 * scale, 0), rockMat);
  main.position.y = 0.6 * scale;
  main.scale.set(1.2, 0.95, 1.0);
  g.add(main);

  const side1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.0 * scale, 0), darkRock);
  side1.position.set(1.3 * scale, 0.3 * scale, 0.5 * scale);
  g.add(side1);

  const side2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85 * scale, 0), rockMat);
  side2.position.set(-1.1 * scale, 0.25 * scale, -0.7 * scale);
  g.add(side2);

  const foam = new THREE.Mesh(
    new THREE.RingGeometry(1.8 * scale, 2.35 * scale, 14),
    new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
  );
  foam.rotation.x = -Math.PI / 2;
  foam.position.y = 0.14;
  g.add(foam);

  enableShadows(g);
  return g;
}

// 11. Jellyfish / Pirate Hazard Buoy (Levels 61+)
export function createSeaHazardMesh(): THREE.Group {
  const g = new THREE.Group();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55),
    mat('#f43f5e', 0.35, 0.1, { emissive: '#e11d48', emissiveIntensity: 0.45 }),
  );
  dome.position.y = 0.55;
  g.add(dome);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.1, 6, 12),
    mat('#fda4af', 0.3, 0.2, { emissive: '#fb7185', emissiveIntensity: 0.35 }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.2;
  g.add(ring);

  enableShadows(g, false, false);
  return g;
}

// 12. Automated Worker NPC Fishing Boat (with Crew Fisher, Rod & Catch Indicator)
export function createWorkerBoatMesh(color: string): THREE.Group {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.68, 3.2), mat(color, 0.55, 0.15));
  hull.position.y = 0.35;
  g.add(hull);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.78, 1.0), mat('#f8fafc', 0.45, 0.1));
  cab.position.set(0, 0.96, 0.28);
  g.add(cab);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.45), mat('#facc15', 0.5, 0.1));
  flag.position.set(0, 1.65, -0.95);
  g.add(flag);

  // Crew Fisher sitting on deck
  const skipperBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 0.34), mat('#f97316', 0.65, 0.05));
  skipperBody.position.set(0, 0.9, -0.55);
  g.add(skipperBody);
  const skipperHead = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), mat('#fed7aa', 0.7, 0.02));
  skipperHead.position.set(0, 1.32, -0.55);
  g.add(skipperHead);
  const skipperHat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.16, 6), mat('#facc15', 0.55, 0.05));
  skipperHat.position.set(0, 1.54, -0.55);
  g.add(skipperHat);

  // Boat Fishing Rod (tilts out while fishing)
  const boatRod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 1.9, 6), mat('#94a3b8', 0.3, 0.7));
  boatRod.name = 'BoatRod';
  boatRod.position.set(0.48, 1.45, -0.95);
  boatRod.rotation.x = -Math.PI * 0.25;
  boatRod.rotation.z = -0.2;
  g.add(boatRod);

  // Visible Caught Fish Crate on stern when returning to counter
  const catchFish = new THREE.Mesh(
    new THREE.ConeGeometry(0.36, 1.05, 6),
    mat('#fbbf24', 0.35, 0.2, { emissive: '#f59e0b', emissiveIntensity: 0.3 }),
  );
  catchFish.name = 'BoatCatchFish';
  catchFish.rotation.x = Math.PI / 2;
  catchFish.position.set(0, 1.95, -0.35);
  catchFish.visible = false;
  g.add(catchFish);

  enableShadows(g);
  return g;
}

// 12B. Animated Community & Counter NPCs (Pier Catchers & Market/Store Counter Clerks)
export function createCommunityNpcMesh(role: 'fisher' | 'counter', shirtColor: string): THREE.Group {
  const g = new THREE.Group();
  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.65, 0.32), mat('#1e293b', 0.8, 0.04));
  legs.position.y = 0.325;
  g.add(legs);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 0.38), mat(shirtColor, 0.68, 0.04));
  torso.position.y = 1.02;
  g.add(torso);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), mat('#fed7aa', 0.7, 0.02));
  head.position.y = 1.62;
  g.add(head);

  if (role === 'fisher') {
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.22, 7), mat('#facc15', 0.55, 0.05));
    hat.position.y = 1.92;
    g.add(hat);

    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 2.2, 6), mat('#78350f', 0.7, 0.1));
    rod.name = 'NpcRod';
    rod.position.set(0.38, 1.45, 0.75);
    rod.rotation.x = Math.PI * 0.34;
    rod.visible = false;
    g.add(rod);

    const fish = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.78, 6),
      mat('#fb923c', 0.35, 0.2, { emissive: '#ea580c', emissiveIntensity: 0.2 }),
    );
    fish.name = 'NpcFish';
    fish.rotation.x = Math.PI / 2;
    fish.position.set(0, 1.35, 0.48);
    fish.visible = false;
    g.add(fish);
  } else {
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.48), mat('#0284c7', 0.55, 0.08));
    visor.position.set(0, 1.85, 0.08);
    g.add(visor);

    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.65, 0.08), mat('#f8fafc', 0.72, 0.02));
    apron.position.set(0, 0.92, 0.21);
    g.add(apron);

    const saleCoin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.1, 10),
      mat('#fbbf24', 0.25, 0.85, { emissive: '#f59e0b', emissiveIntensity: 0.65 }),
    );
    saleCoin.name = 'SaleCoin';
    saleCoin.rotation.x = Math.PI / 2;
    saleCoin.position.set(0, 2.55, 0);
    saleCoin.visible = false;
    g.add(saleCoin);
  }

  enableShadows(g);
  return g;
}

// 13. Floating Salvage Supply Crate
export function createSalvageCrateMesh(): THREE.Group {
  const g = new THREE.Group();
  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.3, 1.6), mat('#d97706', 0.75, 0.05));
  crate.position.y = 0.4;
  crate.rotation.set(0.08, 0.3, -0.06);
  g.add(crate);

  const strap = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.25, 1.7), mat('#f97316', 0.5, 0.1));
  strap.position.y = 0.42;
  strap.rotation.copy(crate.rotation);
  g.add(strap);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(2.1, 2.5, 18),
    new THREE.MeshBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 0.75, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.16;
  g.add(ring);

  enableShadows(g);
  return g;
}

// 14. Reef Crab Trap Buoy
export function createCrabTrapBuoyMesh(): THREE.Group {
  const g = new THREE.Group();
  const floatBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.35, 0.6, 8), mat('#ffffff', 0.6, 0.05));
  floatBottom.position.y = 0.3;
  g.add(floatBottom);

  const floatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.65, 8), mat('#ef4444', 0.55, 0.05));
  floatTop.position.y = 0.85;
  g.add(floatTop);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6), mat('#94a3b8', 0.4, 0.7));
  pole.position.y = 1.6;
  g.add(pole);

  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.36, 0.06), mat('#f43f5e', 0.5, 0.1));
  flag.position.set(0.28, 2.2, 0);
  g.add(flag);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(2.2, 2.6, 18),
    new THREE.MeshBasicMaterial({ color: '#fb7185', transparent: true, opacity: 0.78, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.16;
  g.add(ring);

  enableShadows(g);
  return g;
}

// 15. Stranded Fisher Dinghy (Sea Rescue Target)
export function createStrandedBoatMesh(): THREE.Group {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.7, 3.4), mat('#eab308', 0.65, 0.05));
  hull.position.y = 0.32;
  hull.rotation.z = 0.18;
  g.add(hull);

  const passenger = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.0, 0.45), mat('#ef4444', 0.7, 0.05));
  passenger.position.set(0, 1.05, 0.2);
  g.add(passenger);

  const flare = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 10, 8),
    mat('#fb923c', 0.2, 0.1, { emissive: '#f97316', emissiveIntensity: 1.2 }),
  );
  flare.position.set(0, 2.6, 0.2);
  g.add(flare);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(3.2, 3.8, 24),
    new THREE.MeshBasicMaterial({ color: '#f97316', transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.18;
  g.add(ring);

  enableShadows(g);
  return g;
}

// 16. Offshore Signal Patrol Buoy
export function createSignalBuoyMesh(): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 0.55, 8), mat('#f59e0b', 0.5, 0.2));
  base.position.y = 0.28;
  g.add(base);

  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.58, 2.5, 6), mat('#fef08a', 0.55, 0.15));
  tower.position.y = 1.75;
  g.add(tower);

  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.38, 10, 8),
    mat('#facc15', 0.2, 0.1, { emissive: '#f59e0b', emissiveIntensity: 1.0 }),
  );
  lantern.name = 'BuoyLantern';
  lantern.position.y = 3.2;
  g.add(lantern);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(3.6, 4.2, 24),
    new THREE.MeshBasicMaterial({ color: '#facc15', transparent: true, opacity: 0.72, side: THREE.DoubleSide }),
  );
  ring.name = 'BuoyRing';
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.18;
  g.add(ring);

  enableShadows(g);
  return g;
}

// 17. VIP Harbor Chef NPC (Home Driveway Pickup)
export function createVipChefMesh(): THREE.Group {
  const g = new THREE.Group();
  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.7, 0.35), mat('#1e293b', 0.8, 0.05));
  legs.position.y = 0.35;
  g.add(legs);

  const coat = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.85, 0.42), mat('#ffffff', 0.7, 0.02));
  coat.position.y = 1.12;
  g.add(coat);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.44, 0.44), mat('#fed7aa', 0.7, 0.02));
  head.position.y = 1.76;
  g.add(head);

  const chefHat = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.55, 8), mat('#ffffff', 0.65, 0.02));
  chefHat.position.y = 2.25;
  g.add(chefHat);

  const marker = new THREE.Mesh(
    new THREE.RingGeometry(1.4, 1.8, 18),
    new THREE.MeshBasicMaterial({ color: '#22c55e', transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
  );
  marker.rotation.x = -Math.PI / 2;
  marker.position.y = 0.12;
  g.add(marker);

  enableShadows(g);
  return g;
}

// 18. Golden Frenzy Zone Ring
export function createFrenzyZoneMesh(): THREE.Group {
  const g = new THREE.Group();
  const outer = new THREE.Mesh(
    new THREE.RingGeometry(6.2, 7.2, 28),
    new THREE.MeshBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 0.88, side: THREE.DoubleSide }),
  );
  outer.rotation.x = -Math.PI / 2;
  outer.position.y = 0.22;
  g.add(outer);

  const inner = new THREE.Mesh(
    new THREE.CircleGeometry(6.0, 24),
    new THREE.MeshBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.28, side: THREE.DoubleSide }),
  );
  inner.rotation.x = -Math.PI / 2;
  inner.position.y = 0.19;
  g.add(inner);

  return g;
}

// 19. Shoreline Fish Hatchery / Breeding Pond
export function createFishPondMesh(level: number, accentColor: string): THREE.Group {
  const g = new THREE.Group();
  if (level <= 0) {
    const marker = new THREE.Mesh(
      new THREE.RingGeometry(3.2, 3.6, 20),
      new THREE.MeshBasicMaterial({ color: accentColor, transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
    );
    marker.rotation.x = -Math.PI / 2;
    marker.position.y = 0.26;
    g.add(marker);
    return g;
  }

  const stoneMat = mat('#94a3b8', 0.85, 0.05);
  const waterMat = mat(accentColor, 0.2, 0.15, { emissive: accentColor, emissiveIntensity: 0.18 });
  const woodMat = mat('#92400e', 0.78, 0.04);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.45, 7, 18), stoneMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.35;
  g.add(rim);

  const pool = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 0.35, 18), waterMat);
  pool.position.y = 0.28;
  g.add(pool);

  const dock = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 1.4), woodMat);
  dock.position.set(0, 0.52, 3.4);
  g.add(dock);

  const fishCount = Math.min(6, 2 + level);
  for (let i = 0; i < fishCount; i++) {
    const a = (i / fishCount) * Math.PI * 2;
    const f = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.85, 5),
      mat(i % 2 === 0 ? '#fbbf24' : '#f97316', 0.35, 0.15),
    );
    f.rotation.x = Math.PI / 2;
    f.rotation.z = a;
    f.position.set(Math.cos(a) * 1.7, 0.55, Math.sin(a) * 1.7);
    g.add(f);
  }

  enableShadows(g);
  return g;
}

// 20. Fisherman Community Buildings (Crew Cottages, Guild Hall, Boatyard, Lighthouse)
export function createCommunityBuildingMesh(
  buildingId: string,
  level: number,
  accentColor: string,
): THREE.Group {
  const g = new THREE.Group();
  if (level <= 0) {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.18, 5.4), mat('#cbd5e1', 0.85, 0.02));
    pad.position.y = 0.09;
    g.add(pad);
    const outline = new THREE.Mesh(
      new THREE.BoxGeometry(6.0, 0.08, 4.6),
      mat(accentColor, 0.6, 0.05),
    );
    outline.position.y = 0.2;
    g.add(outline);
    enableShadows(g, false, true);
    return g;
  }

  const wallMat = mat('#fef3c7', 0.78, 0.02);
  const roofMat = mat(accentColor, 0.6, 0.08);
  const woodMat = mat('#78350f', 0.78, 0.04);

  if (buildingId === 'radio_lighthouse') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 1.0, 8), mat('#94a3b8', 0.85, 0.05));
    base.position.y = 0.5;
    g.add(base);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.8, 6.5 + level * 0.6, 8), mat('#ffffff', 0.6, 0.05));
    tower.position.y = 1.0 + (6.5 + level * 0.6) * 0.5;
    g.add(tower);
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.65, 1.4, 8), roofMat);
    stripe.position.y = 3.8;
    g.add(stripe);
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.9, 10, 8),
      mat('#fde047', 0.2, 0.1, { emissive: '#facc15', emissiveIntensity: 1.1 }),
    );
    beacon.position.y = 1.0 + (6.5 + level * 0.6) + 0.7;
    g.add(beacon);
    enableShadows(g);
    return g;
  }

  if (buildingId === 'crew_cottages') {
    [-1.9, 1.9].forEach((cx) => {
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.2 + level * 0.25, 3.2), wallMat);
      body.position.set(cx, 1.1 + level * 0.125, 0);
      g.add(body);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.5, 4), roofMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.set(cx, 2.8 + level * 0.25, 0);
      g.add(roof);
    });
    enableShadows(g);
    return g;
  }

  const h = 3.2 + (level - 1) * 0.5;
  const hall = new THREE.Mesh(new THREE.BoxGeometry(6.6, h, 4.8), wallMat);
  hall.position.y = h / 2 + 0.2;
  g.add(hall);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.2, 2.1, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = h + 1.2;
  g.add(roof);
  const porch = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.3, 1.4), woodMat);
  porch.position.set(0, 0.35, 3.0);
  g.add(porch);

  enableShadows(g);
  return g;
}

// 21. Dynamic Event: School of Rare Tuna
export function createTunaSchoolEventMesh(): THREE.Group {
  const g = new THREE.Group();
  const outer = new THREE.Mesh(
    new THREE.RingGeometry(6.5, 7.6, 28),
    new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.9, side: THREE.DoubleSide }),
  );
  outer.rotation.x = -Math.PI / 2;
  outer.position.y = 0.24;
  g.add(outer);

  const inner = new THREE.Mesh(
    new THREE.RingGeometry(4.2, 4.9, 24),
    new THREE.MeshBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 0.8, side: THREE.DoubleSide }),
  );
  inner.rotation.x = -Math.PI / 2;
  inner.position.y = 0.22;
  g.add(inner);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const tuna = new THREE.Mesh(
      new THREE.ConeGeometry(0.45, 1.5, 6),
      mat('#fcd34d', 0.25, 0.25, { emissive: '#f59e0b', emissiveIntensity: 0.35 }),
    );
    tuna.rotation.x = Math.PI / 2;
    tuna.position.set(Math.cos(a) * 3.5, 0.65, Math.sin(a) * 3.5);
    tuna.rotation.z = -a;
    g.add(tuna);
  }
  return g;
}

// 22. Dynamic Event: Oil Spill Slick Patch
export function createOilSlickPatchMesh(): THREE.Group {
  const g = new THREE.Group();
  const slick = new THREE.Mesh(
    new THREE.CircleGeometry(3.4, 20),
    mat('#0f172a', 0.15, 0.65, { transparent: true, opacity: 0.88 }),
  );
  slick.rotation.x = -Math.PI / 2;
  slick.position.y = 0.17;
  g.add(slick);

  const boom = new THREE.Mesh(
    new THREE.TorusGeometry(3.5, 0.22, 6, 20),
    mat('#f97316', 0.5, 0.1),
  );
  boom.rotation.x = Math.PI / 2;
  boom.position.y = 0.25;
  g.add(boom);
  return g;
}

// 23. Dynamic Event: Sunken Treasure Chest Spot
export function createTreasureChestEventMesh(): THREE.Group {
  const g = new THREE.Group();
  const chest = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.25, 1.3), mat('#92400e', 0.65, 0.1));
  chest.position.y = 0.65;
  g.add(chest);

  const goldTrim = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 0.35, 1.4),
    mat('#fbbf24', 0.25, 0.85, { emissive: '#f59e0b', emissiveIntensity: 0.5 }),
  );
  goldTrim.position.y = 0.82;
  g.add(goldTrim);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(3.2, 3.9, 24),
    new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.9, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.22;
  g.add(ring);

  enableShadows(g);
  return g;
}

// 24. Coastal Road Detour Barrier & Traffic Cones (Levels 3+)
export function createRoadBarrierMesh(): THREE.Group {
  const g = new THREE.Group();
  const orangeMat = mat('#f97316', 0.5, 0.08);
  const whiteMat = mat('#f8fafc', 0.45, 0.05);
  const darkMat = mat('#334155', 0.75, 0.2);

  [-0.95, 0.95].forEach((x) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.95, 0.25), darkMat);
    leg.position.set(x, 0.475, 0);
    g.add(leg);
  });

  const plankTop = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.3, 0.14), orangeMat);
  plankTop.position.set(0, 0.85, 0);
  g.add(plankTop);

  const stripeMid = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.32, 0.16), whiteMat);
  stripeMid.position.set(0, 0.85, 0);
  g.add(stripeMid);

  [-1.35, 1.35].forEach((cx) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.62, 6), orangeMat);
    cone.position.set(cx, 0.31, 0.35);
    g.add(cone);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.17, 0.14, 6), whiteMat);
    band.position.set(cx, 0.36, 0.35);
    g.add(band);
  });

  enableShadows(g);
  return g;
}

// 25. Shallow Kelp & Sandbar Slow Zone (Levels 2+)
export function createKelpShoalMesh(radius = 5.0): THREE.Group {
  const g = new THREE.Group();
  const sandMat = new THREE.MeshBasicMaterial({
    color: '#eab308',
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
  });
  const shoalDisc = new THREE.Mesh(new THREE.CircleGeometry(radius, 20), sandMat);
  shoalDisc.rotation.x = -Math.PI / 2;
  shoalDisc.position.y = 0.12;
  g.add(shoalDisc);

  const kelpMat = mat('#15803d', 0.72, 0.04);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const dist = radius * (0.35 + (i % 2) * 0.25);
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.15, 5), kelpMat);
    frond.position.set(Math.cos(a) * dist, 0.35, Math.sin(a) * dist);
    frond.rotation.z = Math.sin(i) * 0.25;
    g.add(frond);
  }

  const markerFloat = new THREE.Mesh(
    new THREE.SphereGeometry(0.38, 8, 6),
    mat('#facc15', 0.4, 0.1, { emissive: '#ca8a04', emissiveIntensity: 0.35 }),
  );
  markerFloat.position.set(0, 0.42, 0);
  g.add(markerFloat);

  return g;
}

// 26. Drifting Timber & Barrel Flotsam (Levels 5+)
export function createDriftingFlotsamMesh(): THREE.Group {
  const g = new THREE.Group();
  const woodMat = mat('#78350f', 0.85, 0.03);
  const ropeMat = mat('#d97706', 0.8, 0.04);
  const barrelMat = mat('#b91c1c', 0.55, 0.35);

  [-0.55, 0, 0.55].forEach((ox, idx) => {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 3.6 - idx * 0.15, 7), woodMat);
    log.rotation.z = Math.PI / 2;
    log.position.set(0, 0.22, ox);
    g.add(log);
  });

  [-1.0, 1.0].forEach((bx) => {
    const lash = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.55, 1.65), ropeMat);
    lash.position.set(bx, 0.25, 0);
    g.add(lash);
  });

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.0, 8), barrelMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0.35, 0.62, 0);
  g.add(barrel);

  const wake = new THREE.Mesh(
    new THREE.RingGeometry(1.9, 2.35, 16),
    new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.52, side: THREE.DoubleSide }),
  );
  wake.rotation.x = -Math.PI / 2;
  wake.position.y = 0.14;
  g.add(wake);

  enableShadows(g);
  return g;
}

// 27. Swirling Ocean Whirlpool Vortex (Levels 10+)
export function createWhirlpoolMesh(): THREE.Group {
  const g = new THREE.Group();

  const outerGroup = new THREE.Group();
  outerGroup.name = 'OuterVortex';
  const outer = new THREE.Mesh(
    new THREE.RingGeometry(4.6, 6.2, 24),
    new THREE.MeshBasicMaterial({ color: '#bae6fd', transparent: true, opacity: 0.65, side: THREE.DoubleSide }),
  );
  outer.rotation.x = -Math.PI / 2;
  outer.position.y = 0.16;
  outerGroup.add(outer);

  const foamMat = mat('#f0f9ff', 0.45, 0.05);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.14, 0.42), foamMat);
    rib.position.set(Math.cos(a) * 5.2, 0.2, Math.sin(a) * 5.2);
    rib.rotation.y = -a + 0.45;
    outerGroup.add(rib);
  }
  g.add(outerGroup);

  const innerGroup = new THREE.Group();
  innerGroup.name = 'InnerVortex';
  const mid = new THREE.Mesh(
    new THREE.RingGeometry(2.5, 4.1, 20),
    new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.78, side: THREE.DoubleSide }),
  );
  mid.rotation.x = -Math.PI / 2;
  mid.position.y = 0.18;
  innerGroup.add(mid);

  const innerFoamMat = mat('#7dd3fc', 0.35, 0.1);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.16, 0.35), innerFoamMat);
    fin.position.set(Math.cos(a) * 3.1, 0.22, Math.sin(a) * 3.1);
    fin.rotation.y = -a + 0.55;
    innerGroup.add(fin);
  }
  g.add(innerGroup);

  const core = new THREE.Mesh(
    new THREE.ConeGeometry(2.3, 1.4, 16, 1, true),
    mat('#0c4a6e', 0.25, 0.15, { side: THREE.DoubleSide }),
  );
  core.rotation.x = Math.PI;
  core.position.y = -0.25;
  g.add(core);

  return g;
}

// 28. Sweeping Rogue Wave Wall (Levels 22+)
export function createRogueWaveMesh(): THREE.Group {
  const g = new THREE.Group();
  const swellMat = mat('#0369a1', 0.22, 0.18, { transparent: true, opacity: 0.88 });
  const foamMat = mat('#f0f9ff', 0.55, 0.05);

  const wall = new THREE.Mesh(new THREE.BoxGeometry(13.5, 2.2, 2.4), swellMat);
  wall.position.set(0, 0.9, 0);
  g.add(wall);

  for (let i = -2; i <= 2; i++) {
    const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 2.6, 7), foamMat);
    crest.rotation.z = Math.PI / 2;
    crest.position.set(i * 2.6, 1.85, -0.35);
    g.add(crest);
  }

  const baseFoam = new THREE.Mesh(new THREE.BoxGeometry(14.0, 0.3, 3.6), foamMat);
  baseFoam.position.set(0, 0.18, 0.3);
  g.add(baseFoam);

  enableShadows(g);
  return g;
}

// 29. Jagged Sea Stack / Iceberg Spire (Levels 40+)
export function createSeaStackIcebergMesh(scale = 1.2): THREE.Group {
  const g = new THREE.Group();
  const baseMat = mat('#334155', 0.85, 0.08);
  const iceMat = mat('#e0f2fe', 0.3, 0.15);

  const spire = new THREE.Mesh(new THREE.ConeGeometry(2.4 * scale, 5.4 * scale, 6), baseMat);
  spire.position.y = 2.4 * scale;
  g.add(spire);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(1.7 * scale, 3.2 * scale, 6), iceMat);
  cap.position.y = 3.4 * scale;
  cap.rotation.y = 0.4;
  g.add(cap);

  const shelf = new THREE.Mesh(new THREE.DodecahedronGeometry(1.6 * scale, 0), iceMat);
  shelf.position.set(1.45 * scale, 0.7 * scale, 0.8 * scale);
  g.add(shelf);

  const surf = new THREE.Mesh(
    new THREE.RingGeometry(2.5 * scale, 3.2 * scale, 18),
    new THREE.MeshBasicMaterial({ color: '#bae6fd', transparent: true, opacity: 0.68, side: THREE.DoubleSide }),
  );
  surf.rotation.x = -Math.PI / 2;
  surf.position.y = 0.15;
  g.add(surf);

  enableShadows(g);
  return g;
}

// 30. Separate Drive-Thru Takeaway Cash Counter Booth
export function createTakeawayCashCounterMesh(): THREE.Group {
  const g = new THREE.Group();
  const baseMat = mat('#cbd5e1', 0.85, 0.04);
  const wallMat = mat('#fffbeb', 0.78, 0.03);
  const roofMat = mat('#f59e0b', 0.48, 0.12);
  const stripeMat = mat('#ffffff', 0.6, 0.05);
  const counterMat = mat('#78350f', 0.72, 0.05);
  const metalMat = mat('#334155', 0.35, 0.65);

  const pad = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.35, 3.8), baseMat);
  pad.position.y = 0.175;
  g.add(pad);

  const booth = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.5, 2.8), wallMat);
  booth.position.set(0, 1.55, 0);
  g.add(booth);

  // Serving window cutout frame & counter shelf facing the drive-thru lane (+z)
  const windowFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 1.05, 0.24),
    mat('#0f172a', 0.25, 0.2),
  );
  windowFrame.position.set(0, 1.65, 1.38);
  g.add(windowFrame);

  const windowShelf = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.2, 0.72), counterMat);
  windowShelf.position.set(0, 1.12, 1.62);
  g.add(windowShelf);

  // Green-screen Cash Register on counter
  const register = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.45, 0.48), metalMat);
  register.position.set(0.75, 1.44, 1.55);
  g.add(register);
  const screen = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.26, 0.08),
    mat('#22c55e', 0.2, 0.1, { emissive: '#16a34a', emissiveIntensity: 0.7 }),
  );
  screen.position.set(0.75, 1.68, 1.68);
  g.add(screen);

  // Stacked Takeaway Fish Boxes ready for pickup
  [-0.75, -0.32].forEach((bx, idx) => {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 0.36), mat('#38bdf8', 0.45, 0.1));
    box.position.set(bx, 1.35 + idx * 0.08, 1.56);
    g.add(box);
  });

  // Striped Drive-Thru Awning Roof
  for (let i = 0; i < 5; i++) {
    const seg = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 0.34, 4.0),
      i % 2 === 0 ? roofMat : stripeMat,
    );
    seg.position.set(-2.12 + i * 1.06, 2.95, 0.35);
    g.add(seg);
  }

  // Rooftop "TAKEAWAY CASH" Sign Board
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.75, 0.22), mat('#0f172a', 0.45, 0.2));
  signBoard.position.set(0, 3.55, 1.45);
  g.add(signBoard);
  const signTrim = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.45, 0.26),
    mat('#facc15', 0.35, 0.2, { emissive: '#eab308', emissiveIntensity: 0.45 }),
  );
  signTrim.position.set(0, 3.55, 1.46);
  g.add(signTrim);

  // Pickup Zone Sell Ring on the drive-thru curb
  const sellRing = new THREE.Mesh(
    new THREE.RingGeometry(1.7, 2.2, 22),
    new THREE.MeshBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
  );
  sellRing.name = 'StoreSellRing';
  sellRing.rotation.x = -Math.PI / 2;
  sellRing.position.set(0, 0.16, 2.55);
  sellRing.visible = false;
  g.add(sellRing);

  enableShadows(g);
  return g;
}

// 31. Customer Takeaway Car (drives up, queues at Cash Counter, collects fish box, drives out)
export function createTakeawayCustomerCarMesh(bodyColor: string): THREE.Group {
  const g = new THREE.Group();
  const paintMat = mat(bodyColor, 0.35, 0.35);
  const glassMat = mat('#bae6fd', 0.15, 0.2, { transparent: true, opacity: 0.78 });
  const tireMat = mat('#0f172a', 0.88, 0.05);
  const rimMat = mat('#e2e8f0', 0.25, 0.8);

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.65, 3.5), paintMat);
  chassis.position.set(0, 0.58, 0);
  g.add(chassis);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.58, 1.85), paintMat);
  cabin.position.set(0, 1.18, -0.1);
  g.add(cabin);

  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.4, 1.5), glassMat);
  glass.position.set(0, 1.18, -0.1);
  g.add(glass);

  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 8);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.27, 6);
  hubGeo.rotateZ(Math.PI / 2);

  [
    [-0.9, 1.05],
    [0.9, 1.05],
    [-0.9, -1.05],
    [0.9, -1.05],
  ].forEach(([wx, wz]) => {
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    tire.position.set(wx, 0.32, wz);
    g.add(tire);
    const hub = new THREE.Mesh(hubGeo, rimMat);
    hub.position.set(wx, 0.32, wz);
    g.add(hub);
  });

  // Roof/Trunk Takeaway Fish Crate (shown once picked up from Cash Counter)
  const boxGroup = new THREE.Group();
  boxGroup.name = 'TakeawayFishBox';
  const crate = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.45, 0.68),
    mat('#38bdf8', 0.45, 0.12),
  );
  crate.position.set(0, 1.68, -0.1);
  boxGroup.add(crate);
  const fishTail = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.48, 5),
    mat('#fbbf24', 0.35, 0.2),
  );
  fishTail.rotation.z = 0.6;
  fishTail.position.set(0.1, 1.98, -0.1);
  boxGroup.add(fishTail);
  boxGroup.visible = false;
  g.add(boxGroup);

  enableShadows(g);
  return g;
}

// 32. Prowling Great White Shark Obstacle (Biting sinks the ship!)
export function createSharkMesh(): THREE.Group {
  const g = new THREE.Group();
  const topMat = mat('#334155', 0.32, 0.14);
  const bellyMat = mat('#e2e8f0', 0.48, 0.05);
  const finMat = mat('#1e293b', 0.36, 0.12);
  const toothMat = mat('#f8fafc', 0.25, 0.1);

  // Streamlined torso
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.72, 2.8, 8), topMat);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 0.22, 0);
  g.add(body);

  // Pale underbelly
  const belly = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.58, 2.3, 8), bellyMat);
  belly.rotation.x = Math.PI / 2;
  belly.position.set(0, 0.06, 0);
  g.add(belly);

  // Pointed snout (+Z forward)
  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.56, 1.55, 8), topMat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, 0.22, 1.95);
  g.add(snout);

  // White jagged teeth rim under snout
  const jaw = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.85, 6), toothMat);
  jaw.rotation.x = Math.PI / 2;
  jaw.position.set(0, 0.04, 1.78);
  g.add(jaw);

  // Iconic tall Shark Dorsal Fin slicing above waves
  const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.55, 4), finMat);
  dorsal.scale.set(0.32, 1, 1.15);
  dorsal.rotation.x = -0.28;
  dorsal.position.set(0, 1.05, 0.1);
  g.add(dorsal);

  // Twin Pectoral Fins
  [-1, 1].forEach((side) => {
    const pec = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.15, 4), finMat);
    pec.scale.set(0.3, 1, 0.85);
    pec.rotation.z = side * -1.25;
    pec.rotation.x = 0.25;
    pec.position.set(side * 0.78, 0.1, 0.45);
    g.add(pec);
  });

  // Articulated Swishing Tail Fin
  const tailGroup = new THREE.Group();
  tailGroup.name = 'SharkTail';
  tailGroup.position.set(0, 0.24, -1.4);

  const tailShaft = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.4, 7), topMat);
  tailShaft.rotation.x = -Math.PI / 2;
  tailShaft.position.set(0, 0, -0.6);
  tailGroup.add(tailShaft);

  const tailBladeTop = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.2, 4), finMat);
  tailBladeTop.scale.set(0.25, 1, 0.9);
  tailBladeTop.rotation.x = -0.45;
  tailBladeTop.position.set(0, 0.45, -1.25);
  tailGroup.add(tailBladeTop);

  const tailBladeBot = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.8, 4), finMat);
  tailBladeBot.scale.set(0.25, 1, 0.9);
  tailBladeBot.rotation.x = Math.PI + 0.35;
  tailBladeBot.position.set(0, -0.25, -1.2);
  tailGroup.add(tailBladeBot);
  g.add(tailGroup);

  // Red predator surface ring so player clearly spots stalking sharks
  const dangerRing = new THREE.Mesh(
    new THREE.RingGeometry(2.1, 2.55, 22),
    new THREE.MeshBasicMaterial({ color: '#ef4444', transparent: true, opacity: 0.72, side: THREE.DoubleSide }),
  );
  dangerRing.rotation.x = -Math.PI / 2;
  dangerRing.position.y = 0.16;
  g.add(dangerRing);

  enableShadows(g);
  return g;
}

// 33. Giant Ocean Whale Obstacle (Heavy hull bump & water spout)
export function createWhaleMesh(): THREE.Group {
  const g = new THREE.Group();
  const backMat = mat('#1e3a8a', 0.38, 0.12);
  const bellyMat = mat('#cbd5e1', 0.56, 0.04);
  const flukeMat = mat('#172554', 0.42, 0.1);
  const spoutMat = mat('#e0f2fe', 0.2, 0.05, { transparent: true, opacity: 0.72 });

  // Massive rounded head & main body
  const head = new THREE.Mesh(new THREE.SphereGeometry(1.55, 10, 8), backMat);
  head.scale.set(1.05, 0.85, 1.45);
  head.position.set(0, 0.45, 1.4);
  g.add(head);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.5, 4.4, 9), backMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 0.42, -0.6);
  g.add(torso);

  const underbelly = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.25, 4.0, 8), bellyMat);
  underbelly.rotation.x = Math.PI / 2;
  underbelly.position.set(0, 0.08, -0.3);
  g.add(underbelly);

  // Small ridge dorsal nub
  const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.65, 5), flukeMat);
  dorsal.rotation.x = -0.35;
  dorsal.position.set(0, 1.45, -1.1);
  g.add(dorsal);

  // Wide Pectoral Flippers
  [-1, 1].forEach((side) => {
    const flipper = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.22, 0.75), flukeMat);
    flipper.rotation.y = side * -0.35;
    flipper.rotation.z = side * -0.15;
    flipper.position.set(side * 1.85, 0.15, 0.65);
    g.add(flipper);
  });

  // Articulated Horizontal Tail Flukes
  const tailGroup = new THREE.Group();
  tailGroup.name = 'WhaleTail';
  tailGroup.position.set(0, 0.35, -2.7);

  const peduncle = new THREE.Mesh(new THREE.ConeGeometry(0.85, 2.1, 8), backMat);
  peduncle.rotation.x = -Math.PI / 2;
  peduncle.position.set(0, 0, -0.8);
  tailGroup.add(peduncle);

  [-1, 1].forEach((side) => {
    const fluke = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.2, 0.95), flukeMat);
    fluke.rotation.y = side * 0.32;
    fluke.position.set(side * 0.85, 0, -1.75);
    tailGroup.add(fluke);
  });
  g.add(tailGroup);

  // Animated Blowhole Water Spout Spray
  const spout = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.2, 8), spoutMat);
  spout.name = 'WhaleSpout';
  spout.rotation.x = Math.PI;
  spout.position.set(0, 2.4, 1.35);
  g.add(spout);

  // Cyan/white foam wake ring
  const wake = new THREE.Mesh(
    new THREE.RingGeometry(3.5, 4.15, 24),
    new THREE.MeshBasicMaterial({ color: '#bae6fd', transparent: true, opacity: 0.52, side: THREE.DoubleSide }),
  );
  wake.rotation.x = -Math.PI / 2;
  wake.position.y = 0.15;
  g.add(wake);

  enableShadows(g);
  return g;
}




