'use client';
import TabBar from '@/components/TabBar';
import { USER_NAV } from './nav';

export default function UserTabBar() {
  return <TabBar items={USER_NAV} label="Menu utama" className="md:hidden" />;
}
