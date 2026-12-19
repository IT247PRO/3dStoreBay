import {
  CARGO_TYPES,
  CARRIER_CATALOG,
  DRIVER_NAMES,
  STAGING_STALLS,
  YARD_CONSTANTS,
  formatSimClock,
} from './initialData';
import {
  Dock,
  Forklift,
  NewTruckPayload,
  SimulationState,
  Truck,
  YardEvent,
} from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function normalizeAngle(a: number): number {
  let out = a;
  while (out > Math.PI) out -= Math.PI * 2;
  while (out < -Math.PI) out += Math.PI * 2;
  return out;
}

function dampAngle(current: number, target: number, rate: number, dt: number): number {
  const diff = normalizeAngle(target - current);
  return current + diff * (1 - Math.exp(-rate * dt));
}

function damp(current: number, target: number, rate: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

function pushEvent(
  state: SimulationState,
  kind: YardEvent['kind'],
  title: string,
  detail: string,
  entityType?: YardEvent['entityType'],
  entityId?: string,
) {
  const evt: YardEvent = {
    id: `evt-${state.nextEventSeq++}`,
    timestamp: formatSimClock(state.clockMinutes),
    kind,
    title,
    detail,
    entityType,
    entityId,
  };
  state.events = [evt, ...state.events].slice(0, 28);
}

function findFreeStagingStall(state: SimulationState): number {
  const used = new Set(
    state.trucks.filter((t) => t.phase === 'queued' && t.stagingStallIndex !== null).map((t) => t.stagingStallIndex!),
  );
  for (let i = 0; i < STAGING_STALLS.length; i++) {
    if (!used.has(i)) return i;
  }
  return 0;
}

function findAvailableDock(state: SimulationState): Dock | undefined {
  return state.docks.find((d) => d.status === 'available' && !d.assignedTruckId);
}

/**
 * Pure simulation step mutating `state` in place for zero-GC 60fps updates.
 */
export function stepYardSimulation(state: SimulationState, rawDt: number): void {
  if (state.paused) return;
  const dt = Math.min(rawDt, 0.08) * state.speed;
  if (dt <= 0) return;

  state.simTimeSeconds += dt;
  // 1 real second at 1x ~= 0.12 simulated clock minutes (brisk readable operations)
  state.clockMinutes += dt * 0.12;
  state.throughputBucketTimer += dt;

  // Update gatehouse barrier based on trucks near x = GATE_X
  const truckNearGate = state.trucks.some(
    (t) =>
      (t.phase === 'approaching' || t.phase === 'departing') &&
      Math.abs(t.x - YARD_CONSTANTS.GATE_X) < 12,
  );
  state.gateBarrierOpen = damp(state.gateBarrierOpen, truckNearGate ? 1 : 0, 3.2, dt);

  // Step all trucks
  let activeDockOps = 0;
  for (let i = 0; i < state.trucks.length; i++) {
    const truck = state.trucks[i];
    const dock = truck.assignedDockId ? state.docks.find((d) => d.id === truck.assignedDockId) : undefined;

    if (truck.phase === 'queued') {
      truck.queueWaitSeconds += dt * 6;
      truck.backupBeacon = false;
      truck.speed = 0;
      truck.rearDoorOpen = damp(truck.rearDoorOpen, 0, 4, dt);
      if (truck.queueWaitSeconds > 600 && !truck.delayed) {
        truck.delayed = true;
        truck.delayReason = 'Exceeded 10 min yard queue threshold';
        pushEvent(
          state,
          'alert',
          `${truck.code} queue delay`,
          `${truck.carrier} waiting in staging stall for dock assignment.`,
          'truck',
          truck.id,
        );
      }
      continue;
    }

    if (truck.phase === 'approaching') {
      truck.backupBeacon = false;
      truck.rearDoorOpen = damp(truck.rearDoorOpen, 0, 4, dt);
      const wp = truck.waypoints[truck.waypointIndex];
      if (!wp) {
        if (dock) {
          truck.phase = 'backing';
          truck.waypoints = [{ x: dock.x, z: YARD_CONSTANTS.DOCK_STOP_Z }];
          truck.waypointIndex = 0;
        }
        continue;
      }

      const dx = wp.x - truck.x;
      const dz = wp.z - truck.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.8) {
        truck.waypointIndex += 1;
        if (truck.waypointIndex >= truck.waypoints.length) {
          if (dock) {
            truck.phase = 'backing';
            truck.waypoints = [{ x: dock.x, z: YARD_CONSTANTS.DOCK_STOP_Z }];
            truck.waypointIndex = 0;
            truck.etaMinutes = Math.max(1, Math.round(truck.totalPallets * 0.45));
          }
        }
      } else {
        const moveSpeed = clamp(dist * 1.1, 2.2, 6.2);
        truck.speed = damp(truck.speed, moveSpeed, 4, dt);
        const targetHeading = Math.atan2(dx, dz);
        truck.heading = dampAngle(truck.heading, targetHeading, 3.8, dt);
        truck.x += Math.sin(truck.heading) * truck.speed * dt;
        truck.z += Math.cos(truck.heading) * truck.speed * dt;
      }
      continue;
    }

    if (truck.phase === 'backing') {
      truck.backupBeacon = true;
      truck.rearDoorOpen = damp(truck.rearDoorOpen, 0, 4, dt);
      const wp = truck.waypoints[0] || (dock ? { x: dock.x, z: YARD_CONSTANTS.DOCK_STOP_Z } : null);
      if (!wp || !dock) {
        truck.phase = 'queued';
        continue;
      }

      const dx = wp.x - truck.x;
      const dz = wp.z - truck.z;
      const dist = Math.hypot(dx, dz);

      // Smoothly slide X into lane alignment while reversing toward Z = DOCK_STOP_Z
      const alignRate = dist < 3.5 ? 5.5 : 2.6;
      truck.x = damp(truck.x, wp.x, alignRate, dt);
      const backSpeed = clamp(dist * 0.75, 0.8, 2.6);
      truck.speed = -backSpeed;
      truck.z = Math.max(wp.z, truck.z - backSpeed * dt);
      // Orient cab facing +Z (heading = 0) so trailer rear faces the dock (-Z)
      const desiredTilt = clamp((wp.x - truck.x) * 0.14, -0.35, 0.35);
      truck.heading = dampAngle(truck.heading, desiredTilt, 3.5, dt);

      if (Math.abs(truck.z - wp.z) < 0.18 && Math.abs(truck.x - wp.x) < 0.25) {
        truck.x = wp.x;
        truck.z = wp.z;
        truck.heading = 0;
        truck.speed = 0;
        truck.backupBeacon = false;
        truck.phase = 'docked';
        dock.status = truck.delayed
          ? 'delayed'
          : truck.direction === 'inbound'
            ? 'unloading'
            : 'loading';
        pushEvent(
          state,
          'dock',
          `${truck.code} docked at ${dock.label}`,
          `${truck.carrier} ${truck.direction} — ${truck.totalPallets} pallets.`,
          'dock',
          dock.id,
        );
        // Auto-assign idle forklift if available
        const idleFl = state.forklifts.find((f) => f.status === 'idle' && !f.assignedDockId && f.batteryPct > 22);
        if (idleFl) {
          idleFl.assignedDockId = dock.id;
          idleFl.status = 'transit_to_dock';
          idleFl.carryingPallet = false;
          idleFl.targetX = dock.x + (idleFl.id === 'fl-2' ? 2.1 : -2.1);
          idleFl.targetZ = -1.6;
        }
      }
      continue;
    }

    if (truck.phase === 'docked') {
      activeDockOps += 1;
      truck.speed = 0;
      truck.backupBeacon = false;
      truck.dwellSeconds += dt * 4;
      truck.rearDoorOpen = damp(truck.rearDoorOpen, 1, 3.2, dt);

      if (dock) {
        dock.doorOpen = damp(dock.doorOpen, 0.96, 2.8, dt);
        // Rate influenced by assigned active forklifts & priority & delay hold
        const activeForkliftsHere = state.forklifts.filter(
          (f) => f.assignedDockId === dock.id && f.status !== 'charging' && f.status !== 'idle',
        ).length;
        const baseRate = truck.delayed ? 0.55 : truck.priority === 'urgent' ? 2.15 : truck.priority === 'priority' ? 1.65 : 1.25;
        const forkliftBoost = 0.75 + activeForkliftsHere * 0.55;
        const deltaPct = baseRate * forkliftBoost * dt;

        const prevPallets = truck.processedPallets;
        truck.progress = clamp(truck.progress + deltaPct, 0, 100);
        truck.processedPallets = Math.min(
          truck.totalPallets,
          Math.floor((truck.progress / 100) * truck.totalPallets),
        );
        if (truck.processedPallets > prevPallets) {
          const gained = truck.processedPallets - prevPallets;
          state.totalPalletsToday += gained;
          state.palletsInCurrentBucket += gained;
          if (truck.direction === 'inbound') {
            dock.stagedPallets = Math.min(6, dock.stagedPallets + 1);
          } else {
            dock.stagedPallets = Math.max(0, dock.stagedPallets - 1);
          }
        }
        truck.etaMinutes = Math.max(0, Math.ceil(((100 - truck.progress) / 100) * truck.totalPallets * 0.65));

        if (truck.progress >= 100) {
          // Complete dock turn and depart
          truck.progress = 100;
          truck.processedPallets = truck.totalPallets;
          truck.delayed = false;
          truck.delayReason = undefined;
          releaseTruckFromDockInternal(state, truck, dock);
        }
      }
      continue;
    }

    if (truck.phase === 'departing') {
      truck.backupBeacon = false;
      truck.rearDoorOpen = damp(truck.rearDoorOpen, 0, 4, dt);
      const wp = truck.waypoints[truck.waypointIndex];
      if (!wp) {
        truck.phase = 'completed';
        continue;
      }
      const dx = wp.x - truck.x;
      const dz = wp.z - truck.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 1.1) {
        truck.waypointIndex += 1;
        if (truck.waypointIndex >= truck.waypoints.length) {
          truck.phase = 'completed';
        }
      } else {
        const moveSpeed = clamp(dist * 1.1, 3.0, 7.2);
        truck.speed = damp(truck.speed, moveSpeed, 3.8, dt);
        const targetHeading = Math.atan2(dx, dz);
        truck.heading = dampAngle(truck.heading, targetHeading, 3.6, dt);
        truck.x += Math.sin(truck.heading) * truck.speed * dt;
        truck.z += Math.cos(truck.heading) * truck.speed * dt;
      }
      continue;
    }
  }

  // Clean up completed trucks & auto-cycle a fresh inbound truck so yard stays alive
  const completedCount = state.trucks.filter((t) => t.phase === 'completed').length;
  if (completedCount > 0) {
    state.trucks = state.trucks.filter((t) => t.phase !== 'completed');
  }

  // Ensure yard has steady incoming traffic (6 to 9 active/queued trucks)
  if (state.trucks.length < 7) {
    const carrier = CARRIER_CATALOG[state.nextTruckSeq % CARRIER_CATALOG.length];
    const dir = state.nextTruckSeq % 2 === 0 ? 'inbound' : 'outbound';
    const freeDock = findAvailableDock(state);
    spawnTruckInternal(state, {
      carrier: carrier.name,
      direction: dir,
      cargoType: CARGO_TYPES[state.nextTruckSeq % CARGO_TYPES.length],
      totalPallets: 18 + (state.nextTruckSeq % 5) * 3,
      priority: state.nextTruckSeq % 4 === 0 ? 'priority' : 'standard',
      assignDockId: freeDock ? freeDock.id : null,
    });
  }

  // Close dock doors on unoccupied docks
  for (let i = 0; i < state.docks.length; i++) {
    const dock = state.docks[i];
    if (!dock.assignedTruckId) {
      dock.doorOpen = damp(dock.doorOpen, 0.02, 2.5, dt);
      if (dock.status !== 'maintenance') {
        dock.status = 'available';
      }
    }
    const targetUtil = dock.status === 'maintenance' ? 24 : dock.assignedTruckId ? 88 : 62;
    dock.utilizationPct = Math.round(damp(dock.utilizationPct, targetUtil, 0.1, dt));
  }

  // Step forklifts
  for (let i = 0; i < state.forklifts.length; i++) {
    stepForklift(state, state.forklifts[i], dt);
  }

  // Push periodic live chart bucket (~10 sim seconds)
  if (state.throughputBucketTimer >= 10) {
    state.throughputBucketTimer = 0;
    const activeDocks = state.docks.filter((d) => d.status !== 'maintenance').length;
    const occupiedDocks = state.docks.filter((d) => Boolean(d.assignedTruckId)).length;
    const utilPct = activeDocks > 0 ? Math.round((occupiedDocks / activeDocks) * 100) : 0;

    state.throughputHistory = [
      ...state.throughputHistory.slice(-7),
      {
        timeLabel: formatSimClock(state.clockMinutes),
        inbound: Math.max(1, state.inboundInCurrentBucket),
        outbound: Math.max(1, state.outboundInCurrentBucket),
        utilization: utilPct,
        pallets: Math.max(120, state.palletsInCurrentBucket),
      },
    ];
    state.palletsInCurrentBucket = Math.round(state.palletsInCurrentBucket * 0.65);
    state.inboundInCurrentBucket = Math.max(2, activeDockOps);
    state.outboundInCurrentBucket = Math.max(2, Math.round(activeDockOps * 0.9));
  }
}

