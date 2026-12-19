/**
 * Stowbay — Shared types for the live 3D warehouse yard operations simulation.
 * Visual & UX reference: https://codexrui.com/components/advanced-dashboard-v2
 */

export type ViewTab = 'overview' | 'docks' | 'fleet' | 'queue' | 'analytics';

export type CameraPreset = 'overview' | 'docks' | 'gate' | 'top' | 'isometric';

export type DockStatus = 'available' | 'assigned' | 'loading' | 'unloading' | 'delayed' | 'maintenance';

export type DockSpecialty = 'Cross-Dock' | 'Cold Chain' | 'Express' | 'Bulk Freight';

export type TruckDirection = 'inbound' | 'outbound';

export type TruckPhase =
  | 'queued'
  | 'approaching'
  | 'backing'
  | 'docked'
  | 'departing'
  | 'completed';

export type TruckPriority = 'standard' | 'priority' | 'urgent';

export type ForkliftStatus = 'idle' | 'transit_to_dock' | 'loading' | 'transit_to_bay' | 'charging';

export type SelectedEntity =
  | { type: 'truck'; id: string }
  | { type: 'dock'; id: string }
  | { type: 'forklift'; id: string }
  | null;

export interface Vec2 {
  x: number;
  z: number;
}

export interface Dock {
  id: string;
  number: number; // 1..8
  label: string; // e.g. "Dock 01"
  x: number; // world X center
  z: number; // doorway world Z (-4)
  specialty: DockSpecialty;
  status: DockStatus;
  assignedTruckId: string | null;
  doorOpen: number; // 0 (closed) .. 1 (open)
  stagedPallets: number; // 0..6 visual pallets at apron
  completedToday: number;
  avgDwellMin: number;
  utilizationPct: number;
  temperatureC?: number; // for Cold Chain
}

export interface Truck {
  id: string;
  code: string; // e.g. "TRK-408"
  carrier: string;
  trailerId: string;
  driver: string;
  liveryColor: string; // hex
  cabColor: string; // hex
  direction: TruckDirection;
  phase: TruckPhase;
  priority: TruckPriority;
  assignedDockId: string | null;
  stagingStallIndex: number | null; // 0..5 when queued
  cargoType: string;
  totalPallets: number;
  processedPallets: number;
  progress: number; // 0..100
  weightTons: number;
  etaMinutes: number;
  dwellSeconds: number;
  queueWaitSeconds: number;
  delayed: boolean;
  delayReason?: string;
  // 3D kinematic state (1 unit = 1m)
  x: number;
  z: number;
  heading: number; // radians, 0 = facing +Z, Math.PI/2 = facing +X
  speed: number; // m/s
  rearDoorOpen: number; // 0..1
  backupBeacon: boolean;
  waypointIndex: number;
  waypoints: Vec2[];
}

export interface Forklift {
  id: string;
  code: string; // e.g. "FL-01"
  operator: string;
  status: ForkliftStatus;
  color: string;
  assignedDockId: string | null;
  batteryPct: number;
  palletsMovedToday: number;
  speedMps: number;
  carryingPallet: boolean;
  // 3D kinematic state
  x: number;
  z: number;
  heading: number;
  forkHeight: number; // 0.08..2.2
  targetX: number;
  targetZ: number;
  waitTimer: number;
  homeX: number;
  homeZ: number;
  chargerX: number;
  chargerZ: number;
}

export interface ThroughputPoint {
  timeLabel: string;
  inbound: number;
  outbound: number;
  utilization: number;
  pallets: number;
}

export interface YardEvent {
  id: string;
  timestamp: string;
  kind: 'dock' | 'truck' | 'forklift' | 'alert';
  title: string;
  detail: string;
  entityType?: 'truck' | 'dock' | 'forklift';
  entityId?: string;
}

export interface SimulationState {
  paused: boolean;
  speed: number; // 0.5 | 1 | 2 | 4
  simTimeSeconds: number; // elapsed simulated seconds
  clockMinutes: number; // starts at 8:42 (522)
  docks: Dock[];
  trucks: Truck[];
  forklifts: Forklift[];
  throughputHistory: ThroughputPoint[];
  events: YardEvent[];
  totalPalletsToday: number;
  trucksTurnedToday: number;
  gateBarrierOpen: number; // 0..1
  nextTruckSeq: number;
  nextEventSeq: number;
  throughputBucketTimer: number;
  palletsInCurrentBucket: number;
  inboundInCurrentBucket: number;
  outboundInCurrentBucket: number;
}

export interface NewTruckPayload {
  carrier: string;
  direction: TruckDirection;
  cargoType: string;
  totalPallets: number;
  priority: TruckPriority;
  assignDockId: string | null;
}
