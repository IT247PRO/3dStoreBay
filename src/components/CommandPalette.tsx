import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CornerDownLeft,
  Forklift as ForkliftIcon,
  Plus,
  Search,
  Truck,
  Warehouse,
  X,
} from 'lucide-react';
import { CameraPreset, SelectedEntity, SimulationState, ViewTab } from '../simulation/types';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  sim: SimulationState;
  onSelectEntity: (entity: SelectedEntity, focus?: boolean) => void;
  onSwitchTab: (tab: ViewTab) => void;
  onSetCamera: (preset: CameraPreset) => void;
  onOpenNewTruck: () => void;
  onToggleTheme: () => void;
  onTogglePaused: () => void;
}

interface CommandItem {
  id: string;
  group: string;
  label: string;
  meta: string;
  icon: React.ReactNode;
  action: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  sim,
  onSelectEntity,
  onSwitchTab,
  onSetCamera,
  onOpenNewTruck,
  onToggleTheme,
  onTogglePaused,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const items = useMemo<CommandItem[]>(() => {
    const list: CommandItem[] = [
      {
        id: 'act-add-truck',
        group: 'Actions',
        label: 'Dispatch New Inbound / Outbound Truck',
        meta: 'Add live shipment to yard',
        icon: <Plus className="h-4 w-4" />,
        action: () => onOpenNewTruck(),
      },
      {
        id: 'act-pause',
        group: 'Actions',
        label: sim.paused ? 'Resume Simulation' : 'Pause Simulation',
        meta: `Currently ${sim.speed}× speed`,
        icon: <Camera className="h-4 w-4" />,
        action: () => onTogglePaused(),
      },
      {
        id: 'act-theme',
        group: 'Actions',
        label: 'Toggle Daylight / Night Operations Theme',
        meta: 'Switches 3D sky, fog, and yard floodlights',
        icon: <Camera className="h-4 w-4" />,
        action: () => onToggleTheme(),
      },
      {
        id: 'cam-overview',
        group: 'Camera Presets',
        label: 'Yard Overview Camera',
        meta: '3/4 establishing shot',
        icon: <Camera className="h-4 w-4" />,
        action: () => {
          onSwitchTab('overview');
          onSetCamera('overview');
        },
      },
      {
        id: 'cam-docks',
        group: 'Camera Presets',
        label: 'Dock Line Close-Up',
        meta: 'Apron bays 01–08',
        icon: <Camera className="h-4 w-4" />,
        action: () => {
          onSwitchTab('overview');
          onSetCamera('docks');
        },
      },
      {
        id: 'cam-gate',
        group: 'Camera Presets',
        label: 'Gatehouse & Entrance Lane',
        meta: 'East perimeter barrier',
        icon: <Camera className="h-4 w-4" />,
        action: () => {
          onSwitchTab('overview');
          onSetCamera('gate');
        },
      },
      {
        id: 'cam-top',
        group: 'Camera Presets',
        label: 'Top-Down Tactical View',
        meta: 'Overhead yard layout',
        icon: <Camera className="h-4 w-4" />,
        action: () => {
          onSwitchTab('overview');
          onSetCamera('top');
        },
      },
    ];

    sim.docks.forEach((d) => {
      list.push({
        id: d.id,
        group: 'Docks',
        label: `${d.label} · ${d.specialty}`,
        meta: d.status,
        icon: <Warehouse className="h-4 w-4" />,
        action: () => {
          onSwitchTab('overview');
          onSelectEntity({ type: 'dock', id: d.id }, true);
        },
      });
    });

    sim.trucks.forEach((t) => {
      list.push({
        id: t.id,
        group: 'Trucks',
        label: `${t.code} · ${t.carrier}`,
        meta: `${t.phase} · ${t.cargoType}`,
        icon: <Truck className="h-4 w-4" />,
        action: () => {
          onSwitchTab('overview');
          onSelectEntity({ type: 'truck', id: t.id }, true);
        },
      });
    });

    sim.forklifts.forEach((f) => {
      list.push({
        id: f.id,
        group: 'Forklifts',
        label: `${f.code} · ${f.operator}`,
        meta: `${Math.round(f.batteryPct)}% battery · ${f.status.replace(/_/g, ' ')}`,
        icon: <ForkliftIcon className="h-4 w-4" />,
        action: () => {
          onSwitchTab('overview');
          onSelectEntity({ type: 'forklift', id: f.id }, true);
        },
      });
    });

    return list;
  }, [sim, onSelectEntity, onSwitchTab, onSetCamera, onOpenNewTruck, onToggleTheme, onTogglePaused]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 14);
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.meta.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q),
    );
  }, [items, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => Math.min(filtered.length - 1, prev + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => Math.max(0, prev - 1));
      } else if (e.key === 'Enter' && filtered[activeIndex]) {
        e.preventDefault();
        filtered[activeIndex].action();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, filtered, activeIndex, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/35 px-4 pt-24"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div
        className="glass-surface-strong w-full max-w-xl overflow-hidden rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-900/10 px-4 py-3 dark:border-white/10">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search trucks, docks, forklifts, camera views..."
            className="flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-900/5 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="custom-scroll max-h-80 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No matching yard assets or commands for “{query}”.
            </div>
          ) : (
            filtered.map((item, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    item.action();
                    onClose();
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                    isSelected
                      ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                      : 'text-slate-800 hover:bg-slate-900/5 dark:text-slate-200 dark:hover:bg-white/5'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className={isSelected ? 'opacity-95' : 'text-slate-400'}>{item.icon}</span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">{item.label}</div>
                      <div
                        className={`truncate text-xs ${
                          isSelected ? 'opacity-85' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {item.group} · {item.meta}
                      </div>
                    </div>
                  </div>
                  {isSelected && <CornerDownLeft className="h-3.5 w-3.5 shrink-0 opacity-85" />}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
