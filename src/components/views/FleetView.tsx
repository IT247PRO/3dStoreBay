import React from 'react';
import { BatteryCharging, Crosshair } from 'lucide-react';
import { SelectedEntity, SimulationState } from '../../simulation/types';

interface FleetViewProps {
  sim: SimulationState;
  onInspectIn3D: (entity: SelectedEntity) => void;
  onAssignForklift: (forkliftId: string, dockId: string | null) => void;
  onChargeForklift: (forkliftId: string) => void;
}

export const FleetView: React.FC<FleetViewProps> = ({
  sim,
  onInspectIn3D,
  onAssignForklift,
  onChargeForklift,
}) => {
  const totalMoved = sim.forklifts.reduce((sum, f) => sum + f.palletsMovedToday, 0);
  const avgBattery = Math.round(
    sim.forklifts.reduce((sum, f) => sum + f.batteryPct, 0) / Math.max(1, sim.forklifts.length),
  );
  const activeCount = sim.forklifts.filter(
    (f) => f.status !== 'idle' && f.status !== 'charging',
  ).length;
  const openDocks = sim.docks.filter((d) => d.status !== 'maintenance');

  return (
    <div className="glass-surface-strong pointer-events-auto flex max-h-[calc(100vh-8.5rem)] w-full flex-col overflow-hidden rounded-2xl">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-900/10 px-6 py-4 dark:border-white/10">
        <div>
          <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Forklift Fleet
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Electric counterbalance telemetry, battery charging dispatch, and bay assignments.
          </p>
        </div>

        <div className="flex items-center gap-6 text-xs">
          <div>
            <span className="text-slate-500 dark:text-slate-400">Active </span>
            <span className="font-mono-num font-semibold text-slate-900 dark:text-slate-100">
              {activeCount}/{sim.forklifts.length}
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400">Avg Charge </span>
            <span className="font-mono-num font-semibold text-slate-900 dark:text-slate-100">
              {avgBattery}%
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400">Pallets Moved </span>
            <span className="font-mono-num font-semibold text-slate-900 dark:text-slate-100">
              {totalMoved}
            </span>
          </div>
        </div>
      </div>

      <div className="custom-scroll flex-1 overflow-auto">
        <table className="w-full min-w-[760px] text-left text-xs">
          <thead className="border-b border-slate-900/10 text-[11px] font-medium text-slate-500 dark:border-white/10 dark:text-slate-400">
            <tr>
              <th className="px-6 py-3">Unit</th>
              <th className="px-4 py-3">Operator</th>
              <th className="px-4 py-3">Task State</th>
              <th className="px-4 py-3">Battery</th>
              <th className="px-4 py-3 text-right">Pallets</th>
              <th className="px-4 py-3">Assigned Dock</th>
              <th className="px-6 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-900/5 dark:divide-white/5">
            {sim.forklifts.map((fl) => (
              <tr
                key={fl.id}
                className="transition-colors hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.03]"
              >
                <td className="px-6 py-3.5">
                  <div className="font-mono-num font-semibold text-slate-900 dark:text-slate-100">
                    {fl.code}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {fl.carryingPallet ? 'Carrying pallet' : 'Forks clear'}
                  </div>
                </td>
                <td className="px-4 py-3.5 font-medium text-slate-800 dark:text-slate-200">
                  {fl.operator}
                </td>
                <td className="px-4 py-3.5 capitalize text-slate-700 dark:text-slate-300">
                  {fl.status.replace(/_/g, ' ')}
                </td>
                <td className="px-4 py-3.5">
                  <div className="flex items-center gap-2.5">
                    <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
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
                    <span className="font-mono-num font-medium text-slate-900 dark:text-slate-100">
                      {Math.round(fl.batteryPct)}%
                    </span>
                  </div>
                </td>
                <td className="font-mono-num px-4 py-3.5 text-right font-medium text-slate-900 dark:text-slate-100">
                  {fl.palletsMovedToday}
                </td>
                <td className="px-4 py-3.5">
                  <select
                    value={fl.assignedDockId || ''}
                    onChange={(e) => onAssignForklift(fl.id, e.target.value || null)}
                    aria-label={`Assign dock for ${fl.code}`}
                    className="rounded-lg border border-slate-900/15 bg-white px-2.5 py-1 text-xs text-slate-800 focus:border-sky-500 focus:outline-none dark:border-white/15 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <option value="">Standby</option>
                    {openDocks.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.label} ({d.status})
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-6 py-3.5">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => onChargeForklift(fl.id)}
                      className="flex items-center gap-1 rounded-lg border border-slate-900/10 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-900/5 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/10"
                    >
                      <BatteryCharging className="h-3.5 w-3.5" />
                      <span>Charge</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onInspectIn3D({ type: 'forklift', id: fl.id })}
                      className="flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950"
                    >
                      <Crosshair className="h-3.5 w-3.5" />
                      <span>Locate</span>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
