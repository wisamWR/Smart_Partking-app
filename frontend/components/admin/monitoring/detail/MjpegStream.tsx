'use client';

import { useState, useCallback, useRef, useEffect } from 'react';

interface MjpegStreamProps {
  src: string;
  alt: string;
  className?: string;
}

export default function MjpegStream({ src, alt, className }: MjpegStreamProps) {
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleError = useCallback(() => {
    setLoading(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setAttempt((n) => n + 1), 2000);
  }, []);

  const handleLoad = useCallback(() => setLoading(false), []);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const streamSrc = attempt > 0
    ? `${src}${src.includes('?') ? '&' : '?'}_r=${attempt}`
    : src;

  return (
    <>
      <img
        key={attempt}
        src={streamSrc}
        alt={alt}
        className={className}
        onError={handleError}
        onLoad={handleLoad}
      />
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-900/80 z-[5]">
          <span className="animate-spin h-5 w-5 border-2 border-white/30 border-t-white rounded-full" />
        </div>
      )}
    </>
  );
}
