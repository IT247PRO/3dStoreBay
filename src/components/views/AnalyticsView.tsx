import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SelectedEntity, SimulationState } from '../../simulation/types';

interface AnalyticsViewProps {
  sim: SimulationState;
  darkMode: boolean;
  onInspectIn3D: (entity: SelectedEntity) => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  sim,
  darkMode,
  onInspectIn3D,
}) => {
  const dockChartData = sim.docks.map((d) => ({
    name: `D${String(d.number).padStart(2, '0')}`,
    utilization: d.utilizationPct,
    completed: d.completedToday,
  }));

  const axisColor = darkMode ? '#94a3b8' : '#64748b';
  const gridColor = darkMode ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';
  const tooltipStyle = {
    backgroundColor: darkMode ? '#0f172a' : '#ffffff',
    border: darkMode ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(15,23,42,0.1)',
    borderRadius: '10px',
    fontSize: '12px',
    color: darkMode ? '#f1f5f9' : '#0f172a',
  };

  return (
    <div className="glass-surface-strong pointer-events-auto flex max-h-[calc(100vh-8.5rem)] w-full flex-col overflow-hidden rounded-2xl">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-900/10 px-6 py-4 dark:border-white/10">
        <div>
          <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Yard Analytics &amp; Throughput
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Live pallet throughput, bay utilization balance, and recent operational events.
          </p>
        </div>
        <div className="flex items-center gap-6 text-xs">
          <div>
            <span className="text-slate-500 dark:text-slate-400">Pallets Today </span>
            <span className="font-mono-num font-semibold text-slate-900 dark:text-slate-100">
              {sim.totalPalletsToday.toLocaleString()}
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400">Turns Completed </span>
            <span className="font-mono-num font-semibold text-slate-900 dark:text-slate-100">
              {sim.trucksTurnedToday}
            </span>
          </div>
        </div>
      </div>

      <div className="custom-scroll flex-1 overflow-y-auto p-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Live Pallet Throughput Area Chart */}
          <div className="rounded-xl border border-slate-900/10 bg-white/65 p-5 dark:border-white/10 dark:bg-slate-900/45">
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Pallet Throughput
              </h2>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Live rolling window
              </span>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={sim.throughputHistory} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="palletGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0284c7" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#0284c7" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="timeLabel" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area
                    type="monotone"
                    dataKey="pallets"
                    name="Pallets"
                    stroke="#0284c7"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#palletGrad)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Dock Utilization Bar Chart */}
          <div className="rounded-xl border border-slate-900/10 bg-white/65 p-5 dark:border-white/10 dark:bg-slate-900/45">
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Dock Bay Utilization
              </h2>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                % occupied capacity
              </span>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dockChartData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar
                    dataKey="utilization"
                    name="Utilization %"
                    fill="#f59e0b"
                    radius={[6, 6, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Live Operational Event Stream */}
        <div className="mt-6 rounded-xl border border-slate-900/10 bg-white/65 p-5 dark:border-white/10 dark:bg-slate-900/45">
          <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Recent Yard Activity
          </h2>
          <div className="divide-y divide-slate-900/5 dark:divide-white/5">
            {sim.events.slice(0, 10).map((evt) => (
              <div
                key={evt.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
              >
                <div className="flex min-w-0 items-baseline gap-3">
                  <span className="font-mono-num shrink-0 text-[11px] text-slate-500 dark:text-slate-400">
                    {evt.timestamp}
                  </span>
                  <div className="min-w-0">
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {evt.title}
                    </span>
                    <span className="ml-2 text-slate-500 dark:text-slate-400">{evt.detail}</span>
                  </div>
                </div>
                {evt.entityType && evt.entityId && (
                  <button
                    type="button"
                    onClick={() => onInspectIn3D({ type: evt.entityType!, id: evt.entityId! })}
                    className="shrink-0 text-xs font-medium text-sky-600 hover:underline dark:text-sky-400"
                  >
                    Inspect
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
