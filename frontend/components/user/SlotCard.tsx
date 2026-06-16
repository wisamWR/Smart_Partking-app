import type { ReactNode } from 'react';
import { CheckCircle2, Car, Lock } from 'lucide-react';
import { Slot, SlotStatus } from '@/types/parking';

type StatusConfig = {
  bg: string;
  icon: ReactNode;
};

const STATUS_CONFIG: Record<SlotStatus, StatusConfig> = {
  available: {
    bg: 'bg-brand-navy text-white',
    icon: <CheckCircle2 size={26} strokeWidth={2} />,
  },
  occupied: {
    bg: 'bg-status-occupied text-slate-500',
    icon: <Car size={26} strokeWidth={1.75} />,
  },
  reserved: {
    bg: 'bg-status-reserved text-white',
    icon: <Lock size={26} strokeWidth={2} />,
  },
};

interface SlotCardProps {
  slot: Slot;
}

export default function SlotCard({ slot }: SlotCardProps) {
  const config = STATUS_CONFIG[slot.status];

  return (
    <div
      className={`h-28 w-full rounded-2xl flex items-center justify-center transition-colors ${config.bg}`}
    >
      {config.icon}
    </div>
  );
}
