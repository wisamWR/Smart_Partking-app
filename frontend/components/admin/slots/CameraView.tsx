import Image from 'next/image';
import type { ZoneApi } from '@/types/parking';
import type { CameraStatus } from '@/lib/camera-status';

/** Photos of the lots with no lines drawn on them. The outlines come from the backend. */
const PHOTOS: Record<string, { src: string; width: number; height: number }> = {
  'case-1': { src: '/parking/case-1-clean.jpg', width: 716, height: 400 },
};
const CAMERA_FRAME = { width: 640, height: 480 };

/** The camera's picture with the outline it reads for every slot. */
export default function CameraView({
  zone, status, selectedId,
}: { zone: ZoneApi; status: CameraStatus; selectedId?: string }) {
  const photo = PHOTOS[zone.id];
  const { width, height } = photo ?? CAMERA_FRAME;
  const outlined = zone.slots.filter((slot) => slot.roi_polygon?.length);
  if (!photo && outlined.length === 0) return null;

  return (
    <figure className="overflow-hidden rounded-2xl border border-border-subtle bg-surface-card">
      <div className="relative bg-surface-inverse" style={{ aspectRatio: `${width} / ${height}` }}>
        {photo ? (
          <Image
            src={photo.src}
            alt={`Foto kamera ${zone.name}`}
            width={width}
            height={height}
            loading="eager"
            className="size-full"
          />
        ) : (
          <p className="absolute top-3 left-4 text-body-sm text-night-muted">Belum ada foto untuk area ini</p>
        )}
        <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true" className="absolute inset-0 size-full">
          {/* The selected slot is drawn last, on top of its neighbours. */}
          {outlined
            .sort((a, b) => Number(a.id === selectedId) - Number(b.id === selectedId))
            .map(({ id, roi_polygon: points = [] }) => {
              const selected = id === selectedId;
              const middle = (axis: 'x' | 'y') => points.reduce((sum, p) => sum + p[axis], 0) / points.length;
              return (
                <g key={id}>
                  <polygon
                    points={points.map((p) => `${p.x * width},${p.y * height}`).join(' ')}
                    strokeWidth={selected ? 4 : 1.5}
                    strokeLinejoin="round"
                    className={selected ? 'fill-[#2fd4c4]/45 stroke-[#2fd4c4]' : 'fill-brand-900/18 stroke-white'}
                  />
                  <text
                    x={middle('x') * width}
                    y={middle('y') * height}
                    dy={6}
                    textAnchor="middle"
                    paintOrder="stroke"
                    strokeWidth={4}
                    strokeLinejoin="round"
                    fontSize={selected ? 20 : 15}
                    className="fill-white stroke-brand-900 font-mono font-bold"
                  >
                    {id}
                  </text>
                </g>
              );
            })}
        </svg>
      </div>
      <figcaption className="flex flex-wrap justify-between gap-x-4 gap-y-1 px-4 pt-2.5 pb-3 text-body-sm text-ink-muted">
        <span>
          <span className={`font-semibold ${status.live ? 'text-state-available' : 'text-state-warning'}`}>
            {status.title}
          </span>
          {status.live && status.detail && `, ${status.detail}`}
        </span>
        <span>Garis putih: area baca kamera</span>
      </figcaption>
    </figure>
  );
}