function stepForklift(state: SimulationState, fl: Forklift, dt: number): void {
  if (fl.status === 'charging') {
    fl.carryingPallet = false;
    fl.forkHeight = damp(fl.forkHeight, 0.12, 4, dt);
    const dx = fl.chargerX - fl.x;
    const dz = fl.chargerZ - fl.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.35) {
      const targetHeading = Math.atan2(dx, dz);
      fl.heading = dampAngle(fl.heading, targetHeading, 4, dt);
      fl.x += Math.sin(fl.heading) * fl.speedMps * dt;
      fl.z += Math.cos(fl.heading) * fl.speedMps * dt;
    } else {
      fl.heading = dampAngle(fl.heading, Math.PI / 2, 3, dt);
      fl.batteryPct = clamp(fl.batteryPct + dt * 2.1, 0, 100);
      if (fl.batteryPct >= 96) {
        fl.status = 'idle';
        fl.assignedDockId = null;
        // Reassign immediately if an active dock has no forklift
        const busyDock = state.docks.find(
          (d) =>
            (d.status === 'loading' || d.status === 'unloading') &&
            !state.forklifts.some((other) => other.assignedDockId === d.id),
        );
        if (busyDock) {
          fl.assignedDockId = busyDock.id;
          fl.status = 'transit_to_dock';
          fl.targetX = busyDock.x - 2.1;
          fl.targetZ = 1.6;
        }
      }
    }
    return;
  }

  // Gentle battery drain while working
  if (fl.status !== 'idle') {
    fl.batteryPct = clamp(fl.batteryPct - dt * 0.12, 8, 100);
    if (fl.batteryPct <= 16) {
      fl.status = 'charging';
      fl.assignedDockId = null;
      fl.carryingPallet = false;
      pushEvent(state, 'forklift', `${fl.code} sent to charge`, `Battery reached ${Math.round(fl.batteryPct)}%.`, 'forklift', fl.id);
      return;
    }
  }

  const assignedDock = fl.assignedDockId ? state.docks.find((d) => d.id === fl.assignedDockId) : undefined;
  if (!assignedDock || (assignedDock.status !== 'loading' && assignedDock.status !== 'unloading' && assignedDock.status !== 'delayed')) {
    // Look for a busy dock needing assistance
    const nextBusy = state.docks.find(
      (d) =>
        (d.status === 'loading' || d.status === 'unloading' || d.status === 'delayed') &&
        !state.forklifts.some((other) => other.id !== fl.id && other.assignedDockId === d.id),
    );
    if (nextBusy && fl.batteryPct > 24) {
      fl.assignedDockId = nextBusy.id;
      fl.status = 'transit_to_dock';
      fl.targetX = nextBusy.x + 2.2;
      fl.targetZ = 2.6;
    } else {
      fl.assignedDockId = null;
      fl.status = 'idle';
      fl.carryingPallet = false;
      fl.forkHeight = damp(fl.forkHeight, 0.14, 4, dt);
      const dx = fl.homeX - fl.x;
      const dz = fl.homeZ - fl.z;
      if (Math.hypot(dx, dz) > 0.4) {
        fl.heading = dampAngle(fl.heading, Math.atan2(dx, dz), 3.6, dt);
        fl.x += Math.sin(fl.heading) * fl.speedMps * 0.65 * dt;
        fl.z += Math.cos(fl.heading) * fl.speedMps * 0.65 * dt;
      }
    }
    return;
  }

  // Active shuttle loop between dock side staging spot and rear apron
  const laneOffset = fl.id === 'fl-2' || fl.id === 'fl-4' ? 2.15 : -2.15;
  const dockWorkX = assignedDock.x + laneOffset;
  const dockWorkZ = -1.65;
  const stageX = assignedDock.x + laneOffset;
  const stageZ = 4.65;

  if (fl.waitTimer > 0) {
    fl.waitTimer -= dt;
    // Animate fork lift up/down during load/unload
    const liftTarget = fl.status === 'loading' ? 0.92 : 0.22;
    fl.forkHeight = damp(fl.forkHeight, liftTarget, 4.5, dt);
    if (fl.waitTimer <= 0) {
      if (fl.status === 'loading') {
        fl.carryingPallet = assignedDock.status === 'unloading';
        fl.status = 'transit_to_bay';
        fl.targetX = stageX;
        fl.targetZ = stageZ;
        fl.palletsMovedToday += 1;
      } else {
        fl.carryingPallet = assignedDock.status === 'loading';
        fl.status = 'transit_to_dock';
        fl.targetX = dockWorkX;
        fl.targetZ = dockWorkZ;
      }
    }
    return;
  }

  const dx = fl.targetX - fl.x;
  const dz = fl.targetZ - fl.z;
  const dist = Math.hypot(dx, dz);

  if (dist < 0.35) {
    fl.waitTimer = 1.3;
    fl.status = fl.status === 'transit_to_dock' ? 'loading' : 'transit_to_bay';
    if (fl.targetZ < 0) {
      fl.heading = dampAngle(fl.heading, Math.PI, 6, dt);
      fl.status = 'loading';
    } else {
      fl.heading = dampAngle(fl.heading, 0, 6, dt);
      fl.waitTimer = 1.1;
      fl.status = 'transit_to_dock';
      fl.carryingPallet = assignedDock.status === 'loading';
      fl.targetX = dockWorkX;
      fl.targetZ = dockWorkZ;
    }
  } else {
    fl.forkHeight = damp(fl.forkHeight, fl.carryingPallet ? 0.48 : 0.14, 4, dt);
    fl.heading = dampAngle(fl.heading, Math.atan2(dx, dz), 4.6, dt);
    fl.x += Math.sin(fl.heading) * fl.speedMps * dt;
    fl.z += Math.cos(fl.heading) * fl.speedMps * dt;
  }
}

