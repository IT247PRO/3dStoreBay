import * as THREE from 'three';
import { DOCK_X_POSITIONS, YARD_CONSTANTS } from '../simulation/initialData';
import { YardTextureSet } from './textures';

export interface DockVisual {
  id: string;
  doorMesh: THREE.Mesh;
  statusLightMat: THREE.MeshStandardMaterial;
  statusStripMat: THREE.MeshBasicMaterial;
  palletGroup: THREE.Group;
  pallets: THREE.Group[];
  hitBox: THREE.Mesh;
  highlightMesh: THREE.Mesh;
}

export interface WarehouseBuildResult {
  group: THREE.Group;
  docks: DockVisual[];
  windowMat: THREE.MeshStandardMaterial;
  gateBarrierPivot: THREE.Group;
  poleBulbMats: THREE.MeshStandardMaterial[];
  poleLights: THREE.PointLight[];
}

export interface TruckVisual {
  group: THREE.Group;
  leftDoorPivot: THREE.Group;
  rightDoorPivot: THREE.Group;
  beaconMat: THREE.MeshStandardMaterial;
  headlightMat: THREE.MeshStandardMaterial;
  wheels: THREE.Mesh[];
  hitBox: THREE.Mesh;
}

export interface ForkliftVisual {
  group: THREE.Group;
  carriageGroup: THREE.Group;
  palletLoad: THREE.Group;
  strobeMat: THREE.MeshStandardMaterial;
  hitBox: THREE.Mesh;
}

const BOX_COLORS = ['#c89f6d', '#b88952', '#d2b48c', '#9c7850', '#64748b'];

export function createPalletCargo(woodMap: THREE.CanvasTexture, boxCount = 2): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodMap,
    roughness: 0.9,
    metalness: 0.0,
  });

  // Wooden pallet base
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.12, 1.05), woodMat);
  deck.position.y = 0.06;
  deck.castShadow = true;
  deck.receiveShadow = true;
  g.add(deck);

  // Stacked cartons
  const cartonH = boxCount === 1 ? 0.65 : 0.56;
  for (let i = 0; i < boxCount; i++) {
    const color = BOX_COLORS[(i * 2 + Math.floor(Math.random() * 2)) % BOX_COLORS.length];
    const cartonMat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.85,
      metalness: 0.0,
    });
    const w = i === 0 ? 1.04 : 0.92;
    const d = i === 0 ? 0.94 : 0.84;
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, cartonH, d), cartonMat);
    box.position.y = 0.12 + cartonH / 2 + i * (cartonH + 0.02);
    box.castShadow = true;
    box.receiveShadow = true;
    g.add(box);
  }

  // Dark stretch strap accent
  const strapMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6, metalness: 0.1 });
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.06, boxCount * cartonH + 0.04, 0.96), strapMat);
  strap.position.y = 0.12 + (boxCount * cartonH) / 2;
  g.add(strap);

  return g;
}

