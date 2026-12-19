import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BatteryCharging,
  CheckCircle2,
  Crosshair,
  Flag,
  LogOut,
  Wrench,
  X,
} from 'lucide-react';
import { SelectedEntity, SimulationState } from '../simulation/types';

interface InspectorDrawerProps {
  selected: SelectedEntity;
  sim: SimulationState;
  onClose: () => void;
  onFocus: (entity: SelectedEntity) => void;
  onSelectEntity: (entity: SelectedEntity) => void;
  onAssignTruck: (truckId: string, dockId: string) => void;
  onDispatchTruck: (truckId: string) => void;
  onReleaseTruck: (truckId: string) => void;
  onClearDelay: (truckId: string) => void;
  onCyclePriority: (truckId: string) => void;
  onToggleMaintenance: (dockId: string) => void;
  onAssignForklift: (forkliftId: string, dockId: string | null) => void;
  onChargeForklift: (forkliftId: string) => void;
}

const PHASE_LABEL: Record<string, string> = {
  queued: 'Staged in Queue',
  approaching: 'Approaching Yard',
  backing: 'Reversing to Bay',
  docked: 'Docked Active',
  departing: 'Exiting Gate',
  completed: 'Completed',
};

const DOCK_STATUS_TEXT: Record<string, { label: string; color: string }> = {
  available: { label: 'Available', color: 'text-emerald-600 dark:text-emerald-400' },
  assigned: { label: 'Inbound Assigned', color: 'text-sky-600 dark:text-sky-400' },
  loading: { label: 'Loading', color: 'text-amber-600 dark:text-amber-400' },
  unloading: { label: 'Unloading', color: 'text-amber-600 dark:text-amber-400' },
  delayed: { label: 'Hold / Delayed', color: 'text-rose-600 dark:text-rose-400' },
  maintenance: { label: 'Maintenance', color: 'text-slate-500 dark:text-slate-400' },
};

