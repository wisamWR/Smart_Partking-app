'use client';
import { useZones } from '@/lib/zone-context';
import { summarize } from '@/lib/zones';
import CampusSidebar from '@/components/user/CampusSidebar';
import SummaryRow from '@/components/user/SummaryRow';
import ParkingPanel from '@/components/user/ParkingPanel';

export default function DashboardPage() {
  const { activeZone } = useZones();
  const summary = summarize(activeZone);

  return (
    <div className="flex flex-1">
      <aside
        aria-label="Campus zones"
        className="w-72 shrink-0 border-r border-slate-200 bg-sidebar hidden md:block"
      >
        <CampusSidebar />
      </aside>
      <div className="flex-1 p-6 md:p-8 flex flex-col gap-6">
        <SummaryRow summary={summary} />
        <ParkingPanel zone={activeZone} />
      </div>
    </div>
  );
}
