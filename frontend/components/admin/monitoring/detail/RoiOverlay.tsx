import type { Slot } from '@/types/parking';

interface RoiOverlayProps {
  slots: Slot[];
  imageSrc: string;
  online: boolean;
}

// Draws the ROI polygons (normalized 0-1) over the parking photo, colored by
// slot status. Mirrors the Streamlit detection overlay.
export default function RoiOverlay({ slots, imageSrc, online }: RoiOverlayProps) {
  const roiSlots = slots.filter((s) => s.roi_polygon && s.roi_polygon.length >= 3);
  return (
    <div className="rounded-2xl bg-surface p-3 shadow-sm border border-slate-200">
      <div className="relative aspect-video rounded-xl overflow-hidden bg-slate-900">
        <img
          src={imageSrc}
          alt="Parking camera frame"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <span
          className={`absolute left-3 top-3 z-10 inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold text-white ${online ? 'bg-red-500' : 'bg-slate-500'}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" /> {online ? 'LIVE' : 'OFFLINE'}
        </span>

        <svg
          viewBox="0 0 1 1"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
        >
          {roiSlots.map((s) => {
            const occupied = s.status === 'occupied';
            const pts = s.roi_polygon!.map((p) => `${p.x},${p.y}`).join(' ');
            const cx = s.roi_polygon!.reduce((a, p) => a + p.x, 0) / s.roi_polygon!.length;
            const cy = s.roi_polygon!.reduce((a, p) => a + p.y, 0) / s.roi_polygon!.length;
            const stroke = occupied ? '#f43f5e' : '#10b981';
            const fill = occupied ? 'rgba(244,63,94,0.35)' : 'rgba(16,185,129,0.30)';
            return (
              <g key={s.id}>
                <polygon points={pts} fill={fill} stroke={stroke} strokeWidth={0.004} />
                <text
                  x={cx}
                  y={cy}
                  fill="#ffffff"
                  fontSize={0.022}
                  fontWeight="700"
                  textAnchor="middle"
                  dominantBaseline="central"
                  style={{ paintOrder: 'stroke', stroke: 'rgba(0,0,0,0.6)', strokeWidth: 0.006 }}
                >
                  {s.id}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-2 pt-3 pb-1 text-[11px] font-semibold text-ink-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: '#10b981' }} /> Empty
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: '#f43f5e' }} /> Occupied
        </span>
        <span className="ml-auto">{roiSlots.length} ROI slots</span>
      </div>
    </div>
  );
}
