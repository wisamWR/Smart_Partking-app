'use client';
import { ChevronRight } from 'lucide-react';
import { AvailabilityLevel } from '@/types/parking';
import { AVAILABILITY_STYLES } from '@/lib/zones';

interface OffscreenArrowProps {
  x: number;
  y: number;
  angleDeg: number;
  level: AvailabilityLevel;
  label: string;
  onClick: () => void;
}

export default function OffscreenArrow({ x, y, angleDeg, level, label, onClick }: OffscreenArrowProps) {
  const s = AVAILABILITY_STYLES[level];
  return (
    <button
      type="button"
      aria-label={`Pan to ${label}`}
      onClick={onClick}
      onMouseDown={(e) => e.stopPropagation()}
      className="absolute pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full bg-surface shadow-md border border-slate-200 hover:scale-110 transition-transform"
      style={{ left: x, top: y, transform: 'translate(-50%, -50%)' }}
    >
      <ChevronRight size={18} className={s.text} style={{ transform: `rotate(${angleDeg}deg)` }} />
    </button>
  );
}
