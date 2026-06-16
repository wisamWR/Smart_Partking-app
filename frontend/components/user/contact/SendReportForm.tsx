'use client';
import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useZones } from '@/lib/zone-context';

const EMPTY = { name: '', sid: '', email: '', area: '', message: '' };

const inputCls =
  'w-full rounded-lg border border-slate-200 bg-page/60 px-3 py-2.5 text-sm text-ink placeholder:text-ink-faint outline-none focus:border-brand-navy focus:ring-1 focus:ring-brand-navy transition-colors';
const labelCls = 'text-xs font-semibold text-ink-muted mb-1.5 block';

export default function SendReportForm() {
  const { zones } = useZones();
  const [form, setForm] = useState(EMPTY);
  const [sent, setSent] = useState(false);

  const set =
    (k: keyof typeof EMPTY) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value }));

  const reset = () => {
    setForm(EMPTY);
    setSent(false);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setSent(true);
  };

  return (
    <div className="rounded-2xl bg-surface p-6 shadow-sm border border-slate-200">
      <h2 className="text-lg font-bold text-ink mb-5">Send a Report</h2>

      {sent && (
        <div className="mb-4 flex items-center gap-2 rounded-lg bg-green-50 border border-green-200 px-3 py-2.5 text-sm font-semibold text-green-600">
          <CheckCircle2 size={16} />
          Report submitted. Our team will follow up shortly.
        </div>
      )}

      <form onSubmit={submit} className="flex flex-col gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Full Name</label>
            <input className={inputCls} placeholder="Enter your name" value={form.name} onChange={set('name')} />
          </div>
          <div>
            <label className={labelCls}>Student ID / Employee ID</label>
            <input className={inputCls} placeholder="e.g. A11.2024.12345" value={form.sid} onChange={set('sid')} />
          </div>
          <div>
            <label className={labelCls}>Email Address</label>
            <input
              type="email"
              className={inputCls}
              placeholder="you@student.dinus.ac.id"
              value={form.email}
              onChange={set('email')}
            />
          </div>
          <div>
            <label className={labelCls}>Parking Area</label>
            <select className={`${inputCls} cursor-pointer`} value={form.area} onChange={set('area')}>
              <option value="">Select Area</option>
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className={labelCls}>Message / Incident Report</label>
          <textarea
            className={`${inputCls} min-h-28 resize-y`}
            placeholder="Describe the issue or request..."
            value={form.message}
            onChange={set('message')}
          />
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="rounded-lg bg-brand-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-navy-deep transition-colors"
          >
            Send Report
          </button>
          <button
            type="button"
            onClick={reset}
            className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-semibold text-ink-muted hover:bg-slate-50 transition-colors"
          >
            Reset
          </button>
        </div>
      </form>
    </div>
  );
}
