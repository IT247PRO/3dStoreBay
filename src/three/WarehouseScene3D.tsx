import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Box, Truck as TruckIcon } from 'lucide-react';
import { CameraPreset, DockStatus, SelectedEntity, SimulationState } from '../simulation/types';
import { createForkliftRig, createTruckRig, createWarehouseBuilding, ForkliftVisual, TruckVisual } from './models';
import { createYardTextures } from './textures';

/**
 * Interactive 3D Warehouse Operations Yard Viewport.
 * Visual & UX reference: https://codexrui.com/components/advanced-dashboard-v2
 *
 * Uses vanilla Three.js inside a stable React ref container with:
 * - Software WebGL detection + GPU-friendly `afterDraw` pacing
 * - Studio PMREM `RoomEnvironment` reflections
 * - Smooth Light/Dark sky, fog, and floodlight transitions
 * - Composite multi-part trucks, forklifts, pallets, and 8 loading docks
 * - Raycast selection with animated ground highlight ring
 */

const CAMERA_PRESETS: Record<CameraPreset, { pos: THREE.Vector3; target: THREE.Vector3 }> = {
  overview: { pos: new THREE.Vector3(38, 28, 42), target: new THREE.Vector3(-1, 2.5, 4) },
  docks: { pos: new THREE.Vector3(-24, 11, 21), target: new THREE.Vector3(4, 2.8, 0) },
  gate: { pos: new THREE.Vector3(49, 14, 34), target: new THREE.Vector3(24, 2.0, 17) },
  top: { pos: new THREE.Vector3(0, 62, 22), target: new THREE.Vector3(0, 0, 5) },
  isometric: { pos: new THREE.Vector3(-42, 30, 38), target: new THREE.Vector3(2, 2, 4) },
};

const DOCK_STATUS_COLORS: Record<DockStatus, string> = {
  available: '#16a34a',
  assigned: '#0284c7',
  loading: '#f59e0b',
  unloading: '#f59e0b',
  delayed: '#dc2626',
  maintenance: '#64748b',
};

interface WarehouseScene3DProps {
  simRef: React.MutableRefObject<SimulationState>;
  darkMode: boolean;
  cameraPreset: CameraPreset;
  cameraTrigger: number;
  selected: SelectedEntity;
  focusRequest: { entity: SelectedEntity; nonce: number } | null;
  onSelect: (entity: SelectedEntity) => void;
}

