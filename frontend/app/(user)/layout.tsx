import { ZoneProvider } from '@/lib/zone-context';
import ZONES from '@/lib/mock/zones';
import UserTopNav from '@/components/user/UserTopNav';
import UserFooter from '@/components/user/UserFooter';

export default function UserLayout({ children }: { children: React.ReactNode }) {
  return (
    <ZoneProvider zones={ZONES}>
      <div className="min-h-screen flex flex-col bg-page text-ink">
        <UserTopNav />
        <main className="flex-1 flex flex-col">{children}</main>
        <UserFooter />
      </div>
    </ZoneProvider>
  );
}
