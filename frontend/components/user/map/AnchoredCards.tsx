'use client';
import { useEffect, useState } from 'react';
import type { Map as LeafletMap } from 'leaflet';
import { Zone, AvailabilityLevel } from '@/types/parking';
import { useZones } from '@/lib/zone-context';
import { availabilityLevel } from '@/lib/zones';
import ParkingLocationCard from './ParkingLocationCard';
import OffscreenArrow from './OffscreenArrow';

const EDGE_PAD = 32; // px inset for off-screen arrows

interface Placement {
  zone: Zone;
  level: AvailabilityLevel;
  inside: boolean;
  x: number; // card anchor (inside) or arrow position (off-frame)
  y: number;
  angle: number; // arrow rotation (off-frame only)
}

export default function AnchoredCards({ map }: { map: LeafletMap }) {
  const { zones } = useZones();
  // Positions are kept in STATE and recomputed on every map event. This makes the
  // map's (otherwise opaque) movement an explicit reactive input, so the render
  // updates on pan/zoom even under the React Compiler's auto-memoization.
  const [placements, setPlacements] = useState<Placement[]>([]);

  useEffect(() => {
    const update = () => {
      const size = map.getSize();
      const cx = size.x / 2;
      const cy = size.y / 2;

      const next: Placement[] = zones
        .filter((z) => z.lat != null && z.lng != null)
        .map((z) => {
          const lat = z.lat as number;
          const lng = z.lng as number;
          const level = availabilityLevel(z.openCount ?? 0, z.online !== false);
          const pt = map.latLngToContainerPoint([lat, lng]);
          const inside = pt.x >= 0 && pt.x <= size.x && pt.y >= 0 && pt.y <= size.y;

          if (inside) {
            return { zone: z, level, inside: true, x: pt.x, y: pt.y, angle: 0 };
          }

          const dx = pt.x - cx;
          const dy = pt.y - cy;
          const tx = dx !== 0 ? Math.max((EDGE_PAD - cx) / dx, (size.x - EDGE_PAD - cx) / dx) : Infinity;
          const ty = dy !== 0 ? Math.max((EDGE_PAD - cy) / dy, (size.y - EDGE_PAD - cy) / dy) : Infinity;
          const t = Math.min(tx, ty);
          return {
            zone: z,
            level,
            inside: false,
            x: cx + dx * t,
            y: cy + dy * t,
            angle: (Math.atan2(dy, dx) * 180) / Math.PI,
          };
        });

      setPlacements(next);
    };

    map.on('move drag zoom zoomanim viewreset resize moveend zoomend load', update);
    update();
    return () => {
      map.off('move drag zoom zoomanim viewreset resize moveend zoomend load', update);
    };
  }, [map, zones]);

  return (
    <div className="absolute inset-0 pointer-events-none">
      {placements.map((p) =>
        p.inside ? (
          <div
            key={p.zone.id}
            className="absolute pointer-events-auto"
            style={{ left: p.x, top: p.y, transform: 'translate(-50%, -100%)' }}
          >
            <ParkingLocationCard zone={p.zone} level={p.level} />
          </div>
        ) : (
          <OffscreenArrow
            key={p.zone.id}
            x={p.x}
            y={p.y}
            angleDeg={p.angle}
            level={p.level}
            label={p.zone.name}
            onClick={() =>
              map.flyTo([p.zone.lat as number, p.zone.lng as number], Math.max(map.getZoom(), 16))
            }
          />
        ),
      )}
    </div>
  );
}
