'use client';
import type { Map as LeafletMap } from 'leaflet';
import { Plus, Minus, Layers } from 'lucide-react';

export default function MapZoomControls({ map }: { map: LeafletMap }) {
  const btn =
    'flex h-9 w-9 items-center justify-center bg-surface hover:bg-slate-50 text-ink-muted transition-colors';

  return (
    <div className="absolute left-4 top-4 flex flex-col rounded-xl overflow-hidden shadow-md border border-slate-200 divide-y divide-slate-200 pointer-events-auto">
      <button type="button" className={btn} onClick={() => map.zoomIn()} aria-label="Zoom in">
        <Plus size={18} />
      </button>
      <button type="button" className={btn} onClick={() => map.zoomOut()} aria-label="Zoom out">
        <Minus size={18} />
      </button>
      <button type="button" className={btn} title="Coming soon" aria-label="Layers">
        <Layers size={18} />
      </button>
    </div>
  );
}
