'use client';
import { useState } from 'react';
import { FlaskConical, ExternalLink, RefreshCw, Info } from 'lucide-react';

// Local detection testing tool (Streamlit). Runs on the laptop, independent of
// the backend / edge device. Start it with `streamlit run app.py` inside /testing.
const TOOL_URL = process.env.NEXT_PUBLIC_TESTING_URL || 'http://localhost:8501';

export default function AdminTestingPage() {
  const [reloadKey, setReloadKey] = useState(0);

  return (
    <div className="p-6 md:p-7 flex flex-col gap-5 max-w-[1400px] mx-auto w-full h-full">
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="grid place-items-center h-10 w-10 rounded-xl bg-brand-navy/10 text-brand-navy">
            <FlaskConical size={20} />
          </div>
          <div>
            <h1 className="text-lg font-bold text-brand-navy">Detection Testing</h1>
            <p className="text-xs text-ink-muted">
              Upload an image or video to verify slot-occupancy detection (local tool, presentation only).
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-ink-muted hover:bg-slate-100 border border-slate-200 transition-colors"
          >
            <RefreshCw size={16} />
            Reload
          </button>
          <a
            href={TOOL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium bg-brand-navy text-white hover:opacity-90 transition-opacity"
          >
            <ExternalLink size={16} />
            Open in new tab
          </a>
        </div>
      </header>

      <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-800">
        <Info size={16} className="shrink-0 mt-0.5" />
        <p>
          This is a local testing tool. Start it first with{' '}
          <code className="font-mono bg-amber-100 px-1 rounded">streamlit run app.py</code> in the{' '}
          <code className="font-mono bg-amber-100 px-1 rounded">testing/</code> folder. If the panel
          below is blank, the tool is not running at <span className="font-mono">{TOOL_URL}</span>.
        </p>
      </div>

      <div className="flex-1 min-h-[640px] rounded-xl overflow-hidden border border-slate-200 bg-surface shadow-sm">
        <iframe
          key={reloadKey}
          src={TOOL_URL}
          title="Detection Testing Tool"
          className="w-full h-full min-h-[640px]"
          allow="camera; microphone"
        />
      </div>
    </div>
  );
}
