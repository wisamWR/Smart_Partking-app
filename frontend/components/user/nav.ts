import { CarFront, Map, MessageSquareText } from 'lucide-react';
import type { NavItem } from '@/components/TabBar';

export const USER_NAV: NavItem[] = [
  { href: '/', label: 'Slot', icon: CarFront },
  { href: '/map', label: 'Peta', icon: Map },
  { href: '/contact', label: 'Kontak', icon: MessageSquareText },
];
