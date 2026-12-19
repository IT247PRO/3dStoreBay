import React from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { CameraPreset } from '../simulation/types';

interface ControlDockProps {
  paused: boolean;
  speed: number;
  cameraPreset: CameraPreset;
  collapsed: boolean;
  onTogglePaused: () => void;
  onSetSpeed: (speed: number) => void;
  onSelectCamera: (preset: CameraPreset) => void;
  onAddTruck: () => void;
  onReset: () => void;
  onToggleCollapsed: () => void;
}

const SPEED_OPTIONS = [0.5, 1, 2, 4];

const CAMERA_OPTIONS: { id: CameraPreset; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'docks', label: 'Dock Line' },
  { id: 'gate', label: 'Gatehouse' },
  { id: 'top', label: 'Top-Down' },
  { id: 'isometric', label: 'West Iso' },
];

export const ControlDock: React.FC<ControlDockProps> = ({
  paused,
  speed,
  cameraPreset,
  collapsed,
  onTogglePaused,
  onSetSpeed,
  onSelectCamera,
  onAddTruck,
  onReset,
  onToggleCollapsed,
}) => {
  return (
    <div className="pointer-events-none fixed bottom-4 left-1/2 z-20 flex w-full max-w-[min(980px,95vw)] -translate-x-1/2 flex-col items-center">
      {/* Collapse/Expand Drawer Toggle */}
      <button
        type="button"
        onClick={onToggleCollapsed}
        className="glass-surface pointer-events-auto mb-1.5 flex items-center gap-1.5 rounded-t-xl rounded-b-lg px-3 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:text-slate-300 dark:hover:text-white"
      >
        {collapsed ? (
          <>
            <ChevronUp className="h-3.5 w-3.5" />
            <span>Show Controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="h-3.5 w-3.5" />
            <span>Hide Controls</span>
          </>
        )}
      </button>

      {/* Main horizontal dock */}
      <div
        className={`glass-surface pointer-events-auto flex w-auto max-w-full flex-wrap items-center justify-center gap-3 rounded-2xl px-3.5 py-2 transition-all duration-200 ${
          collapsed ? 'pointer-events-none translate-y-24 opacity-0' : 'translate-y-0 opacity-100'
        }`}
      >
        {/* Play / Pause */}
        <button
          type="button"
          onClick={onTogglePaused}
          className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
        >
          {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          <span>{paused ? 'Resume' : 'Pause'}</span>
        </button>

        {/* Speed Selector */}
        <div className="flex shrink-0 items-center gap-0.5 rounded-lg bg-slate-900/5 p-0.5 dark:bg-white/5">
          {SPEED_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => onSetSpeed(opt)}
              className={`font-mono-num shrink-0 whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                speed === opt
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {opt}×
            </button>
          ))}
        </div>

        <span className="hidden h-5 w-px bg-slate-900/10 sm:block dark:bg-white/10" aria-hidden="true" />

        {/* Camera Presets */}
        <div className="flex shrink-0 items-center gap-1">
          <Camera className="mr-0.5 hidden h-3.5 w-3.5 text-slate-400 sm:block" aria-hidden="true" />
          <div className="flex items-center gap-0.5 overflow-x-auto">
            {CAMERA_OPTIONS.map((cam) => (
              <button
                key={cam.id}
                type="button"
                onClick={() => onSelectCamera(cam.id)}
                className={`shrink-0 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  cameraPreset === cam.id
                    ? 'bg-sky-600/15 text-sky-700 dark:bg-sky-400/20 dark:text-sky-300'
                    : 'text-slate-600 hover:bg-slate-900/5 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white'
                }`}
              >
                {cam.label}
              </button>
            ))}
          </div>
        </div>

        <span className="hidden h-5 w-px bg-slate-900/10 sm:block dark:bg-white/10" aria-hidden="true" />

        {/* Dispatch new truck + Reset */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onAddTruck}
            className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-900/10 bg-white/70 px-2.5 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:border-white/10 dark:bg-white/10 dark:text-slate-100 dark:hover:bg-white/15"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Truck</span>
          </button>

          <button
            type="button"
            onClick={onReset}
            title="Reset yard simulation"
            aria-label="Reset yard simulation"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-900/10 text-slate-600 transition-colors hover:bg-slate-900/5 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