function releaseTruckFromDockInternal(state: SimulationState, truck: Truck, dock: Dock): void {
  dock.assignedTruckId = null;
  dock.status = 'available';
  dock.completedToday += 1;
  state.trucksTurnedToday += 1;
  if (truck.direction === 'inbound') state.inboundInCurrentBucket += 1;
  else state.outboundInCurrentBucket += 1;

  truck.assignedDockId = null;
  truck.phase = 'departing';
  truck.etaMinutes = 0;
  truck.waypoints = [
    { x: dock.x + 2, z: YARD_CONSTANTS.ROAD_EXIT_Z },
    { x: YARD_CONSTANTS.GATE_X, z: YARD_CONSTANTS.ROAD_EXIT_Z },
    { x: YARD_CONSTANTS.EXIT_X, z: YARD_CONSTANTS.ROAD_EXIT_Z },
  ];
  truck.waypointIndex = 0;

  pushEvent(
    state,
    'truck',
    `${truck.code} departed ${dock.label}`,
    `${truck.carrier} completed ${truck.totalPallets} pallets.`,
    'truck',
    truck.id,
  );

  // Release any forklift linked to this dock
  state.forklifts.forEach((f) => {
    if (f.assignedDockId === dock.id) {
      f.assignedDockId = null;
      f.status = 'idle';
      f.carryingPallet = false;
    }
  });
}

