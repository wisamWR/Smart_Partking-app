'use client';
import dynamic from 'next/dynamic';

// Leaflet must render client-side only.
const MapView = dynamic(() => import('@/components/user/map/MapView'), { ssr: false });

export default function MapPage() {
  return (
    <div className="relative isolate flex-1 w-full overflow-hidden min-h-[600px]">
      <MapView />
    </div>
  );
}
