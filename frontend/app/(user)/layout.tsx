import { ZoneProvider } from '@/lib/zone-context';
import { fetchZones } from '@/lib/api';
import type { Zone } from '@/types/parking';
import UserTopNav from '@/components/user/UserTopNav';
import UserFooter from '@/components/user/UserFooter';

export const dynamic = 'force-dynamic';

export default async function UserLayout({ children }: { children: React.ReactNode }) {
  const api = await fetchZones();
  const zones: Zone[] = api.map((z) => ({
    id: z.id,
    name: z.name,
    icon: z.icon ?? 'gate',
    block: z.block ?? '',
    capacity: z.capacity,
    slots: z.slots,
    lat: z.lat ?? undefined,
    lng: z.lng ?? undefined,
    online: z.online,
    subArea: z.sub_area ?? undefined,
    openCount: z.summary.available,
  }));

  return (
    <ZoneProvider zones={zones}>
      <div className="min-h-screen flex flex-col bg-page text-ink">
        <UserTopNav />
        <main className="flex-1 flex flex-col">{children}</main>
        <UserFooter />
      </div>
    </ZoneProvider>
  );
}
