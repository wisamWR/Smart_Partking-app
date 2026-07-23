"use client";

import { useState, useRef, useCallback } from "react";
import Link from "next/link";
import { VideoOff, ScanLine } from "lucide-react";
import type { Camera, CamTone } from "@/lib/admin-view";
import MjpegStream from "@/components/admin/monitoring/detail/MjpegStream";

const VALUE_TONE: Record<CamTone, string> = {
  navy: "text-brand-navy",
  red: "text-red-500",
  green: "text-green-600",
  gray: "text-ink-faint",
};

export default function CameraCard({ cam }: { cam: Camera }) {
  const offline = cam.status === "offline";
  const hasStream = !!cam.streamUrl;

  const [showToast, setShowToast] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Offline cameras must not open the analysis detail - block nav, flash a notice.
  const handleOfflineClick = useCallback(() => {
    setShowToast(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setShowToast(false), 2800);
  }, []);

  const inner = (
    <>
      {/* Feed thumbnail */}
      <div
        className={`relative aspect-video rounded-lg overflow-hidden ${
          offline
            ? "bg-slate-200"
            : "bg-gradient-to-br from-slate-700 to-slate-900"
        }`}
      >
        {offline ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-slate-500">
            <VideoOff size={20} />
            <span className="text-[10px] font-bold uppercase tracking-wide">
              Connection Lost
            </span>
          </div>
        ) : (
          <>
            {/* Live MJPEG stream or placeholder */}
            {hasStream && (
              <MjpegStream
                src={cam.streamUrl!}
                alt={`Live feed - ${cam.name}`}
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}
            <span className="absolute left-2 top-2 z-10 inline-flex items-center gap-1 rounded bg-red-500 px-1.5 py-0.5 text-[9px] font-bold text-white">
              <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
              LIVE
            </span>
            <span className="absolute right-2 top-2 z-10 rounded bg-black/40 px-1.5 py-0.5 text-[9px] font-semibold text-white/90">
              {cam.cam}
            </span>
            {!hasStream && (
              <ScanLine
                size={26}
                className="absolute inset-0 m-auto text-white/15"
              />
            )}
          </>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-end justify-between px-1 pt-2.5 pb-1">
        <div className="min-w-0">
          <p className="text-sm font-bold text-ink truncate">{cam.name}</p>
          <p className="text-[11px] text-ink-muted truncate">{cam.metric}</p>
        </div>
        <div className="text-right shrink-0 pl-2">
          <p
            className={`text-base font-bold leading-none ${VALUE_TONE[cam.tone]}`}
          >
            {cam.value}
          </p>
          <p className="text-[9px] font-semibold uppercase tracking-wide text-ink-faint">
            {cam.valueLabel}
          </p>
        </div>
      </div>
    </>
  );

  const shell =
    "block w-full text-left rounded-2xl bg-surface p-2.5 shadow-sm border border-slate-200 transition-all";

  // Offline: not a link. Button blocks navigation and surfaces an offline notice.
  if (offline) {
    return (
      <div className="relative">
        <button
          type="button"
          onClick={handleOfflineClick}
          aria-disabled="true"
          className={`${shell} cursor-not-allowed hover:border-slate-300`}
        >
          {inner}
        </button>
        {showToast && (
          <div
            role="alert"
            className="absolute inset-x-2 bottom-2 z-20 flex items-center gap-2 rounded-lg bg-slate-900/95 px-3 py-2 text-xs font-semibold text-white shadow-lg"
          >
            <VideoOff size={14} className="shrink-0 text-red-400" />
            <span>Parkiran sedang offline - analisis CCTV tidak tersedia.</span>
          </div>
        )}
      </div>
    );
  }

  // Online: original link behavior, unchanged.
  return (
    <Link
      href={`/admin/monitoring/${cam.slug}`}
      className={`${shell} hover:border-brand-navy/30 hover:shadow`}
    >
      {inner}
    </Link>
  );
}