function spawnTruckInternal(state: SimulationState, payload: NewTruckPayload): Truck {
  const carrierInfo =
    CARRIER_CATALOG.find((c) => c.name === payload.carrier) || CARRIER_CATALOG[0];
  const id = `trk-${state.nextTruckSeq}`;
  const code = `TRK-${400 + state.nextTruckSeq}`;
  const seq = state.nextTruckSeq++;
  const targetDock = payload.assignDockId
    ? state.docks.find((d) => d.id === payload.assignDockId && d.status === 'available' && !d.assignedTruckId)
    : undefined;

  const stallIndex = targetDock ? null : findFreeStagingStall(state);
  const startX = targetDock ? YARD_CONSTANTS.SPAWN_X : STAGING_STALLS[stallIndex!].x;
  const startZ = targetDock ? YARD_CONSTANTS.ROAD_LANE_Z : STAGING_STALLS[stallIndex!].z;

  const truck: Truck = {
    id,
    code,
    carrier: payload.carrier,
    trailerId: `${carrierInfo.name.slice(0, 2).toUpperCase()}-${1000 + (seq * 73) % 8999}`,
    driver: DRIVER_NAMES[seq % DRIVER_NAMES.length],
    liveryColor: carrierInfo.livery,
    cabColor: carrierInfo.cab,
    direction: payload.direction,
    phase: targetDock ? 'approaching' : 'queued',
    priority: payload.priority,
    assignedDockId: targetDock ? targetDock.id : null,
    stagingStallIndex: stallIndex,
    cargoType: payload.cargoType,
    totalPallets: payload.totalPallets,
    processedPallets: 0,
    progress: 0,
    weightTons: Number((payload.totalPallets * 0.62 + 3.2).toFixed(1)),
    etaMinutes: targetDock ? 6 : 16,
    dwellSeconds: 0,
    queueWaitSeconds: 0,
    delayed: false,
    x: startX,
    z: startZ,
    heading: targetDock ? -Math.PI / 2 : Math.PI,
    speed: 0,
    rearDoorOpen: 0,
    backupBeacon: false,
    waypointIndex: 0,
    waypoints: targetDock
      ? [
          { x: targetDock.x + 5, z: YARD_CONSTANTS.ROAD_LANE_Z },
          { x: targetDock.x, z: 12.2 },
        ]
      : [],
  };

  if (targetDock) {
    targetDock.assignedTruckId = truck.id;
    targetDock.status = 'assigned';
  }

  state.trucks.push(truck);
  pushEvent(
    state,
    'truck',
    `${truck.code} ${targetDock ? `routed to ${targetDock.label}` : 'entered yard queue'}`,
    `${truck.carrier} ${truck.direction} · ${truck.cargoType} (${truck.totalPallets} pallets).`,
    'truck',
    truck.id,
  );
  return truck;
}