export const WarehouseScene3D: React.FC<WarehouseScene3DProps> = ({
  simRef,
  darkMode,
  cameraPreset,
  cameraTrigger,
  selected,
  focusRequest,
  onSelect,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const darkModeRef = useRef(darkMode);
  const selectedRef = useRef<SelectedEntity>(selected);
  const onSelectRef = useRef(onSelect);
  const cameraGoalRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3; active: boolean }>({
    pos: CAMERA_PRESETS.overview.pos.clone(),
    target: CAMERA_PRESETS.overview.target.clone(),
    active: false,
  });

  useEffect(() => {
    darkModeRef.current = darkMode;
  }, [darkMode]);

  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // Trigger smooth preset camera glide
  useEffect(() => {
    const preset = CAMERA_PRESETS[cameraPreset];
    if (!preset) return;
    cameraGoalRef.current.pos.copy(preset.pos);
    cameraGoalRef.current.target.copy(preset.target);
    cameraGoalRef.current.active = true;
  }, [cameraPreset, cameraTrigger]);

  // Trigger smooth focus glide onto a selected entity
  useEffect(() => {
    if (!focusRequest || !focusRequest.entity) return;
    const ent = focusRequest.entity;
    const s = simRef.current;
    if (ent.type === 'truck') {
      const t = s.trucks.find((item) => item.id === ent.id);
      if (t) {
        cameraGoalRef.current.target.set(t.x, 2.0, t.z);
        cameraGoalRef.current.pos.set(t.x + 12, 9.5, t.z + 15);
        cameraGoalRef.current.active = true;
      }
    } else if (ent.type === 'forklift') {
      const f = s.forklifts.find((item) => item.id === ent.id);
      if (f) {
        cameraGoalRef.current.target.set(f.x, 1.4, f.z);
        cameraGoalRef.current.pos.set(f.x + 8, 6.2, f.z + 9.5);
        cameraGoalRef.current.active = true;
      }
    } else if (ent.type === 'dock') {
      const d = s.docks.find((item) => item.id === ent.id);
      if (d) {
        cameraGoalRef.current.target.set(d.x, 2.6, d.z + 4.5);
        cameraGoalRef.current.pos.set(d.x + 8.5, 10.5, d.z + 21);
        cameraGoalRef.current.active = true;
      }
    }
  }, [focusRequest, simRef]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL strictly for rendering cost tuning (same scene content)
    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL is unavailable in this browser context.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('3D viewport context was suspended.');
    };
    const handleContextRestored = () => {
      setWebglError(null);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    const initialBg = darkModeRef.current ? '#0d1522' : '#d6e3ee';
    scene.background = new THREE.Color(initialBg);
    scene.fog = new THREE.Fog(initialBg, 68, 175);

    // Mandatory Studio PMREM Environment Reflection
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // Camera & Controls
    const camera = new THREE.PerspectiveCamera(
      40,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.5,
      280,
    );
    camera.position.copy(CAMERA_PRESETS.overview.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(CAMERA_PRESETS.overview.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.08;
    controls.minPolarAngle = 0.22;
    controls.minDistance = 12;
    controls.maxDistance = 110;
    controls.update();

    // Never fight manual user camera drag
    const cancelCameraGlide = () => {
      cameraGoalRef.current.active = false;
    };
    controls.addEventListener('start', cancelCameraGlide);

    // Balanced 3-point warm/cool lighting rig
    const hemiLight = new THREE.HemisphereLight('#dceeff', '#64748b', darkModeRef.current ? 0.55 : 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff5e4', darkModeRef.current ? 0.85 : 2.1);
    keyLight.position.set(36, 52, 34);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 10;
    keyLight.shadow.camera.far = 140;
    const d = 52;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.04;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#93c5fd', darkModeRef.current ? 0.6 : 0.55);
    rimLight.position.set(-40, 28, -32);
    scene.add(rimLight);

    // Procedural Textures
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures = createYardTextures(maxAniso);

    // Expansive outer terrain extending smoothly into horizon fog
    const terrainMat = new THREE.MeshStandardMaterial({
      color: darkModeRef.current ? '#16202e' : '#b7c7ba',
      roughness: 0.98,
      metalness: 0.0,
    });
    const terrain = new THREE.Mesh(new THREE.PlaneGeometry(340, 340), terrainMat);
    terrain.rotation.x = -Math.PI / 2;
    terrain.position.y = -0.08;
    terrain.receiveShadow = true;
    scene.add(terrain);

    // Main asphalt yard pad with crisp painted markings (x: [-40, +44], z: [-6, +34])
    const yardMat = new THREE.MeshStandardMaterial({
      map: darkModeRef.current ? textures.asphaltDarkMap : textures.asphaltMap,
      roughness: 0.92,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const yardPad = new THREE.Mesh(new THREE.PlaneGeometry(84, 40), yardMat);
    yardPad.rotation.x = -Math.PI / 2;
    yardPad.position.set(2, 0.0, 14);
    yardPad.receiveShadow = true;
    scene.add(yardPad);

    // East entrance highway approach strip extending beyond gatehouse
    const roadMat = new THREE.MeshStandardMaterial({
      color: darkModeRef.current ? '#1e2634' : '#4a5565',
      roughness: 0.92,
    });
    const extRoad = new THREE.Mesh(new THREE.PlaneGeometry(46, 8.2), roadMat);
    extRoad.rotation.x = -Math.PI / 2;
    extRoad.position.set(66, -0.01, 18.15);
    extRoad.receiveShadow = true;
    scene.add(extRoad);

    // Build warehouse, 8 docks, gatehouse, light poles, trees
    const warehouse = createWarehouseBuilding(textures);
    scene.add(warehouse.group);

    // Selection halo ring for trucks/forklifts
    const selectRingMat = new THREE.MeshBasicMaterial({
      color: '#0ea5e9',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    const selectRing = new THREE.Mesh(new THREE.RingGeometry(2.0, 2.35, 36), selectRingMat);
    selectRing.rotation.x = -Math.PI / 2;
    selectRing.position.y = 0.09;
    selectRing.visible = false;
    scene.add(selectRing);

    // Dynamic mesh pools keyed by simulation entity id
    const truckVisuals = new Map<string, TruckVisual>();
    const forkliftVisuals = new Map<string, ForkliftVisual>();
    const trucksRoot = new THREE.Group();
    const forkliftsRoot = new THREE.Group();
    scene.add(trucksRoot, forkliftsRoot);

    // Raycasting helpers (zero GC allocations in loop)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };
    let lastHoverTime = 0;

    const getHitBoxes = () => {
      const boxes: THREE.Object3D[] = [];
      warehouse.docks.forEach((d) => boxes.push(d.hitBox));
      truckVisuals.forEach((t) => boxes.push(t.hitBox));
      forkliftVisuals.forEach((f) => boxes.push(f.hitBox));
      return boxes;
    };

    const setPointerFromEvent = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dragDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dragDist > 6) return; // user was orbiting, not clicking
      setPointerFromEvent(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(getHitBoxes(), false);
      if (hits.length > 0) {
        // Prefer truck or forklift over dock floor hitbox when overlapping
        const truckOrFl = hits.find(
          (h) => h.object.userData.entityType === 'truck' || h.object.userData.entityType === 'forklift',
        );
        const pick = truckOrFl || hits[0];
        const { entityType, entityId } = pick.object.userData;
        if (entityType && entityId) {
          onSelectRef.current({ type: entityType, id: entityId });
          return;
        }
      }
      onSelectRef.current(null);
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverTime < 65) return;
      lastHoverTime = now;
      setPointerFromEvent(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(getHitBoxes(), false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    // Pre-allocate reusable math objects for render loop
    const _dayBg = new THREE.Color('#d6e3ee');
    const _nightBg = new THREE.Color('#0d1522');
    const _dayTerrain = new THREE.Color('#b7c7ba');
    const _nightTerrain = new THREE.Color('#16202e');
    const _dayRoad = new THREE.Color('#4a5565');
    const _nightRoad = new THREE.Color('#1e2634');
    const _tmpColor = new THREE.Color();

    let nightMix = darkModeRef.current ? 1 : 0;
    let lastTime = performance.now();
    let frameId = 0;
    let disposed = false;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const syncEntities = (dt: number, elapsed: number) => {
      const state = simRef.current;

      // Sync docks
      for (let i = 0; i < state.docks.length; i++) {
        const d = state.docks[i];
        const vis = warehouse.docks[i];
        if (!vis) continue;

        // Rolling steel shutter raises smoothly into doorway header
        const targetDoorY = 2.35 + d.doorOpen * 3.1;
        vis.doorMesh.position.y = THREE.MathUtils.damp(vis.doorMesh.position.y, targetDoorY, 6, dt);
        vis.doorMesh.scale.y = Math.max(0.14, 1 - d.doorOpen * 0.85);

        const hex = DOCK_STATUS_COLORS[d.status];
        _tmpColor.set(hex);
        vis.statusLightMat.color.copy(_tmpColor);
        vis.statusLightMat.emissive.copy(_tmpColor);
        vis.statusLightMat.emissiveIntensity = nightMix > 0.5 ? 1.45 : 0.9;
        vis.statusStripMat.color.copy(_tmpColor);

        for (let p = 0; p < vis.pallets.length; p++) {
          vis.pallets[p].visible = p < d.stagedPallets;
        }

        vis.highlightMesh.visible =
          selectedRef.current?.type === 'dock' && selectedRef.current.id === d.id;
      }

      // Animate gatehouse barrier arm
      const targetArmAngle = -state.gateBarrierOpen * (Math.PI / 2.2);
      warehouse.gateBarrierPivot.rotation.x = THREE.MathUtils.damp(
        warehouse.gateBarrierPivot.rotation.x,
        targetArmAngle,
        5,
        dt,
      );

      // Sync trucks (add/update/remove)
      const activeTruckIds = new Set<string>();
      for (let i = 0; i < state.trucks.length; i++) {
        const t = state.trucks[i];
        activeTruckIds.add(t.id);
        let vis = truckVisuals.get(t.id);
        if (!vis) {
          vis = createTruckRig(t.id, t.liveryColor, t.cabColor, textures.contactShadowMap);
          vis.group.position.set(t.x, 0, t.z);
          vis.group.rotation.y = t.heading;
          trucksRoot.add(vis.group);
          truckVisuals.set(t.id, vis);
        }

        // Smooth visual damping to keep 60fps silky between state ticks
        vis.group.position.x = THREE.MathUtils.damp(vis.group.position.x, t.x, 8, dt);
        vis.group.position.z = THREE.MathUtils.damp(vis.group.position.z, t.z, 8, dt);
        let hDiff = t.heading - vis.group.rotation.y;
        while (hDiff > Math.PI) hDiff -= Math.PI * 2;
        while (hDiff < -Math.PI) hDiff += Math.PI * 2;
        vis.group.rotation.y += hDiff * (1 - Math.exp(-8 * dt));

        // Rear double doors swing open when docked
        const doorAngle = t.rearDoorOpen * 1.95;
        vis.leftDoorPivot.rotation.y = THREE.MathUtils.damp(vis.leftDoorPivot.rotation.y, -doorAngle, 6, dt);
        vis.rightDoorPivot.rotation.y = THREE.MathUtils.damp(vis.rightDoorPivot.rotation.y, doorAngle, 6, dt);

        // Rotate wheels proportionally to velocity
        if (Math.abs(t.speed) > 0.05) {
          for (let w = 0; w < vis.wheels.length; w++) {
            vis.wheels[w].rotation.x += t.speed * dt * 1.8;
          }
        }

        // Backup amber beacon & headlights glow
        vis.beaconMat.emissiveIntensity = t.backupBeacon ? 1.4 + Math.sin(elapsed * 8) * 0.5 : 0.08;
        vis.headlightMat.emissiveIntensity = nightMix > 0.4 ? 1.8 : 0.25;
      }
      truckVisuals.forEach((vis, id) => {
        if (!activeTruckIds.has(id)) {
          trucksRoot.remove(vis.group);
          truckVisuals.delete(id);
        }
      });

      // Sync forklifts
      const activeFlIds = new Set<string>();
      for (let i = 0; i < state.forklifts.length; i++) {
        const f = state.forklifts[i];
        activeFlIds.add(f.id);
        let vis = forkliftVisuals.get(f.id);
        if (!vis) {
          vis = createForkliftRig(f.id, f.color, textures.woodMap, textures.contactShadowMap);
          vis.group.position.set(f.x, 0, f.z);
          vis.group.rotation.y = f.heading;
          forkliftsRoot.add(vis.group);
          forkliftVisuals.set(f.id, vis);
        }

        vis.group.position.x = THREE.MathUtils.damp(vis.group.position.x, f.x, 8.5, dt);
        vis.group.position.z = THREE.MathUtils.damp(vis.group.position.z, f.z, 8.5, dt);
        let hDiff = f.heading - vis.group.rotation.y;
        while (hDiff > Math.PI) hDiff -= Math.PI * 2;
        while (hDiff < -Math.PI) hDiff += Math.PI * 2;
        vis.group.rotation.y += hDiff * (1 - Math.exp(-9 * dt));

        vis.carriageGroup.position.y = THREE.MathUtils.damp(
          vis.carriageGroup.position.y,
          f.forkHeight,
          8,
          dt,
        );
        vis.palletLoad.visible = f.carryingPallet;
        vis.strobeMat.emissiveIntensity = f.status === 'idle' || f.status === 'charging' ? 0.15 : 1.0;
      }
      forkliftVisuals.forEach((vis, id) => {
        if (!activeFlIds.has(id)) {
          forkliftsRoot.remove(vis.group);
          forkliftVisuals.delete(id);
        }
      });

      // Position selection highlight halo
      const sel = selectedRef.current;
      if (sel && sel.type === 'truck') {
        const vis = truckVisuals.get(sel.id);
        if (vis) {
          selectRing.visible = true;
          selectRing.position.set(vis.group.position.x, 0.1, vis.group.position.z);
          selectRing.scale.set(1.65, 3.35, 1);
          selectRing.rotation.z = vis.group.rotation.y;
        } else {
          selectRing.visible = false;
        }
      } else if (sel && sel.type === 'forklift') {
        const vis = forkliftVisuals.get(sel.id);
        if (vis) {
          selectRing.visible = true;
          selectRing.position.set(vis.group.position.x, 0.1, vis.group.position.z);
          selectRing.scale.set(0.95, 1.05, 1);
          selectRing.rotation.z = 0;
        } else {
          selectRing.visible = false;
        }
      } else {
        selectRing.visible = false;
      }
    };

    const updateLightingTheme = (dt: number) => {
      const targetNight = darkModeRef.current ? 1 : 0;
      const prevMap = nightMix > 0.5 ? textures.asphaltDarkMap : textures.asphaltMap;
      nightMix = THREE.MathUtils.damp(nightMix, targetNight, 4.5, dt);
      const nextMap = nightMix > 0.5 ? textures.asphaltDarkMap : textures.asphaltMap;
      if (prevMap !== nextMap) {
        yardMat.map = nextMap;
        yardMat.needsUpdate = true;
      }

      if (scene.background instanceof THREE.Color) {
        scene.background.copy(_dayBg).lerp(_nightBg, nightMix);
        if (scene.fog instanceof THREE.Fog) {
          scene.fog.color.copy(scene.background);
        }
      }
      terrainMat.color.copy(_dayTerrain).lerp(_nightTerrain, nightMix);
      roadMat.color.copy(_dayRoad).lerp(_nightRoad, nightMix);

      hemiLight.intensity = THREE.MathUtils.lerp(0.95, 0.52, nightMix);
      keyLight.intensity = THREE.MathUtils.lerp(2.1, 0.88, nightMix);
      keyLight.color.set(nightMix > 0.5 ? '#c7d9f8' : '#fff5e4');
      renderer.toneMappingExposure = THREE.MathUtils.lerp(1.08, 0.96, nightMix);

      warehouse.windowMat.emissiveIntensity = THREE.MathUtils.lerp(0.06, 0.95, nightMix);
      warehouse.poleBulbMats.forEach((m) => {
        m.emissiveIntensity = THREE.MathUtils.lerp(0.05, 1.85, nightMix);
      });
      warehouse.poleLights.forEach((pl) => {
        pl.intensity = THREE.MathUtils.lerp(0, 14, nightMix);
      });
    };

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync && gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.08, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const elapsed = now / 1000;

      // Smooth scripted camera glide
      if (cameraGoalRef.current.active) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, cameraGoalRef.current.pos.x, 4.2, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, cameraGoalRef.current.pos.y, 4.2, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, cameraGoalRef.current.pos.z, 4.2, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, cameraGoalRef.current.target.x, 4.8, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, cameraGoalRef.current.target.y, 4.8, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, cameraGoalRef.current.target.z, 4.8, dt);
        if (camera.position.distanceTo(cameraGoalRef.current.pos) < 0.25) {
          cameraGoalRef.current.active = false;
        }
      }

      controls.update();
      updateLightingTheme(dt);
      syncEntities(dt, elapsed);
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    const onResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', cancelCameraGlide);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      textures.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [simRef]);

  if (webglError) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-slate-100 p-8 text-center dark:bg-slate-950">
        <div className="glass-surface max-w-md rounded-2xl p-8">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-sky-600/10 text-sky-600 dark:bg-sky-400/15 dark:text-sky-400">
            <TruckIcon className="h-6 w-6" />
          </div>
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            3D Viewport Unavailable
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            {webglError} Live yard telemetry, dock controls, fleet tracking, and queue dispatch remain active across all dashboard tabs.
          </p>
          <div className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Box className="h-3.5 w-3.5" />
            <span>Simulation continues running in real time</span>
          </div>
        </div>
      </div>
    );
  }

  return <div ref={mountRef} className="h-full w-full select-none" aria-label="Interactive 3D warehouse yard" />;
};
