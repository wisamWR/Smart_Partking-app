'use client';

import { useState } from 'react';
import { Filter } from 'lucide-react';
import { Zone } from '@/types/parking';
import ViewToggle, { ViewMode } from '@/components/user/ViewToggle';
import Legend from '@/components/user/Legend';
import SchematicView from '@/components/user/SchematicView';
import AnimatedView from '@/components/user/AnimatedView';

interface ParkingPanelProps {
  zone: Zone;
}

export default function ParkingPanel({ zone }: ParkingPanelProps) {
  const [mode, setMode] = useState<ViewMode>('schematic');

  return (
    <div className="bg-surface rounded-2xl border border-slate-200 p-5 md:p-6 shadow-sm">
      {/* Header row */}
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        {/* LEFT: title + subtitle */}
        <div>
          <h2 className="text-lg font-bold text-ink">
            {zone.name}: {zone.block}
          </h2>
          <p className="text-sm text-ink-muted">Real-time floor visualization</p>
        </div>

        {/* RIGHT: toggle + filter button */}
        <div className="flex items-center gap-3">
          <ViewToggle mode={mode} onChange={setMode} />
          <button
            type="button"
            title="Coming soon"
            className="inline-flex items-center gap-2 rounded-lg bg-brand-navy text-white text-xs font-semibold px-3 py-2 hover:bg-brand-navy-deep transition-colors"
          >
            <Filter size={14} />
            Filter Views
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-5">
        <Legend />
      </div>

      {/* Visualization body */}
      <div className="mt-4">
        {mode === 'schematic' ? (
          <SchematicView zone={zone} />
        ) : (
          <AnimatedView zone={zone} />
        )}
      </div>
    </div>
  );
}