/* ---- Public Interactive Dispatch Actions ---- */

export function reassignTruckToDock(state: SimulationState, truckId: string, dockId: string): boolean {
  const truck = state.trucks.find((t) => t.id === truckId);
  const dock = state.docks.find((d) => d.id === dockId);
  if (!truck || !dock) return false;
  if (dock.status === 'maintenance') return false;
  if (dock.assignedTruckId && dock.assignedTruckId !== truck.id) return false;

  // Release previous dock if held
  if (truck.assignedDockId && truck.assignedDockId !== dock.id) {
    const prevDock = state.docks.find((d) => d.id === truck.assignedDockId);
    if (prevDock && prevDock.assignedTruckId === truck.id) {
      prevDock.assignedTruckId = null;
      prevDock.status = 'available';
    }
  }

  truck.assignedDockId = dock.id;
  truck.stagingStallIndex = null;
  truck.delayed = false;
  truck.delayReason = undefined;
  dock.assignedTruckId = truck.id;
  dock.status = 'assigned';

  if (truck.phase === 'queued') {
    truck.phase = 'approaching';
    truck.waypoints = [
      { x: truck.x, z: YARD_CONSTANTS.ROAD_LANE_Z },
      { x: dock.x + 3.5, z: YARD_CONSTANTS.ROAD_LANE_Z },
      { x: dock.x, z: 12.2 },
    ];
    truck.waypointIndex = 0;
    truck.etaMinutes = 4;
  } else {
    truck.phase = 'approaching';
    truck.waypoints = [
      { x: dock.x + 2, z: YARD_CONSTANTS.ROAD_LANE_Z },
      { x: dock.x, z: 12.2 },
    ];
    truck.waypointIndex = 0;
  }

  pushEvent(state, 'dock', `${truck.code} assigned to ${dock.label}`, `Dispatched by yard control.`, 'truck', truck.id);
  return true;
}

