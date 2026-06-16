import React from 'react';
import SlotCard from './SlotCard';
import { ParkingSlot } from '../types/parking';
import { ArrowLeftRight } from 'lucide-react';

interface ParkingGridProps {
  slots: ParkingSlot[];
}

export default function ParkingGrid({ slots }: ParkingGridProps) {
  // Sort slots by slot_id to ensure consistent layout mapping
  const sortedSlots = [...slots].sort((a, b) => a.slot_id.localeCompare(b.slot_id));

  // Split slots into two realistic rows (e.g., A1-A5 and A6-A10)
  const halfLength = Math.ceil(sortedSlots.length / 2);
  const topRowSlots = sortedSlots.slice(0, halfLength);
  const bottomRowSlots = sortedSlots.slice(halfLength);

  return (
    <div className="w-full bg-slate-900/30 backdrop-blur-md border border-slate-800/80 rounded-2xl p-6 shadow-2xl relative overflow-hidden">
      {/* Visual background grids */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.05),transparent_70%)] pointer-events-none" />

      <h3 className="text-lg font-bold text-slate-200 mb-6 flex items-center justify-between">
        <span>Denah Area Parkir (Real-Time Grid)</span>
        <span className="text-xs font-semibold px-3 py-1 bg-slate-800 border border-slate-700/60 rounded-lg text-slate-400">
          ZONA UTAMA
        </span>
      </h3>

      <div className="relative flex flex-col">
        {/* Top Parking Row (A1 - A5) */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 z-10">
          {topRowSlots.map((slot) => (
            <SlotCard key={slot.slot_id} slotId={slot.slot_id} status={slot.status} />
          ))}
        </div>

        {/* Central Asphalt Driving Lane */}
        <div className="relative my-6 h-16 bg-slate-950/80 border-y border-dashed border-slate-800 rounded-xl flex items-center justify-between px-8 text-[11px] font-black text-slate-600 tracking-widest uppercase overflow-hidden shadow-inner select-none">
          {/* Asphalt lane markings */}
          <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 border-t border-dashed border-slate-700/40 w-full" />
          <div className="absolute left-1/4 top-1/2 -translate-y-1/2 w-4 h-4 border-l border-b border-slate-700/40 rotate-45" />
          <div className="absolute right-1/4 top-1/2 -translate-y-1/2 w-4 h-4 border-r border-t border-slate-700/40 rotate-45" />

          <div className="flex items-center gap-2 z-10 text-slate-500 font-bold">
            <span>Jalur Berkendara</span>
          </div>
          <ArrowLeftRight className="w-5 h-5 text-slate-500 z-10" />
          <div className="flex items-center gap-2 z-10 text-slate-500 font-bold">
            <span>Driving Lane</span>
          </div>
        </div>

        {/* Bottom Parking Row (A6 - A10) */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 z-10">
          {bottomRowSlots.map((slot) => (
            <SlotCard key={slot.slot_id} slotId={slot.slot_id} status={slot.status} />
          ))}
        </div>
      </div>

      {/* Grid Legend Footer */}
      <div className="mt-8 pt-4 border-t border-slate-800/80 flex flex-wrap gap-6 text-xs text-slate-400 font-medium">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded bg-emerald-500/10 border-x-2 border-dashed border-emerald-500/40" />
          <span>Status Kosong (Tersedia)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded bg-rose-500/10 border-x-2 border-dashed border-rose-500/40" />
          <span>Status Terisi</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-slate-500">Garis putus-putus menggambarkan batas fisik slot parkir</span>
        </div>
      </div>
    </div>
  );
}