export function createWarehouseBuilding(textures: YardTextureSet): WarehouseBuildResult {
  const group = new THREE.Group();
  const docks: DockVisual[] = [];
  const poleBulbMats: THREE.MeshStandardMaterial[] = [];
  const poleLights: THREE.PointLight[] = [];

  const wallMat = new THREE.MeshStandardMaterial({
    map: textures.corrugatedMap,
    bumpMap: textures.corrugatedBump,
    bumpScale: 0.12,
    roughness: 0.62,
    metalness: 0.28,
  });

  const baseConcreteMat = new THREE.MeshStandardMaterial({
    color: '#94a3b8',
    roughness: 0.9,
    metalness: 0.02,
  });

  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.48,
    metalness: 0.55,
  });

  const bollardMat = new THREE.MeshStandardMaterial({
    color: '#eab308',
    roughness: 0.42,
    metalness: 0.25,
  });

  const windowMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    emissive: '#38bdf8',
    emissiveIntensity: 0.06,
    roughness: 0.14,
    metalness: 0.72,
  });

  // Main warehouse shell (56m wide × 20m deep × 10.6m tall)
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(56, 10.2, 20), wallMat);
  mainBody.position.set(0, 5.1, -14);
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  group.add(mainBody);

  // Architectural concrete plinth along bottom 1.5m
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(56.3, 1.45, 20.3), baseConcreteMat);
  plinth.position.set(0, 0.725, -14);
  plinth.receiveShadow = true;
  group.add(plinth);

  // Dark roof parapet band
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(56.6, 0.85, 20.6), darkTrimMat);
  parapet.position.set(0, 10.45, -14);
  parapet.castShadow = true;
  group.add(parapet);

  // Clerestory daylight window strip along front upper facade
  const windowStrip = new THREE.Mesh(new THREE.BoxGeometry(49, 1.35, 0.2), windowMat);
  windowStrip.position.set(0, 8.15, -3.95);
  group.add(windowStrip);

  // Structural vertical pilasters dividing facade bays
  for (let i = 0; i <= 9; i++) {
    const px = -27 + i * 6;
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.45, 10.2, 0.42), darkTrimMat);
    pilaster.position.set(px, 5.1, -3.88);
    pilaster.castShadow = true;
    group.add(pilaster);
  }

  // Main rooftop STOWBAY signage fascia
  const signFrame = new THREE.Mesh(new THREE.BoxGeometry(16.6, 3.0, 0.5), darkTrimMat);
  signFrame.position.set(0, 11.4, -4.1);
  signFrame.castShadow = true;
  group.add(signFrame);

  const signFace = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 2.65),
    new THREE.MeshStandardMaterial({
      map: textures.signageMap,
      roughness: 0.45,
      metalness: 0.1,
      emissive: '#ffffff',
      emissiveMap: textures.signageMap,
      emissiveIntensity: 0.18,
    }),
  );
  signFace.position.set(0, 11.4, -3.83);
  group.add(signFace);

  // Rooftop HVAC units (composite multi-part groups)
  const hvacMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.55, metalness: 0.4 });
  [-18, -8, 12, 20].forEach((hx) => {
    const hvac = new THREE.Group();
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.4, 2.6), hvacMat);
    chassis.position.y = 0.7;
    chassis.castShadow = true;
    hvac.add(chassis);
    const fanShroud = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.25, 14), darkTrimMat);
    fanShroud.position.set(-0.7, 1.45, 0);
    hvac.add(fanShroud);
    const fanShroud2 = fanShroud.clone();
    fanShroud2.position.set(0.7, 1.45, 0);
    hvac.add(fanShroud2);
    hvac.position.set(hx, 10.2, -16.5);
    group.add(hvac);
  });

  // Rooftop solar panel banks
  const solarMat = new THREE.MeshStandardMaterial({
    map: textures.solarMap,
    roughness: 0.18,
    metalness: 0.78,
  });
  [-14, 0, 14].forEach((sx) => {
    const array = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.14, 5.2), solarMat);
    array.position.set(sx, 10.65, -9.5);
    array.rotation.x = 0.16;
    array.castShadow = true;
    group.add(array);
  });

  // West-side office annex wing (gives architectural silhouette richness)
  const annex = new THREE.Mesh(new THREE.BoxGeometry(8.5, 6.2, 13), wallMat);
  annex.position.set(-32.2, 3.1, -13);
  annex.castShadow = true;
  annex.receiveShadow = true;
  group.add(annex);

  const annexTrim = new THREE.Mesh(new THREE.BoxGeometry(8.9, 0.55, 13.4), darkTrimMat);
  annexTrim.position.set(-32.2, 6.3, -13);
  group.add(annexTrim);

  const annexWin = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.2, 0.2), windowMat);
  annexWin.position.set(-32.2, 3.8, -6.45);
  group.add(annexWin);

  // Forklift charging station rack on west apron (-29.8, z: 2..11)
  const chargerBodyMat = new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.4, metalness: 0.4 });
  [2.0, 5.0, 8.0, 11.0].forEach((cz) => {
    const station = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.8, 0.85), chargerBodyMat);
    station.position.set(-29.7, 0.9, cz);
    station.castShadow = true;
    group.add(station);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.18, 0.9), darkTrimMat);
    cap.position.set(-29.7, 1.86, cz);
    group.add(cap);
  });

  // Build 8 composite loading docks along z = -4
  DOCK_X_POSITIONS.forEach((dx, idx) => {
    const dockId = `dock-${idx + 1}`;
    const dockGroup = new THREE.Group();
    dockGroup.position.set(dx, 0, YARD_CONSTANTS.WAREHOUSE_Z_FACE);

    // Dark recessed doorway interior backing
    const recess = new THREE.Mesh(
      new THREE.BoxGeometry(3.5, 4.1, 0.35),
      new THREE.MeshStandardMaterial({ color: '#0b1220', roughness: 0.95 }),
    );
    recess.position.set(0, 2.55, 0.08);
    dockGroup.add(recess);

    // Animated rolling steel sectional shutter door
    const doorMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.45,
      metalness: 0.55,
    });
    const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(3.3, 3.7, 0.14), doorMat);
    doorMesh.position.set(0, 2.35, 0.24);
    doorMesh.castShadow = true;
    dockGroup.add(doorMesh);

    // Rubber cushion dock shelter frame
    const shelterMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.9, metalness: 0.05 });
    const leftPad = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.2, 0.65), shelterMat);
    leftPad.position.set(-1.9, 2.55, 0.32);
    const rightPad = leftPad.clone();
    rightPad.position.set(1.9, 2.55, 0.32);
    const topPad = new THREE.Mesh(new THREE.BoxGeometry(4.25, 0.55, 0.72), shelterMat);
    topPad.position.set(0, 4.65, 0.35);
    dockGroup.add(leftPad, rightPad, topPad);

    // Cantilevered steel dock canopy
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.22, 2.4), darkTrimMat);
    canopy.position.set(0, 5.25, 1.15);
    canopy.castShadow = true;
    dockGroup.add(canopy);

    // Crisp dock number badge on canopy fascia
    const badge = new THREE.Mesh(
      new THREE.PlaneGeometry(1.4, 0.7),
      new THREE.MeshBasicMaterial({ map: textures.dockNumberMaps[idx] }),
    );
    badge.position.set(0, 5.28, 2.37);
    dockGroup.add(badge);

    // Status indicator light housing + glowing lens next to canopy
    const statusLightMat = new THREE.MeshStandardMaterial({
      color: '#16a34a',
      emissive: '#16a34a',
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });
    const statusBeacon = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.35, 0.22), statusLightMat);
    statusBeacon.position.set(1.85, 5.28, 2.35);
    dockGroup.add(statusBeacon);

    // Subtle ground apron edge status strip (coplanar-safe y = 0.04)
    const statusStripMat = new THREE.MeshBasicMaterial({
      color: '#16a34a',
      transparent: true,
      opacity: 0.85,
    });
    const statusStrip = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.24), statusStripMat);
    statusStrip.rotation.x = -Math.PI / 2;
    statusStrip.position.set(0, 0.04, 14.3);
    dockGroup.add(statusStrip);

    // Yellow safety bollards
    [-2.45, 2.45].forEach((bx) => {
      const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.05, 10), bollardMat);
      bollard.position.set(bx, 0.525, 1.0);
      bollard.castShadow = true;
      dockGroup.add(bollard);
    });

    // Concrete dock leveler platform lip
    const lip = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.65, 1.0), baseConcreteMat);
    lip.position.set(0, 0.325, 0.5);
    lip.receiveShadow = true;
    dockGroup.add(lip);

    // Staged pallets neatly aligned beside bay
    const palletGroup = new THREE.Group();
    const pallets: THREE.Group[] = [];
    for (let p = 0; p < 6; p++) {
      const pallet = createPalletCargo(textures.woodMap, p % 2 === 0 ? 2 : 1);
      pallet.position.set(p < 3 ? -2.8 : 2.8, 0, 1.8 + (p % 3) * 1.45);
      pallet.visible = false;
      palletGroup.add(pallet);
      pallets.push(pallet);
    }
    dockGroup.add(palletGroup);

    // Subtle ground highlight plane when selected
    const highlightMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 14.6),
      new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
      }),
    );
    highlightMesh.rotation.x = -Math.PI / 2;
    highlightMesh.position.set(0, 0.05, 7.2);
    highlightMesh.visible = false;
    dockGroup.add(highlightMesh);

    // Invisible simplified hitbox for fast, reliable clicking
    const hitBox = new THREE.Mesh(
      new THREE.BoxGeometry(5.4, 5.6, 14.2),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hitBox.position.set(0, 2.8, 7.0);
    hitBox.userData = { entityType: 'dock', entityId: dockId };
    dockGroup.add(hitBox);

    group.add(dockGroup);
    docks.push({
      id: dockId,
      doorMesh,
      statusLightMat,
      statusStripMat,
      palletGroup,
      pallets,
      hitBox,
      highlightMesh,
    });
  });

  // Gatehouse & animated barrier arm at east entrance (x = 35, z = 18.1)
  const gateGroup = new THREE.Group();
  gateGroup.position.set(YARD_CONSTANTS.GATE_X, 0, 18.15);

  const booth = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.1, 2.2), wallMat);
  booth.position.set(0, 1.55, 0);
  booth.castShadow = true;
  gateGroup.add(booth);

  const boothRoof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.28, 2.9), darkTrimMat);
  boothRoof.position.set(0, 3.22, 0);
  boothRoof.castShadow = true;
  gateGroup.add(boothRoof);

  const boothWin = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.1, 2.24), windowMat);
  boothWin.position.set(0, 1.95, 0);
  gateGroup.add(boothWin);

  // Barrier pedestal + rotating arm
  const ped = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.1, 0.45), bollardMat);
  ped.position.set(-0.6, 0.55, -1.6);
  gateGroup.add(ped);

  const gateBarrierPivot = new THREE.Group();
  gateBarrierPivot.position.set(-0.6, 1.0, -1.6);
  const arm = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.14, 4.8),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 }),
  );
  arm.position.set(0, 0, -2.4);
  arm.castShadow = true;
  gateBarrierPivot.add(arm);
  const armTip = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.16, 1.1),
    new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.4 }),
  );
  armTip.position.set(0, 0, -4.1);
  gateBarrierPivot.add(armTip);
  gateGroup.add(gateBarrierPivot);
  group.add(gateGroup);

  // Yard LED floodlight poles along perimeter
  const poleMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.42, metalness: 0.72 });
  const poleCoords: [number, number][] = [
    [-26, 22.8],
    [-6, 22.8],
    [14, 22.8],
    [32, 22.8],
    [-28, 12.6],
    [32, 12.6],
  ];
  poleCoords.forEach(([px, pz], i) => {
    const pole = new THREE.Group();
    pole.position.set(px, 0, pz);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 9.5, 8), poleMat);
    mast.position.y = 4.75;
    mast.castShadow = true;
    pole.add(mast);

    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, 0.42), darkTrimMat);
    crossbar.position.y = 9.5;
    pole.add(crossbar);

    const bulbMat = new THREE.MeshStandardMaterial({
      color: '#fef3c7',
      emissive: '#fbbf24',
      emissiveIntensity: 0.05,
      roughness: 0.2,
    });
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.32), bulbMat);
    bulb.position.y = 9.4;
    pole.add(bulb);
    poleBulbMats.push(bulbMat);

    // Subtle warm point light pool on key poles (active mainly in Dark mode)
    if (i < 3) {
      const pl = new THREE.PointLight('#fbbf24', 0, 28, 1.5);
      pl.position.set(0, 8.8, -2);
      pole.add(pl);
      poleLights.push(pl);
    }

    group.add(pole);
  });

  // Perimeter low chain-link / concrete fence rails
  const fenceMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.65, metalness: 0.5 });
  const westFence = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.7, 56), fenceMat);
  westFence.position.set(-39.5, 0.85, 6);
  group.add(westFence);

  const northFence = new THREE.Mesh(new THREE.BoxGeometry(84, 1.7, 0.18), fenceMat);
  northFence.position.set(2, 0.85, -26.5);
  group.add(northFence);

  // Stylized InstancedMesh trees along outer perimeter (zero void box!)
  const treeCoords: [number, number, number][] = [];
  for (let tx = -42; tx <= 46; tx += 7.5) {
    treeCoords.push([tx, -31 - (Math.abs(tx) % 4), 0.9 + ((Math.abs(tx) * 7) % 5) * 0.08]);
  }
  for (let tz = -22; tz <= 30; tz += 8) {
    treeCoords.push([-45 - (Math.abs(tz) % 3), tz, 0.85 + ((Math.abs(tz) * 5) % 4) * 0.09]);
  }
  for (let tx = -36; tx <= 26; tx += 8.5) {
    treeCoords.push([tx, 37 + (Math.abs(tx) % 3), 0.85 + ((Math.abs(tx) * 3) % 4) * 0.08]);
  }

  const trunkGeo = new THREE.CylinderGeometry(0.24, 0.34, 2.6, 7);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.95 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);

  const canopyGeo = new THREE.DodecahedronGeometry(2.1, 1);
  const canopyMat = new THREE.MeshStandardMaterial({ color: '#4d7c5b', roughness: 0.88 });
  const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCoords.length);
  canopies.castShadow = true;

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  treeCoords.forEach(([x, z, s], i) => {
    dummy.position.set(x, 1.3 * s, z);
    dummy.scale.set(s, s, s);
    dummy.rotation.set(0, i * 1.1, 0);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, 3.6 * s, z);
    dummy.scale.set(s * (0.95 + (i % 3) * 0.1), s * 1.12, s * 0.95);
    dummy.updateMatrix();
    canopies.setMatrixAt(i, dummy.matrix);

    tint.setHSL(0.36 + (i % 4) * 0.02, 0.24, 0.34 + (i % 3) * 0.05);
    canopies.setColorAt(i, tint);
  });
  trunks.computeBoundingSphere();
  canopies.computeBoundingSphere();
  group.add(trunks, canopies);

  return {
    group,
    docks,
    windowMat,
    gateBarrierPivot,
    poleBulbMats,
    poleLights,
  };
}

