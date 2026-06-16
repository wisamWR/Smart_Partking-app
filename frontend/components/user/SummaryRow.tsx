import { CheckCircle2, Car, TrendingUp } from 'lucide-react';
import SummaryCard from '@/components/user/SummaryCard';
import { demandLevel } from '@/lib/zones';
import { ZoneSummary } from '@/types/parking';

interface SummaryRowProps {
  summary: ZoneSummary;
}

export default function SummaryRow({ summary }: SummaryRowProps) {
  const level = demandLevel(summary.occupancyRate);

  const badgeText =
    level === 'low' ? 'LOW DEMAND' : level === 'moderate' ? 'MODERATE' : 'HIGH DEMAND';

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
      {/* Card 1: Available Slots */}
      <SummaryCard
        label="AVAILABLE SLOTS"
        value={String(summary.available)}
        unit={`/ ${summary.capacity} total`}
        icon={<CheckCircle2 size={18} />}
        barColor="navy"
        barPercent={summary.capacity > 0 ? (summary.available / summary.capacity) * 100 : 0}
      />

      {/* Card 2: Occupied */}
      <SummaryCard
        label="OCCUPIED"
        value={String(summary.occupied)}
        unit="active sessions"
        icon={<Car size={18} />}
        barColor="gray"
        barPercent={summary.capacity > 0 ? (summary.occupied / summary.capacity) * 100 : 0}
      />

      {/* Card 3: Occupancy Rate */}
      <SummaryCard
        label="OCCUPANCY RATE"
        value={`${summary.occupancyRate}%`}
        icon={<TrendingUp size={18} />}
        barColor="gold"
        barPercent={summary.occupancyRate}
        badge={{ text: badgeText, tone: level }}
      />
    </div>
  );
}
