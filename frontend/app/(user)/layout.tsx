import { ZoneProvider } from '@/lib/zone-context';
import { fetchZones } from '@/lib/api';
import { toZone } from '@/lib/zones';
import UserTopNav from '@/components/user/UserTopNav';
import UserTabBar from '@/components/user/UserTabBar';
import UserFooter from '@/components/user/UserFooter';

export const dynamic = 'force-dynamic';

export default async function UserLayout({ children }: { children: React.ReactNode }) {
  // Without the backend the pages still open, say so, and keep trying.
  const zones = await fetchZones().then((api) => api.map(toZone), () => null);

  return (
    <ZoneProvider zones={zones}>
      <div className="min-h-dvh flex flex-col bg-page text-ink">
        <UserTopNav />
        <main className="flex-1 flex flex-col">{children}</main>
        <UserFooter />
        <UserTabBar />
      </div>
    </ZoneProvider>
  );
}