/**
 * Composite multi-part semi-truck tractor + 53ft dry-van/reefer trailer.
 * Local orientation: +Z is front of cab (nose), -Z is rear trailer doors.
 * Total length ~ 12.2m (fits neatly in 14m apron bay).
 */
export function createTruckRig(
  truckId: string,
  liveryColor: string,
  cabColor: string,
  contactShadowMap: THREE.CanvasTexture,
): TruckVisual {
  const group = new THREE.Group();
  const wheels: THREE.Mesh[] = [];

  const bodyWhiteMat = new THREE.MeshStandardMaterial({
    color: '#eef2f6',
    roughness: 0.42,
    metalness: 0.14,
  });
  const liveryMat = new THREE.MeshStandardMaterial({
    color: liveryColor,
    roughness: 0.36,
    metalness: 0.22,
  });
  const cabMat = new THREE.MeshStandardMaterial({
    color: cabColor,
    roughness: 0.34,
    metalness: 0.35,
  });
  const chassisMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.65,
    metalness: 0.6,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.1,
    metalness: 0.85,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: '#17191c',
    roughness: 0.92,
    metalness: 0.05,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.25,
    metalness: 0.85,
  });

  // Ground contact shadow plane
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(4.0, 14.2),
    new THREE.MeshBasicMaterial({
      map: contactShadowMap,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0, 0.03, 0.1);
  group.add(shadowPlane);

  // --- Trailer (-6.2 to +2.4) ---
  const trailerBox = new THREE.Mesh(new THREE.BoxGeometry(2.52, 2.75, 8.6), bodyWhiteMat);
  trailerBox.position.set(0, 2.52, -1.9);
  trailerBox.castShadow = true;
  trailerBox.receiveShadow = true;
  group.add(trailerBox);

  // Carrier livery stripe on both sides
  const leftStripe = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.72, 8.5), liveryMat);
  leftStripe.position.set(0, 2.7, -1.9);
  group.add(leftStripe);

  // Dark trailer frame rail
  const frame = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.26, 10.6), chassisMat);
  frame.position.set(0, 1.02, -0.35);
  group.add(frame);

  // Reefer / nose unit accent
  const noseUnit = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.6, 0.45), chassisMat);
  noseUnit.position.set(0, 2.85, 2.52);
  group.add(noseUnit);

  // Animated rear trailer double doors (facing -Z)
  const leftDoorPivot = new THREE.Group();
  leftDoorPivot.position.set(-1.24, 2.52, -6.2);
  const leftDoor = new THREE.Mesh(new THREE.BoxGeometry(1.22, 2.66, 0.1), bodyWhiteMat);
  leftDoor.position.set(0.61, 0, 0);
  leftDoorPivot.add(leftDoor);
  group.add(leftDoorPivot);

  const rightDoorPivot = new THREE.Group();
  rightDoorPivot.position.set(1.24, 2.52, -6.2);
  const rightDoor = new THREE.Mesh(new THREE.BoxGeometry(1.22, 2.66, 0.1), bodyWhiteMat);
  rightDoor.position.set(-0.61, 0, 0);
  rightDoorPivot.add(rightDoor);
  group.add(rightDoorPivot);

  // Rear taillights
  const tailMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#dc2626',
    emissiveIntensity: 0.55,
  });
  [-0.95, 0.95].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.08), tailMat);
    tl.position.set(tx, 1.05, -6.22);
    group.add(tl);
  });

  // --- Tractor Cab (+2.8 to +6.0) ---
  const cabBody = new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.85, 2.15), cabMat);
  cabBody.position.set(0, 1.98, 3.85);
  cabBody.castShadow = true;
  cabBody.receiveShadow = true;
  group.add(cabBody);

  // Aerodynamic roof fairing
  const fairing = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.85, 1.6), cabMat);
  fairing.position.set(0, 3.12, 3.65);
  fairing.rotation.x = -0.22;
  fairing.castShadow = true;
  group.add(fairing);

  // Front engine hood
  const hood = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.05, 1.35), cabMat);
  hood.position.set(0, 1.5, 5.45);
  hood.castShadow = true;
  group.add(hood);

  // Chrome bumper & grille
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.36, 0.32), rimMat);
  bumper.position.set(0, 0.92, 6.12);
  group.add(bumper);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.72, 0.1), rimMat);
  grille.position.set(0, 1.52, 6.13);
  group.add(grille);

  // Windshield & side glass
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.78, 0.14), glassMat);
  windshield.position.set(0, 2.38, 4.92);
  group.add(windshield);

  const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.68, 1.05), glassMat);
  sideGlass.position.set(0, 2.35, 4.18);
  group.add(sideGlass);

  // Headlights
  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#fef9c3',
    emissive: '#fef08a',
    emissiveIntensity: 0.4,
  });
  [-0.86, 0.86].forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.08), headlightMat);
    hl.position.set(hx, 1.28, 6.14);
    group.add(hl);
  });

  // Amber backup / roof warning beacon
  const beaconMat = new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    emissive: '#f59e0b',
    emissiveIntensity: 0.08,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.2, 10), beaconMat);
  beacon.position.set(0, 3.62, 3.85);
  group.add(beacon);

  // Dual fuel tanks
  [-1.08, 1.08].forEach((fx) => {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.4, 10), rimMat);
    tank.rotation.x = Math.PI / 2;
    tank.position.set(fx, 0.82, 3.85);
    group.add(tank);
  });

  // Wheels (steer axle + drive tandem + trailer tandem)
  const wheelGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.34, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.36, 10);
  hubGeo.rotateZ(Math.PI / 2);

  const axleZ = [5.35, 3.35, 2.2, -3.55, -4.75];
  axleZ.forEach((wz) => {
    [-1.18, 1.18].forEach((wx) => {
      const wheel = new THREE.Mesh(wheelGeo, tireMat);
      wheel.position.set(wx, 0.52, wz);
      wheel.castShadow = true;
      const hub = new THREE.Mesh(hubGeo, rimMat);
      wheel.add(hub);
      group.add(wheel);
      wheels.push(wheel);
    });
  });

  // Invisible click proxy hitbox
  const hitBox = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 4.2, 13.0),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitBox.position.set(0, 2.1, -0.1);
  hitBox.userData = { entityType: 'truck', entityId: truckId };
  group.add(hitBox);

  return {
    group,
    leftDoorPivot,
    rightDoorPivot,
    beaconMat,
    headlightMat,
    wheels,
    hitBox,
  };
}

