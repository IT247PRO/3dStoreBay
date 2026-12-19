/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Stowbay — Live 3D Warehouse Yard Operations Dashboard
 * Visual & UX reference: https://codexrui.com/components/advanced-dashboard-v2
 */

import React, { useCallback, useEffect, useState } from 'react';
import { AddTruckModal } from './components/AddTruckModal';
import { CommandPalette } from './components/CommandPalette';
import { ControlDock } from './components/ControlDock';
import { InspectorDrawer } from './components/InspectorDrawer';
import { KpiStrip } from './components/KpiStrip';
import { MobileTabBar, TopBar } from './components/TopBar';
import { AnalyticsView } from './components/views/AnalyticsView';
import { DocksYardView } from './components/views/DocksYardView';
import { FleetView } from './components/views/FleetView';
import { QueueView } from './components/views/QueueView';
import { useYardSimulation } from './simulation/useYardSimulation';
import { CameraPreset, NewTruckPayload, SelectedEntity, ViewTab } from './simulation/types';
import { WarehouseScene3D } from './three/WarehouseScene3D';

export default function App() {
  const {
    simRef,
    snapshot,
    togglePaused,
    setSpeed,
    assignTruck,
    dispatchTruck,
    releaseTruck,
    clearDelay,
    cyclePriority,
    toggleMaintenance,
    assignForklift,
    chargeForklift,
    spawnTruck,
    resetSimulation,
  } = useYardSimulation();

  const [activeTab, setActiveTab] = useState<ViewTab>('overview');
  const [darkMode, setDarkMode] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');
  const [cameraTrigger, setCameraTrigger] = useState(0);
  const [controlsCollapsed, setControlsCollapsed] = useState(false);
  const [selected, setSelected] = useState<SelectedEntity>(null);
  const [focusRequest, setFocusRequest] = useState<{
    entity: SelectedEntity;
    nonce: number;
  } | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [newTruckOpen, setNewTruckOpen] = useState(false);

  // Keep <html class="dark"> in sync for Tailwind v4 @custom-variant dark
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [darkMode]);

  // Global keyboard shortcuts: Cmd/Ctrl+K for Command Palette, H to toggle bottom controls, Esc to close inspector
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
        return;
      }
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key.toLowerCase() === 'h' && !e.metaKey && !e.ctrlKey) {
        setControlsCollapsed((prev) => !prev);
      } else if (e.key === 'Escape' && !searchOpen && !newTruckOpen) {
        setSelected(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchOpen, newTruckOpen]);

  const handleSelectCamera = useCallback((preset: CameraPreset) => {
    setCameraPreset(preset);
    setCameraTrigger((n) => n + 1);
  }, []);

  const handleFocusEntity = useCallback((entity: SelectedEntity) => {
    if (!entity) return;
    setSelected(entity);
    setFocusRequest((prev) => ({ entity, nonce: (prev?.nonce ?? 0) + 1 }));
  }, []);

  const handleInspectIn3D = useCallback((entity: SelectedEntity) => {
    if (!entity) return;
    setActiveTab('overview');
    setSelected(entity);
    setFocusRequest((prev) => ({ entity, nonce: (prev?.nonce ?? 0) + 1 }));
  }, []);

  const handleSelectEntity = useCallback((entity: SelectedEntity, focus = false) => {
    setSelected(entity);
    if (focus && entity) {
      setFocusRequest((prev) => ({ entity, nonce: (prev?.nonce ?? 0) + 1 }));
    }
  }, []);

  const handleSpawnTruck = useCallback(
    (payload: NewTruckPayload) => {
      const created = spawnTruck(payload);
      setActiveTab('overview');
      setSelected({ type: 'truck', id: created.id });
    },
    [spawnTruck],
  );

  // Clear selection gracefully if selected truck departed & was removed
  useEffect(() => {
    if (!selected) return;
    if (selected.type === 'truck' && !snapshot.trucks.some((t) => t.id === selected.id)) {
      setSelected(null);
    }
  }, [snapshot.trucks, selected]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-200 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Full-viewport interactive 3D warehouse yard */}
      <div className="fixed inset-0 z-0">
        <WarehouseScene3D
          simRef={simRef}
          darkMode={darkMode}
          cameraPreset={cameraPreset}
          cameraTrigger={cameraTrigger}
          selected={selected}
          focusRequest={focusRequest}
          onSelect={(entity) => setSelected(entity)}
        />
      </div>

      {/* Layered DOM HUD & views */}
      <div className="pointer-events-none relative z-10 flex h-full w-full flex-col gap-3 p-3 sm:p-4">
        <TopBar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          darkMode={darkMode}
          onToggleTheme={() => setDarkMode((d) => !d)}
          onOpenSearch={() => setSearchOpen(true)}
        />

        <MobileTabBar activeTab={activeTab} onSelectTab={setActiveTab} />

        {activeTab === 'overview' ? (
          <div className="flex min-h-0 flex-1 items-start justify-between gap-4">
            {/* Left edge: compact reactive KPI strip + quiet legend */}
            <div className="flex max-w-full flex-col items-start gap-2">
              <KpiStrip
                sim={snapshot}
                onJumpDocks={() => setActiveTab('docks')}
                onJumpFleet={() => setActiveTab('fleet')}
                onJumpQueue={() => setActiveTab('queue')}
              />

              <div className="glass-surface pointer-events-none hidden flex-wrap items-center gap-x-3 gap-y-1 rounded-xl px-3.5 py-1.5 text-[11px] text-slate-600 lg:flex dark:text-slate-300">
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-2 w-2 rounded-sm bg-emerald-500" aria-hidden="true" />
                  Available
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-2 w-2 rounded-sm bg-sky-500" aria-hidden="true" />
                  Assigned
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-2 w-2 rounded-sm bg-amber-500" aria-hidden="true" />
                  Loading / Unloading
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-2 w-2 rounded-sm bg-rose-500" aria-hidden="true" />
                  Delayed
                </span>
                <span aria-hidden="true" className="text-slate-400">·</span>
                <span className="text-slate-500 dark:text-slate-400">Click any asset to inspect</span>
              </div>
            </div>

            {/* Right edge: contextual inspector drawer (only visible when entity selected) */}
            {selected && (
              <InspectorDrawer
                selected={selected}
                sim={snapshot}
                onClose={() => setSelected(null)}
                onFocus={handleFocusEntity}
                onSelectEntity={(ent) => handleSelectEntity(ent, false)}
                onAssignTruck={assignTruck}
                onDispatchTruck={dispatchTruck}
                onReleaseTruck={releaseTruck}
                onClearDelay={clearDelay}
                onCyclePriority={cyclePriority}
                onToggleMaintenance={toggleMaintenance}
                onAssignForklift={assignForklift}
                onChargeForklift={chargeForklift}
              />
            )}
          </div>
        ) : (
          <div className="mx-auto flex w-full max-w-[1360px] flex-1 items-start overflow-hidden pt-1">
            {activeTab === 'docks' && (
              <DocksYardView
                sim={snapshot}
                onInspectIn3D={handleInspectIn3D}
                onAssignTruck={assignTruck}
                onToggleMaintenance={toggleMaintenance}
              />
            )}
            {activeTab === 'fleet' && (
              <FleetView
                sim={snapshot}
                onInspectIn3D={handleInspectIn3D}
                onAssignForklift={assignForklift}
                onChargeForklift={chargeForklift}
              />
            )}
            {activeTab === 'queue' && (
              <QueueView
                sim={snapshot}
                onInspectIn3D={handleInspectIn3D}
                onDispatchTruck={dispatchTruck}
                onCyclePriority={cyclePriority}
                onClearDelay={clearDelay}
                onOpenNewTruck={() => setNewTruckOpen(true)}
              />
            )}
            {activeTab === 'analytics' && (
              <AnalyticsView
                sim={snapshot}
                darkMode={darkMode}
                onInspectIn3D={handleInspectIn3D}
              />
            )}
          </div>
        )}
      </div>

      {/* Collapsible bottom-center 3D control dock on Overview */}
      {activeTab === 'overview' && (
        <ControlDock
          paused={snapshot.paused}
          speed={snapshot.speed}
          cameraPreset={cameraPreset}
          collapsed={controlsCollapsed}
          onTogglePaused={togglePaused}
          onSetSpeed={setSpeed}
          onSelectCamera={handleSelectCamera}
          onAddTruck={() => setNewTruckOpen(true)}
          onReset={resetSimulation}
          onToggleCollapsed={() => setControlsCollapsed((c) => !c)}
        />
      )}

      {/* Command Palette (Cmd/Ctrl+K) */}
      <CommandPalette
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        sim={snapshot}
        onSelectEntity={handleSelectEntity}
        onSwitchTab={setActiveTab}
        onSetCamera={handleSelectCamera}
        onOpenNewTruck={() => setNewTruckOpen(true)}
        onToggleTheme={() => setDarkMode((d) => !d)}
        onTogglePaused={togglePaused}
      />

      {/* Add Truck / Shipment Modal */}
      <AddTruckModal
        open={newTruckOpen}
        docks={snapshot.docks}
        onClose={() => setNewTruckOpen(false)}
        onSubmit={handleSpawnTruck}
      />
    </div>
  );
}
