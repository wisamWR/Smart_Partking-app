import { Camera, CarFront, ChartColumn, FlaskConical, House } from 'lucide-react';
import type { NavItem } from '@/components/TabBar';

/** `longLabel` is for the sidebar. The tab bar on phones has room for one short word. */
export const ADMIN_NAV: (NavItem & { longLabel?: string })[] = [
  { href: '/admin/dashboard', label: 'Ringkasan', icon: House },
  { href: '/admin/monitoring', label: 'Kamera', longLabel: 'Kamera langsung', icon: Camera },
  { href: '/admin/reports', label: 'Laporan', icon: ChartColumn },
  { href: '/admin/testing', label: 'Uji model', icon: FlaskConical },
  { href: '/admin/slots', label: 'Slot', longLabel: 'Kelola slot', icon: CarFront },
];