/**
 * Composite multi-part industrial forklift with animated mast carriage & pallet cargo.
 * Local orientation: +Z is front (forks), -Z is counterweight rear.
 */
export function createForkliftRig(
  forkliftId: string,
  color: string,
  woodMap: THREE.CanvasTexture,
  contactShadowMap: THREE.CanvasTexture,
): ForkliftVisual {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.38, metalness: 0.28 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6, metalness: 0.55 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.28, metalness: 0.85 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#17191c', roughness: 0.92 });

  // Ground contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 3.2),
    new THREE.MeshBasicMaterial({
      map: contactShadowMap,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  // Lower chassis + rear counterweight
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.72, 1.92), bodyMat);
  body.position.set(0, 0.62, -0.15);
  body.castShadow = true;
  group.add(body);

  const counterweight = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.92, 0.62), darkMat);
  counterweight.position.set(0, 0.74, -1.08);
  counterweight.castShadow = true;
  group.add(counterweight);

  // Operator seat & silhouette
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.52), darkMat);
  seat.position.set(0, 1.18, -0.25);
  group.add(seat);

  const driverTorso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.25, 0.55, 8),
    new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.7 }),
  );
  driverTorso.position.set(0, 1.52, -0.22);
  group.add(driverTorso);

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 10, 8),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 }),
  );
  helmet.position.set(0, 1.92, -0.18);
  group.add(helmet);

  // 4-post overhead safety cage
  [
    [-0.5, 0.5],
    [0.5, 0.5],
    [-0.5, -0.82],
    [0.5, -0.82],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.38, 0.07), darkMat);
    post.position.set(px, 1.65, pz);
    group.add(post);
  });
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.07, 1.46), darkMat);
  roof.position.set(0, 2.34, -0.16);
  roof.castShadow = true;
  group.add(roof);

  // Amber safety dome strobe
  const strobeMat = new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    emissive: '#f59e0b',
    emissiveIntensity: 0.65,
  });
  const strobe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.16, 8), strobeMat);
  strobe.position.set(0, 2.46, -0.6);
  group.add(strobe);

  // Vertical twin steel mast rails
  [-0.36, 0.36].forEach((mx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.45, 0.12), darkMat);
    rail.position.set(mx, 1.32, 0.88);
    rail.castShadow = true;
    group.add(rail);
  });

  // Animated lifting carriage + forks + optional pallet load
  const carriageGroup = new THREE.Group();
  carriageGroup.position.set(0, 0.15, 0.96);

  const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.68, 0.08), darkMat);
  backrest.position.set(0, 0.36, 0);
  carriageGroup.add(backrest);

  [-0.28, 0.28].forEach((fx) => {
    const fork = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 1.15), steelMat);
    fork.position.set(fx, 0.03, 0.58);
    fork.castShadow = true;
    carriageGroup.add(fork);
  });

  const palletLoad = createPalletCargo(woodMap, 2);
  palletLoad.position.set(0, 0.06, 0.65);
  palletLoad.visible = false;
  carriageGroup.add(palletLoad);
  group.add(carriageGroup);

  // Wheels (larger front drive tires, smaller rear steer tires)
  const frontGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12);
  frontGeo.rotateZ(Math.PI / 2);
  const rearGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.2, 12);
  rearGeo.rotateZ(Math.PI / 2);

  [-0.62, 0.62].forEach((wx) => {
    const fw = new THREE.Mesh(frontGeo, tireMat);
    fw.position.set(wx, 0.32, 0.52);
    const rw = new THREE.Mesh(rearGeo, tireMat);
    rw.position.set(wx, 0.24, -0.82);
    group.add(fw, rw);
  });

  // Invisible click hitbox
  const hitBox = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 2.7, 3.0),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitBox.position.set(0, 1.35, 0.1);
  hitBox.userData = { entityType: 'forklift', entityId: forkliftId };
  group.add(hitBox);

  return { group, carriageGroup, palletLoad, strobeMat, hitBox };
}