export function dispatchQueuedTruck(state: SimulationState, truckId: string): boolean {
  const freeDock = findAvailableDock(state);
  if (!freeDock) return false;
  return reassignTruckToDock(state, truckId, freeDock.id);
}

export function releaseTruckEarly(state: SimulationState, truckId: string): boolean {
  const truck = state.trucks.find((t) => t.id === truckId);
  if (!truck) return false;
  if (truck.assignedDockId) {
    const dock = state.docks.find((d) => d.id === truck.assignedDockId);
    if (dock) {
      releaseTruckFromDockInternal(state, truck, dock);
      return true;
    }
  }
  truck.phase = 'departing';
  truck.waypoints = [
    { x: truck.x, z: YARD_CONSTANTS.ROAD_EXIT_Z },
    { x: YARD_CONSTANTS.EXIT_X, z: YARD_CONSTANTS.ROAD_EXIT_Z },
  ];
  truck.waypointIndex = 0;
  pushEvent(state, 'truck', `${truck.code} released early`, `Cleared for immediate exit.`, 'truck', truck.id);
  return true;
}

export function clearTruckDelay(state: SimulationState, truckId: string): boolean {
  const truck = state.trucks.find((t) => t.id === truckId);
  if (!truck) return false;
  truck.delayed = false;
  truck.delayReason = undefined;
  if (truck.assignedDockId) {
    const dock = state.docks.find((d) => d.id === truck.assignedDockId);
    if (dock && dock.status === 'delayed') {
      dock.status = truck.direction === 'inbound' ? 'unloading' : 'loading';
    }
  }
  pushEvent(state, 'dock', `${truck.code} hold cleared`, `Operations resumed at normal rate.`, 'truck', truck.id);
  return true;
}

