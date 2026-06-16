import { DoorOpen, Building2, Cpu, Cog, BookOpen, LucideIcon, LucideProps } from 'lucide-react';

// Maps a Zone.icon key to a lucide icon component. Shared by CampusSidebar,
// the map cards, and the Zones panel.
const ZONE_ICONS: Record<string, LucideIcon> = {
  gate: DoorOpen,
  building: Building2,
  cpu: Cpu,
  cog: Cog,
  book: BookOpen,
};

// Static component so consumers never "create a component during render"
// (which the react-hooks lint rule forbids). Look up the icon by key, render it.
export function ZoneIcon({ iconKey, ...props }: { iconKey: string } & LucideProps) {
  const Icon = ZONE_ICONS[iconKey] ?? DoorOpen;
  return <Icon {...props} />;
}
