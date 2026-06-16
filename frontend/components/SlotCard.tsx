import React, { useEffect, useState } from 'react';
import { CheckCircle2, Car } from 'lucide-react';
import { SlotStatus } from '../types/parking';

interface SlotCardProps {
  slotId: string;
  status: SlotStatus;
}

export default function SlotCard({ slotId, status }: SlotCardProps) {
  const [isPulsing, setIsPulsing] = useState(false);
  const [prevStatus, setPrevStatus] = useState<SlotStatus>(status);

  // Trigger a visual pulse flash animation when the status changes
  useEffect(() => {
    if (status !== prevStatus) {
      setIsPulsing(true);
      const timer = setTimeout(() => setIsPulsing(false), 1500);
      setPrevStatus(status);
      return () => clearTimeout(timer);
    }
  }, [status, prevStatus]);

  const isAvailable = status === 'available';

  return (
    <div 
      className={`relative h-32 rounded-xl flex flex-col items-center justify-between p-3 border-y border-x-2 border-dashed transition-all duration-500 
        ${isAvailable 
          ? 'bg-emerald-950/20 border-y-slate-800/60 border-x-emerald-500/40 text-emerald-400 hover:bg-emerald-950/30 hover:border-x-emerald-400 hover:shadow-[0_0_20px_rgba(16,185,129,0.2)]' 
          : 'bg-rose-950/20 border-y-slate-800/60 border-x-rose-500/40 text-rose-400 hover:bg-rose-950/30 hover:border-x-rose-400 hover:shadow-[0_0_20px_rgba(244,63,94,0.2)]'
        } 
        ${isPulsing ? 'scale-105 shadow-[0_0_30px_rgba(99,102,241,0.4)] border-indigo-500' : ''}`}
    >
      {/* Top Header - Slot Name */}
      <div className="w-full flex items-center justify-between">
        <span className="text-xs font-bold tracking-wider text-slate-500">SLOT</span>
        <span className={`text-lg font-black tracking-tight ${isAvailable ? 'text-emerald-300' : 'text-rose-300'}`}>
          {slotId}
        </span>
      </div>

      {/* Center Visual Element */}
      <div className="my-2 transition-transform duration-500 hover:scale-110">
        {isAvailable ? (
          <CheckCircle2 className="w-8 h-8 text-emerald-400 drop-shadow-[0_0_8px_rgba(16,185,129,0.5)] animate-pulse" />
        ) : (
          <Car className="w-10 h-10 text-rose-400 drop-shadow-[0_0_8px_rgba(244,63,94,0.5)]" />
        )}
      </div>

      {/* Bottom Status Text */}
      <div className="w-full text-center">
        <span className={`text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full border 
          ${isAvailable 
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' 
            : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
          }`}
        >
          {isAvailable ? 'Kosong' : 'Terisi'}
        </span>
      </div>

      {/* State transition glowing background effect */}
      {isPulsing && (
        <div className="absolute inset-0 rounded-xl bg-indigo-500/10 animate-ping pointer-events-none" />
      )}
    </div>
  );
}
