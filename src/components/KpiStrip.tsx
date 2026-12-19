import React from 'react';
import { formatSimClock } from '../simulation/initialData';
import { SimulationState } from '../simulation/types';

interface KpiStripProps {
  sim: SimulationState;
  onJumpQueue: () => void;
  onJumpDocks: () => void;
  onJumpFleet: () => void;
}

export const KpiStrip: React.FC<KpiStripProps> = ({
  sim,
  onJumpQueue,
  onJumpDocks,
  onJumpFleet,
}) => {
  const operationalDocks = sim.docks.filter((d) => d.status !== 'maintenance');
  const occupiedDocks = operationalDocks.filter((d) => Boolean(d.assignedTruckId));
  const occupancyPct =
    operationalDocks.length > 0
      ? Math.round((occupiedDocks.length / operationalDocks.length) * 100)
      : 0;

  const activeForklifts = sim.forklifts.filter(
    (f) => f.status !== 'idle' && f.status !== 'charging',
  ).length;
  const queuedCount = sim.trucks.filter((t) => t.phase === 'queued').length;
  const delayedCount = sim.trucks.filter((t) => t.delayed).length;
  const avgDwell =
    operationalDocks.length > 0
      ? Math.round(
          operationalDocks.reduce((sum, d) => sum + d.avgDwellMin, 0) / operationalDocks.length,
        )
      : 0;

  return (
    <div className="glass-surface pointer-events-auto flex flex-wrap items-stretch divide-x divide-slate-900/10 rounded-2xl dark:divide-white/10">
      <div className="px-4 py-2.5">
        <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          Yard Clock
        </div>
        <div className="font-mono-num mt-0.5 text-lg font-semibold leading-tight text-slate-900 dark:text-slate-100">
          {formatSimClock(sim.clockMinutes)}
        </div>
        <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
          {sim.paused ? 'Paused' : `${sim.speed}× live`}
        </div>
      </div>

      <button
        type="button"
        onClick={onJumpDocks}
        className="px-4 py-2.5 text-left transition-colors hover:bg-slate-900/5 focus-visible:outline-none dark:hover:bg-white/5"
      >
        <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          Dock Occupancy
        </div>
        <div className="font-mono-num mt-0.5 flex items-baseline gap-1.5 text-lg font-semibold leading-tight text-slate-900 dark:text-slate-100">
          <span>
            {occupiedDocks.length}/{operationalDocks.length}
          </span>
          <span className="text-xs font-medium text-sky-600 dark:text-sky-400">
            {occupancyPct}%
          </span>
        </div>
        <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
          {sim.docks.filter((d) => d.status === 'maintenance').length} maintenance
        </div>
      </button>

      <div className="px-4 py-2.5">
        <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          Pallets Today
        </div>
        <div className="font-mono-num mt-0.5 text-lg font-semibold leading-tight text-slate-900 dark:text-slate-100">
          {sim.totalPalletsToday.toLocaleString()}
        </div>
        <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
          {sim.trucksTurnedToday} turns completed
        </div>
      </div>

      <button
        type="button"
        onClick={onJumpFleet}
        className="px-4 py-2.5 text-left transition-colors hover:bg-slate-900/5 focus-visible:outline-none dark:hover:bg-white/5"
      >
        <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          Active Fleet
        </div>
        <div className="font-mono-num mt-0.5 text-lg font-semibold leading-tight text-slate-900 dark:text-slate-100">
          {activeForklifts}/{sim.forklifts.length}
        </div>
        <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
          Avg dwell {avgDwell}m
        </div>
      </button>

      <button
        type="button"
        onClick={onJumpQueue}
        className="px-4 py-2.5 text-left transition-colors hover:bg-slate-900/5 focus-visible:outline-none dark:hover:bg-white/5"
      >
        <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          Yard Queue
        </div>
        <div className="font-mono-num mt-0.5 flex items-baseline gap-1.5 text-lg font-semibold leading-tight text-slate-900 dark:text-slate-100">
          <span>{queuedCount}</span>
          {delayedCount > 0 && (
            <span className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {delayedCount} hold
            </span>
          )}
        </div>
        <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
          {sim.trucks.length} trucks on site
        </div>
      </button>
    </div>
  );
};
