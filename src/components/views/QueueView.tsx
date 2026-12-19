import React, { useState } from 'react';
import { ArrowRight, Crosshair, Flag, Plus } from 'lucide-react';
import { SelectedEntity, SimulationState } from '../../simulation/types';

interface QueueViewProps {
  sim: SimulationState;
  onInspectIn3D: (entity: SelectedEntity) => void;
  onDispatchTruck: (truckId: string) => void;
  onCyclePriority: (truckId: string) => void;
  onClearDelay: (truckId: string) => void;
  onOpenNewTruck: () => void;
}

export const QueueView: React.FC<QueueViewProps> = ({
  sim,
  onInspectIn3D,
  onDispatchTruck,
  onCyclePriority,
  onClearDelay,
  onOpenNewTruck,
}) => {
  const [filter, setFilter] = useState<'all' | 'inbound' | 'outbound' | 'queued' | 'delayed'>('all');
  const [search, setSearch] = useState('');

  const hasOpenDock = sim.docks.some((d) => d.status === 'available' && !d.assignedTruckId);

  const filtered = sim.trucks.filter((t) => {
    if (filter === 'inbound' && t.direction !== 'inbound') return false;
    if (filter === 'outbound' && t.direction !== 'outbound') return false;
    if (filter === 'queued' && t.phase !== 'queued') return false;
    if (filter === 'delayed' && !t.delayed) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        t.code.toLowerCase().includes(q) ||
        t.carrier.toLowerCase().includes(q) ||
        t.cargoType.toLowerCase().includes(q) ||
        t.driver.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="glass-surface-strong pointer-events-auto flex max-h-[calc(100vh-8.5rem)] w-full flex-col overflow-hidden rounded-2xl">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-900/10 px-6 py-4 dark:border-white/10">
        <div>
          <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Inbound &amp; Outbound Queue
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Active gate arrivals, dock turns, staging stalls, and SLA delay controls.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter carrier or ID..."
            className="w-44 rounded-lg border border-slate-900/15 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none dark:border-white/15 dark:bg-slate-900 dark:text-slate-100"
          />

          <div className="flex items-center gap-0.5 rounded-lg bg-slate-900/5 p-0.5 dark:bg-white/5">
            {(['all', 'inbound', 'outbound', 'queued', 'delayed'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                  filter === key
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {key}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenNewTruck}
            className="flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Shipment</span>
          </button>
        </div>
      </div>

      <div className="custom-scroll flex-1 overflow-auto">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500 dark:text-slate-400">
            No shipments match the current filter.
          </div>
        ) : (
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead className="border-b border-slate-900/10 text-[11px] font-medium text-slate-500 dark:border-white/10 dark:text-slate-400">
              <tr>
                <th className="px-6 py-3">Shipment</th>
                <th className="px-4 py-3">Flow</th>
                <th className="px-4 py-3">Cargo</th>
                <th className="px-4 py-3">Location / Phase</th>
                <th className="px-4 py-3">Progress</th>
                <th className="px-4 py-3 text-right">Wait / ETA</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/5 dark:divide-white/5">
              {filtered.map((t) => {
                const dock = t.assignedDockId ? sim.docks.find((d) => d.id === t.assignedDockId) : null;
                return (
                  <tr
                    key={t.id}
                    className="transition-colors hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.03]"
                  >
                    <td className="px-6 py-3">
                      <div className="font-mono-num font-semibold text-slate-900 dark:text-slate-100">
                        {t.code}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {t.carrier} · {t.priority}
                      </div>
                    </td>
                    <td className="px-4 py-3 capitalize text-slate-700 dark:text-slate-300">
                      {t.direction}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-800 dark:text-slate-200">{t.cargoType}</div>
                      <div className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
                        {t.totalPallets} plts · {t.weightTons} t
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {dock ? dock.label : `Staging S${(t.stagingStallIndex ?? 0) + 1}`}
                      </div>
                      <div
                        className={`text-[11px] capitalize ${
                          t.delayed
                            ? 'font-medium text-rose-600 dark:text-rose-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {t.delayed ? 'Hold / delayed' : t.phase}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
                          <div
                            className={`h-full rounded-full ${
                              t.delayed ? 'bg-rose-500' : 'bg-sky-600 dark:bg-sky-400'
                            }`}
                            style={{ width: `${Math.round(t.progress)}%` }}
                          />
                        </div>
                        <span className="font-mono-num text-[11px] text-slate-600 dark:text-slate-300">
                          {Math.round(t.progress)}%
                        </span>
                      </div>
                    </td>
                    <td className="font-mono-num px-4 py-3 text-right text-slate-700 dark:text-slate-300">
                      {t.phase === 'queued'
                        ? `${Math.floor(t.queueWaitSeconds / 60)}m wait`
                        : `${t.etaMinutes}m left`}
                    </td>
                    <td className="px-6 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        {t.delayed && (
                          <button
                            type="button"
                            onClick={() => onClearDelay(t.id)}
                            className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-rose-700"
                          >
                            Clear Hold
                          </button>
                        )}
                        {t.phase === 'queued' && hasOpenDock && (
                          <button
                            type="button"
                            onClick={() => onDispatchTruck(t.id)}
                            className="flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950"
                          >
                            <ArrowRight className="h-3 w-3" />
                            <span>Dock</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onCyclePriority(t.id)}
                          title="Cycle priority"
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-900/10 text-slate-600 hover:bg-slate-900/5 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/10"
                        >
                          <Flag className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onInspectIn3D({ type: 'truck', id: t.id })}
                          className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900/5 text-slate-800 hover:bg-slate-900/10 dark:bg-white/10 dark:text-slate-100"
                          title="Focus in 3D"
                        >
                          <Crosshair className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