export const InspectorDrawer: React.FC<InspectorDrawerProps> = ({
  selected,
  sim,
  onClose,
  onFocus,
  onSelectEntity,
  onAssignTruck,
  onDispatchTruck,
  onReleaseTruck,
  onClearDelay,
  onCyclePriority,
  onToggleMaintenance,
  onAssignForklift,
  onChargeForklift,
}) => {
  if (!selected) return null;

  const availableDocks = sim.docks.filter((d) => d.status === 'available' && !d.assignedTruckId);

  return (
    <aside
      aria-label="Entity inspector"
      className="glass-surface-strong pointer-events-auto flex max-h-[calc(100vh-11rem)] w-full max-w-[340px] flex-col overflow-hidden rounded-2xl"
    >
      {selected.type === 'truck' && (() => {
        const truck = sim.trucks.find((t) => t.id === selected.id);
        if (!truck) return null;
        const dock = truck.assignedDockId ? sim.docks.find((d) => d.id === truck.assignedDockId) : null;
        const dwellMin = Math.floor(truck.dwellSeconds / 60);
        const queueMin = Math.floor(truck.queueWaitSeconds / 60);

        return (
          <>
            <div className="flex items-start justify-between border-b border-slate-900/10 p-4 dark:border-white/10">
              <div>
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {truck.direction === 'inbound' ? 'Inbound Shipment' : 'Outbound Shipment'} · {truck.trailerId}
                </div>
                <h2 className="font-display mt-0.5 text-xl font-semibold text-slate-900 dark:text-slate-100">
                  {truck.code}
                </h2>
                <div className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  {truck.carrier} · {truck.driver}
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onFocus(selected)}
                  title="Focus camera"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-900/5 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
                >
                  <Crosshair className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close inspector"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-900/5 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="custom-scroll flex-1 space-y-4 overflow-y-auto p-4">
              {truck.delayed && (
                <div className="flex items-start gap-2.5 rounded-xl bg-rose-500/10 p-3 text-xs text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div className="flex-1">
                    <div className="font-semibold">Delayed Flag</div>
                    <div className="mt-0.5 opacity-90">{truck.delayReason || 'Operation behind target SLA.'}</div>
                    <button
                      type="button"
                      onClick={() => onClearDelay(truck.id)}
                      className="mt-2 font-semibold underline underline-offset-2 hover:opacity-80"
                    >
                      Clear Hold
                    </button>
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-300">
                    {PHASE_LABEL[truck.phase]}
                  </span>
                  <span className="font-mono-num font-semibold text-slate-900 dark:text-slate-100">
                    {Math.round(truck.progress)}%
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${
                      truck.delayed ? 'bg-rose-500' : 'bg-sky-600 dark:bg-sky-400'
                    }`}
                    style={{ width: `${Math.round(truck.progress)}%` }}
                  />
                </div>
                <div className="font-mono-num mt-1.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>
                    {truck.processedPallets} / {truck.totalPallets} pallets
                  </span>
                  <span>ETA {truck.etaMinutes} min</span>
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-slate-900/10 pt-3 text-xs dark:border-white/10">
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Cargo</dt>
                  <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">{truck.cargoType}</dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Weight</dt>
                  <dd className="font-mono-num mt-0.5 font-medium text-slate-900 dark:text-slate-100">{truck.weightTons} t</dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Assigned Bay</dt>
                  <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                    {dock ? (
                      <button
                        type="button"
                        onClick={() => onSelectEntity({ type: 'dock', id: dock.id })}
                        className="text-sky-600 hover:underline dark:text-sky-400"
                      >
                        {dock.label}
                      </button>
                    ) : (
                      `Staging S${(truck.stagingStallIndex ?? 0) + 1}`
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Priority</dt>
                  <dd className="mt-0.5 font-medium capitalize text-slate-900 dark:text-slate-100">
                    {truck.priority}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Queue Wait</dt>
                  <dd className="font-mono-num mt-0.5 font-medium text-slate-900 dark:text-slate-100">{queueMin}m</dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Bay Dwell</dt>
                  <dd className="font-mono-num mt-0.5 font-medium text-slate-900 dark:text-slate-100">{dwellMin}m</dd>
                </div>
              </dl>

              <div className="space-y-2 border-t border-slate-900/10 pt-3 dark:border-white/10">
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Assign / Reassign Dock
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {availableDocks.length > 0 ? (
                    availableDocks.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => onAssignTruck(truck.id, d.id)}
                        className="rounded-lg border border-slate-900/10 bg-slate-900/5 px-2.5 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:bg-sky-600 hover:text-white dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-sky-500 dark:hover:text-slate-950"
                      >
                        {d.label}
                      </button>
                    ))
                  ) : (
                    <span className="text-xs text-slate-500 dark:text-slate-400">All operational docks occupied</span>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-1">
                {truck.phase === 'queued' && availableDocks.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onDispatchTruck(truck.id)}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                    <span>Dispatch to Next Open Dock</span>
                  </button>
                )}

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onCyclePriority(truck.id)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-900/10 bg-white/70 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-white dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
                  >
                    <Flag className="h-3.5 w-3.5" />
                    <span>Cycle Priority</span>
                  </button>
                  {truck.phase !== 'departing' && (
                    <button
                      type="button"
                      onClick={() => onReleaseTruck(truck.id)}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-900/10 bg-white/70 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-rose-50 hover:text-rose-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-rose-500/20 dark:hover:text-rose-300"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Release</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </>
        );
      })()}

      {selected.type === 'dock' && (() => {
        const dock = sim.docks.find((d) => d.id === selected.id);
        if (!dock) return null;
        const assignedTruck = dock.assignedTruckId
          ? sim.trucks.find((t) => t.id === dock.assignedTruckId)
          : null;
        const linkedForklifts = sim.forklifts.filter((f) => f.assignedDockId === dock.id);
        const queuedTrucks = sim.trucks.filter((t) => t.phase === 'queued');
        const statusInfo = DOCK_STATUS_TEXT[dock.status];

        return (
          <>
            <div className="flex items-start justify-between border-b border-slate-900/10 p-4 dark:border-white/10">
              <div>
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {dock.specialty} Bay{dock.temperatureC !== undefined ? ` · ${dock.temperatureC.toFixed(1)}°C` : ''}
                </div>
                <h2 className="font-display mt-0.5 text-xl font-semibold text-slate-900 dark:text-slate-100">
                  {dock.label}
                </h2>
                <div className={`mt-0.5 text-xs font-medium ${statusInfo.color}`}>{statusInfo.label}</div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onFocus(selected)}
                  title="Focus camera"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-900/5 dark:text-slate-400 dark:hover:bg-white/10"
                >
                  <Crosshair className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close inspector"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-900/5 dark:text-slate-400 dark:hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="custom-scroll flex-1 space-y-4 overflow-y-auto p-4">
              <dl className="grid grid-cols-3 gap-3 text-xs">
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Utilization</dt>
                  <dd className="font-mono-num mt-0.5 text-base font-semibold text-slate-900 dark:text-slate-100">
                    {dock.utilizationPct}%
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Completed</dt>
                  <dd className="font-mono-num mt-0.5 text-base font-semibold text-slate-900 dark:text-slate-100">
                    {dock.completedToday}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Avg Dwell</dt>
                  <dd className="font-mono-num mt-0.5 text-base font-semibold text-slate-900 dark:text-slate-100">
                    {dock.avgDwellMin}m
                  </dd>
                </div>
              </dl>

              {assignedTruck ? (
                <div className="border-t border-slate-900/10 pt-3 dark:border-white/10">
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Assigned Truck
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectEntity({ type: 'truck', id: assignedTruck.id })}
                    className="mt-1.5 flex w-full items-center justify-between rounded-xl bg-slate-900/5 p-3 text-left transition-colors hover:bg-slate-900/10 dark:bg-white/5 dark:hover:bg-white/10"
                  >
                    <div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {assignedTruck.code} · {assignedTruck.carrier}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {assignedTruck.cargoType} · {Math.round(assignedTruck.progress)}%
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                  </button>
                </div>
              ) : dock.status === 'available' ? (
                <div className="border-t border-slate-900/10 pt-3 dark:border-white/10">
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Assign Queued Truck
                  </div>
                  <div className="mt-2 space-y-1.5">
                    {queuedTrucks.length > 0 ? (
                      queuedTrucks.slice(0, 3).map((qt) => (
                        <button
                          key={qt.id}
                          type="button"
                          onClick={() => onAssignTruck(qt.id, dock.id)}
                          className="flex w-full items-center justify-between rounded-lg border border-slate-900/10 bg-white/60 px-3 py-2 text-left text-xs transition-colors hover:bg-sky-600 hover:text-white dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-sky-500 dark:hover:text-slate-950"
                        >
                          <span className="font-medium">
                            {qt.code} · {qt.carrier}
                          </span>
                          <span className="font-mono-num opacity-75">{qt.totalPallets} plts</span>
                        </button>
                      ))
                    ) : (
                      <div className="text-xs text-slate-500 dark:text-slate-400">No trucks waiting in queue.</div>
                    )}
                  </div>
                </div>
              ) : null}

              <div className="border-t border-slate-900/10 pt-3 dark:border-white/10">
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Staged Apron Pallets
                </div>
                <div className="font-mono-num mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
                  {dock.stagedPallets} / 6 positions occupied
                </div>
              </div>

              <div className="border-t border-slate-900/10 pt-3 dark:border-white/10">
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Assigned Forklifts ({linkedForklifts.length})
                </div>
                {linkedForklifts.length > 0 ? (
                  <div className="mt-1.5 space-y-1.5">
                    {linkedForklifts.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => onSelectEntity({ type: 'forklift', id: f.id })}
                        className="flex w-full items-center justify-between rounded-lg bg-slate-900/5 px-3 py-1.5 text-xs hover:bg-slate-900/10 dark:bg-white/5 dark:hover:bg-white/10"
                      >
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {f.code} · {f.operator}
                        </span>
                        <span className="font-mono-num text-slate-500 dark:text-slate-400">
                          {Math.round(f.batteryPct)}%
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">No forklift currently linked.</div>
                )}
              </div>

              {!assignedTruck && (
                <button
                  type="button"
                  onClick={() => onToggleMaintenance(dock.id)}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-900/10 bg-white/70 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-white dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
                >
                  {dock.status === 'maintenance' ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      <span>Return Bay to Service</span>
                    </>
                  ) : (
                    <>
                      <Wrench className="h-3.5 w-3.5" />
                      <span>Set Maintenance Hold</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </>
        );
      })()}

      {selected.type === 'forklift' && (() => {
        const fl = sim.forklifts.find((f) => f.id === selected.id);
        if (!fl) return null;
        const activeDocks = sim.docks.filter((d) => d.status !== 'maintenance');

        return (
          <>
            <div className="flex items-start justify-between border-b border-slate-900/10 p-4 dark:border-white/10">
              <div>
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Electric Counterbalance Unit
                </div>
                <h2 className="font-display mt-0.5 text-xl font-semibold text-slate-900 dark:text-slate-100">
                  {fl.code}
                </h2>
                <div className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  Operator: {fl.operator}
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onFocus(selected)}
                  title="Focus camera"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-900/5 dark:text-slate-400 dark:hover:bg-white/10"
                >
                  <Crosshair className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close inspector"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-900/5 dark:text-slate-400 dark:hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="custom-scroll flex-1 space-y-4 overflow-y-auto p-4">
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-300">Battery Charge</span>
                  <span className="font-mono-num font-semibold text-slate-900 dark:text-slate-100">
                    {Math.round(fl.batteryPct)}%
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${
                      fl.batteryPct < 25
                        ? 'bg-rose-500'
                        : fl.batteryPct < 55
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.round(fl.batteryPct)}%` }}
                  />
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-3 border-t border-slate-900/10 pt-3 text-xs dark:border-white/10">
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Status</dt>
                  <dd className="mt-0.5 font-medium capitalize text-slate-900 dark:text-slate-100">
                    {fl.status.replace(/_/g, ' ')}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Pallets Today</dt>
                  <dd className="font-mono-num mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                    {fl.palletsMovedToday}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Carrying Load</dt>
                  <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                    {fl.carryingPallet ? 'Loaded Pallet' : 'Empty Forks'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Mast Height</dt>
                  <dd className="font-mono-num mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                    {fl.forkHeight.toFixed(2)} m
                  </dd>
                </div>
              </dl>

              <div className="space-y-2 border-t border-slate-900/10 pt-3 dark:border-white/10">
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Dispatch to Dock
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {activeDocks.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => onAssignForklift(fl.id, d.id)}
                      className={`font-mono-num rounded-lg px-2 py-1.5 text-xs font-medium transition-colors ${
                        fl.assignedDockId === d.id
                          ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                          : 'border border-slate-900/10 bg-slate-900/5 text-slate-700 hover:bg-slate-900/10 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10'
                      }`}
                    >
                      D{String(d.number).padStart(2, '0')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onAssignForklift(fl.id, null)}
                  className="flex-1 rounded-lg border border-slate-900/10 bg-white/70 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-white dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
                >
                  Set Standby
                </button>
                <button
                  type="button"
                  onClick={() => onChargeForklift(fl.id)}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950"
                >
                  <BatteryCharging className="h-3.5 w-3.5" />
                  <span>Charge</span>
                </button>
              </div>
            </div>
          </>
        );
      })()}
    </aside>
  );
};
