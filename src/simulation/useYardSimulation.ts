import { useCallback, useEffect, useRef, useState } from 'react';
import { buildInitialSimulationState } from './initialData';
import { NewTruckPayload, SimulationState } from './types';
import {
  addInboundTruck,
  clearTruckDelay,
  dispatchQueuedTruck,
  reassignForkliftToDock,
  reassignTruckToDock,
  releaseTruckEarly,
  sendForkliftToCharge,
  stepYardSimulation,
  toggleDockMaintenance,
  toggleTruckPriority,
} from './yardSimulation';

function cloneSnapshot(s: SimulationState): SimulationState {
  return {
    ...s,
    docks: s.docks.map((d) => ({ ...d })),
    trucks: s.trucks.map((t) => ({ ...t })),
    forklifts: s.forklifts.map((f) => ({ ...f })),
    throughputHistory: s.throughputHistory.map((p) => ({ ...p })),
    events: s.events.slice(0, 20),
  };
}

/**
 * Shared live simulation hook.
 * Exposes `simRef` for zero-overhead 60fps Three.js reads, plus a throttled
 * React `snapshot` (~5 Hz) so all telemetry, tables, and charts stay reactive.
 */
export function useYardSimulation() {
  const simRef = useRef<SimulationState>(buildInitialSimulationState());
  const [snapshot, setSnapshot] = useState<SimulationState>(() => cloneSnapshot(simRef.current));

  const syncNow = useCallback(() => {
    setSnapshot(cloneSnapshot(simRef.current));
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      stepYardSimulation(simRef.current, 0.18);
      setSnapshot(cloneSnapshot(simRef.current));
    }, 180);
    return () => window.clearInterval(id);
  }, []);

  const togglePaused = useCallback(() => {
    simRef.current.paused = !simRef.current.paused;
    syncNow();
  }, [syncNow]);

  const setSpeed = useCallback(
    (speed: number) => {
      simRef.current.speed = speed;
      syncNow();
    },
    [syncNow],
  );

  const assignTruck = useCallback(
    (truckId: string, dockId: string) => {
      const ok = reassignTruckToDock(simRef.current, truckId, dockId);
      syncNow();
      return ok;
    },
    [syncNow],
  );

  const dispatchTruck = useCallback(
    (truckId: string) => {
      const ok = dispatchQueuedTruck(simRef.current, truckId);
      syncNow();
      return ok;
    },
    [syncNow],
  );

  const releaseTruck = useCallback(
    (truckId: string) => {
      const ok = releaseTruckEarly(simRef.current, truckId);
      syncNow();
      return ok;
    },
    [syncNow],
  );

  const clearDelay = useCallback(
    (truckId: string) => {
      const ok = clearTruckDelay(simRef.current, truckId);
      syncNow();
      return ok;
    },
    [syncNow],
  );

  const cyclePriority = useCallback(
    (truckId: string) => {
      toggleTruckPriority(simRef.current, truckId);
      syncNow();
    },
    [syncNow],
  );

  const toggleMaintenance = useCallback(
    (dockId: string) => {
      const ok = toggleDockMaintenance(simRef.current, dockId);
      syncNow();
      return ok;
    },
    [syncNow],
  );

  const assignForklift = useCallback(
    (forkliftId: string, dockId: string | null) => {
      reassignForkliftToDock(simRef.current, forkliftId, dockId);
      syncNow();
    },
    [syncNow],
  );

  const chargeForklift = useCallback(
    (forkliftId: string) => {
      sendForkliftToCharge(simRef.current, forkliftId);
      syncNow();
    },
    [syncNow],
  );

  const spawnTruck = useCallback(
    (payload: NewTruckPayload) => {
      const created = addInboundTruck(simRef.current, payload);
      syncNow();
      return created;
    },
    [syncNow],
  );

  const resetSimulation = useCallback(() => {
    simRef.current = buildInitialSimulationState();
    syncNow();
  }, [syncNow]);

  return {
    simRef,
    snapshot,
    togglePaused,
    setSpeed,
    assignTruck,
    dispatchTruck,
    releaseTruck,
    clearDelay,
    cyclePriority,
    toggleMaintenance,
    assignForklift,
    chargeForklift,
    spawnTruck,
    resetSimulation,
  };
}
