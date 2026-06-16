import { Zone, Slot } from '@/types/parking';
import { carForSlot } from '@/lib/zones';

export default function AnimatedView({ zone }: { zone: Zone }) {
  // Only render car overlays for slots that are occupied AND have coord data
  const occupiedWithCoords = zone.slots.filter(
    (s): s is Slot & { coord: { x: number; y: number } } =>
      s.status === 'occupied' && s.coord !== undefined,
  );

  return (
    // Responsive 16/9 container — overflow hidden so cars at the edges don't bleed
    <div
      data-testid="animated-view"
      className="relative w-full aspect-[16/9] rounded-2xl overflow-hidden bg-page/60 border border-slate-100"
    >
      {/* Base isometric scene */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/parking-scene.svg"
        alt="Isometric parking lot"
        className="absolute inset-0 w-full h-full object-contain"
      />

      {/* Car overlays — one per occupied slot that has a coordinate */}
      {occupiedWithCoords.map((slot) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={slot.id}
          src={carForSlot(slot)}
          alt=""
          aria-hidden="true"
          className="absolute w-[7%] max-w-16 transition-opacity duration-500"
          style={{
            left: `${slot.coord.x}%`,
            top: `${slot.coord.y}%`,
            transform: 'translate(-50%, -50%)',
          }}
        />
      ))}
    </div>
  );
}