export function toggleTruckPriority(state: SimulationState, truckId: string): void {
  const truck = state.trucks.find((t) => t.id === truckId);
  if (!truck) return;
  const order: Truck['priority'][] = ['standard', 'priority', 'urgent'];
  truck.priority = order[(order.indexOf(truck.priority) + 1) % order.length];
  pushEvent(state, 'truck', `${truck.code} set to ${truck.priority}`, `Scheduling priority updated.`, 'truck', truck.id);
}

export function toggleDockMaintenance(state: SimulationState, dockId: string): boolean {
  const dock = state.docks.find((d) => d.id === dockId);
  if (!dock) return false;
  if (dock.status === 'maintenance') {
    dock.status = 'available';
    pushEvent(state, 'dock', `${dock.label} returned to service`, `Available for truck assignment.`, 'dock', dock.id);
    return true;
  }
  if (dock.assignedTruckId) return false; // release truck first
  dock.status = 'maintenance';
  pushEvent(state, 'dock', `${dock.label} in maintenance`, `Bay temporarily locked for service.`, 'dock', dock.id);
  return true;
}

export function reassignForkliftToDock(state: SimulationState, forkliftId: string, dockId: string | null): void {
  const fl = state.forklifts.find((f) => f.id === forkliftId);
  if (!fl) return;
  fl.assignedDockId = dockId;
  if (dockId) {
    const dock = state.docks.find((d) => d.id === dockId);
    if (dock) {
      fl.status = 'transit_to_dock';
      fl.targetX = dock.x + (fl.id === 'fl-2' || fl.id === 'fl-4' ? 2.15 : -2.15);
      fl.targetZ = -1.6;
      pushEvent(state, 'forklift', `${fl.code} dispatched to ${dock.label}`, `Operator ${fl.operator} en route.`, 'forklift', fl.id);
    }
  } else {
    fl.status = 'idle';
    fl.carryingPallet = false;
  }
}

export function sendForkliftToCharge(state: SimulationState, forkliftId: string): void {
  const fl = state.forklifts.find((f) => f.id === forkliftId);
  if (!fl) return;
  fl.assignedDockId = null;
  fl.carryingPallet = false;
  fl.status = 'charging';
  pushEvent(state, 'forklift', `${fl.code} returning to charger`, `Battery at ${Math.round(fl.batteryPct)}%.`, 'forklift', fl.id);
}

export function addInboundTruck(state: SimulationState, payload: NewTruckPayload): Truck {
  return spawnTruckInternal(state, payload);
}
