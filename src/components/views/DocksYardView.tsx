import React, { useState } from 'react';
import { Crosshair, Wrench } from 'lucide-react';
import { DockStatus, SelectedEntity, SimulationState } from '../../simulation/types';

interface DocksYardViewProps {
  sim: SimulationState;
  onInspectIn3D: (entity: SelectedEntity) => void;
  onAssignTruck: (truckId: string, dockId: string) => void;
  onToggleMaintenance: (dockId: string) => void;
}

const STATUS_STYLE: Record<DockStatus, { label: string; text: string; bar: string }> = {
  available: {
    label: 'Available',
    text: 'text-emerald-700 dark:text-emerald-400',
    bar: 'bg-emerald-500',
  },
  assigned: {
    label: 'Assigned',
    text: 'text-sky-700 dark:text-sky-400',
    bar: 'bg-sky-500',
  },
  loading: {
    label: 'Loading',
    text: 'text-amber-700 dark:text-amber-400',
    bar: 'bg-amber-500',
  },
  unloading: {
    label: 'Unloading',
    text: 'text-amber-700 dark:text-amber-400',
    bar: 'bg-amber-500',
  },
  delayed: {
    label: 'Hold / Delayed',
    text: 'text-rose-700 dark:text-rose-400',
    bar: 'bg-rose-500',
  },
  maintenance: {
    label: 'Maintenance',
    text: 'text-slate-500 dark:text-slate-400',
    bar: 'bg-slate-400',
  },
};

export const DocksYardView: React.FC<DocksYardViewProps> = ({
  sim,
  onInspectIn3D,
  onAssignTruck,
  onToggleMaintenance,
}) => {
  const [filter, setFilter] = useState<'all' | 'active' | 'available' | 'maintenance'>('all');

  const queuedTrucks = sim.trucks.filter((t) => t.phase === 'queued');

  const visibleDocks = sim.docks.filter((d) => {
    if (filter === 'active') return Boolean(d.assignedTruckId);
    if (filter === 'available') return d.status === 'available';
    if (filter === 'maintenance') return d.status === 'maintenance';
    return true;
  });

  return (
    <div className="glass-surface-strong pointer-events-auto flex max-h-[calc(100vh-8.5rem)] w-full flex-col overflow-hidden rounded-2xl">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-900/10 px-6 py-4 dark:border-white/10">
        <div>
          <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Docks &amp; Yard Bays
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Real-time bay assignments, door states, staged apron pallets, and turnaround pace.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-900/5 p-1 dark:bg-white/5">
          {(['all', 'active', 'available', 'maintenance'] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                filter === key
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {key}
            </button>
          ))}
        </div>
      </div>

      <div className="custom-scroll flex-1 overflow-y-auto p-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {visibleDocks.map((dock) => {
            const truck = dock.assignedTruckId
              ? sim.trucks.find((t) => t.id === dock.assignedTruckId)
              : null;
            const style = STATUS_STYLE[dock.status];
            const forkliftsHere = sim.forklifts.filter((f) => f.assignedDockId === dock.id);

            return (
              <div
                key={dock.id}
                className="flex flex-col justify-between rounded-xl border border-slate-900/10 bg-white/70 p-4 dark:border-white/10 dark:bg-slate-900/50"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {dock.specialty}
                        {dock.temperatureC !== undefined ? ` · ${dock.temperatureC.toFixed(1)}°C` : ''}
                      </div>
                      <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                        {dock.label}
                      </h3>
                    </div>
                    <span className={`text-xs font-semibold ${style.text}`}>{style.label}</span>
                  </div>

                  {truck ? (
                    <div className="mt-4">
                      <div className="flex items-baseline justify-between text-xs">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {truck.code} · {truck.carrier}
                        </span>
                        <span className="font-mono-num text-slate-600 dark:text-slate-300">
                          {Math.round(truck.progress)}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
                        <div
                          className={`h-full rounded-full transition-all duration-200 ${style.bar}`}
                          style={{ width: `${Math.round(truck.progress)}%` }}
                        />
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span>{truck.cargoType}</span>
                        <span className="font-mono-num">
                          {truck.processedPallets}/{truck.totalPallets} plts
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                      {dock.status === 'maintenance'
                        ? 'Bay locked for scheduled hydraulic inspection.'
                        : 'Clear apron ready for immediate inbound or outbound docking.'}
                    </div>
                  )}

                  <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-900/10 pt-3 text-[11px] dark:border-white/10">
                    <div>
                      <dt className="text-slate-500 dark:text-slate-400">Util</dt>
                      <dd className="font-mono-num mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                        {dock.utilizationPct}%
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500 dark:text-slate-400">Turns</dt>
                      <dd className="font-mono-num mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                        {dock.completedToday}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500 dark:text-slate-400">Forklifts</dt>
                      <dd className="font-mono-num mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                        {forkliftsHere.length}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-900/10 pt-3 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => onInspectIn3D({ type: 'dock', id: dock.id })}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900/5 px-2.5 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-900/10 dark:bg-white/10 dark:text-slate-100 dark:hover:bg-white/15"
                  >
                    <Crosshair className="h-3.5 w-3.5" />
                    <span>View in 3D</span>
                  </button>

                  {!truck && dock.status === 'available' && queuedTrucks.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onAssignTruck(queuedTrucks[0].id, dock.id)}
                      className="rounded-lg bg-sky-600 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950"
                    >
                      Assign {queuedTrucks[0].code}
                    </button>
                  )}

                  {!truck && (
                    <button
                      type="button"
                      onClick={() => onToggleMaintenance(dock.id)}
                      title={dock.status === 'maintenance' ? 'Return to service' : 'Maintenance hold'}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-900/10 text-slate-600 hover:bg-slate-900/5 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/10"
                    >
                      <Wrench className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
