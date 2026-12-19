import React, { useState } from 'react';
import { X } from 'lucide-react';
import { CARGO_TYPES, CARRIER_CATALOG } from '../simulation/initialData';
import { Dock, NewTruckPayload, TruckDirection, TruckPriority } from '../simulation/types';

interface AddTruckModalProps {
  open: boolean;
  docks: Dock[];
  onClose: () => void;
  onSubmit: (payload: NewTruckPayload) => void;
}

export const AddTruckModal: React.FC<AddTruckModalProps> = ({
  open,
  docks,
  onClose,
  onSubmit,
}) => {
  const availableDocks = docks.filter((d) => d.status === 'available' && !d.assignedTruckId);

  const [carrier, setCarrier] = useState(CARRIER_CATALOG[0].name);
  const [direction, setDirection] = useState<TruckDirection>('inbound');
  const [cargoType, setCargoType] = useState(CARGO_TYPES[0]);
  const [totalPallets, setTotalPallets] = useState(22);
  const [priority, setPriority] = useState<TruckPriority>('standard');
  const [assignDockId, setAssignDockId] = useState<string>('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      carrier,
      direction,
      cargoType,
      totalPallets,
      priority,
      assignDockId: assignDockId || null,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Dispatch new truck"
    >
      <div
        className="glass-surface-strong w-full max-w-md rounded-2xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Add Yard Shipment
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Route directly to an open dock or stage in the yard queue.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-900/5 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Carrier</span>
              <select
                value={carrier}
                onChange={(e) => setCarrier(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-900/15 bg-white px-3 py-2 text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-white/15 dark:bg-slate-900 dark:text-slate-100"
              >
                {CARRIER_CATALOG.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Direction</span>
              <select
                value={direction}
                onChange={(e) => setDirection(e.target.value as TruckDirection)}
                className="mt-1 w-full rounded-lg border border-slate-900/15 bg-white px-3 py-2 text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-white/15 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="inbound">Inbound (Unload)</option>
                <option value="outbound">Outbound (Load)</option>
              </select>
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Cargo Type</span>
            <select
              value={cargoType}
              onChange={(e) => setCargoType(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-900/15 bg-white px-3 py-2 text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-white/15 dark:bg-slate-900 dark:text-slate-100"
            >
              {CARGO_TYPES.map((ct) => (
                <option key={ct} value={ct}>
                  {ct}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Pallets ({totalPallets})
              </span>
              <input
                type="range"
                min={8}
                max={34}
                step={2}
                value={totalPallets}
                onChange={(e) => setTotalPallets(Number(e.target.value))}
                className="mt-2.5 w-full accent-sky-600"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Priority</span>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TruckPriority)}
                className="mt-1 w-full rounded-lg border border-slate-900/15 bg-white px-3 py-2 text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-white/15 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="standard">Standard</option>
                <option value="priority">Priority</option>
                <option value="urgent">Urgent</option>
              </select>
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Initial Assignment
            </span>
            <select
              value={assignDockId}
              onChange={(e) => setAssignDockId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-900/15 bg-white px-3 py-2 text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-white/15 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="">Stage in Yard Queue</option>
              {availableDocks.map((d) => (
                <option key={d.id} value={d.id}>
                  Route directly to {d.label} ({d.specialty})
                </option>
              ))}
            </select>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-900/10 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-900/5 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              Dispatch Shipment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
