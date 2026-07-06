# Admin Real-Data Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove all mock/dummy data from the three admin pages (dashboard, reports, monitoring) and drive every widget from real backend signals; remove widgets with no real data source.

**Architecture:** Backend gains one real aggregation (historical occupancy trend) computed from `ParkingHistory`. Frontend gets a shared real-data module (`lib/admin-view.ts`) plus client hooks for auth-gated endpoints (`useReportHistory`, `useOccupancyTrend`, `useZones`). Public-zone widgets stay server-rendered; auth widgets become client components following the existing `app/admin/slots/page.tsx` token pattern.

**Tech Stack:** FastAPI + SQLAlchemy + pytest (backend); Next.js 16 + React 19 + TypeScript + Tailwind v4 (frontend). No frontend test runner exists — frontend tasks verify with `npx tsc --noEmit` and a grep gate; backend tasks use pytest TDD.

> **Next.js note:** `frontend/AGENTS.md` warns this Next.js version differs from training data. Before writing page/client-fetch code, skim the relevant guide under `frontend/node_modules/next/dist/docs/`. The components here are standard React; the only Next-specific bits are the `'use client'` directive and `useRouter` from `next/navigation` (already used in `app/admin/slots/page.tsx` — copy that pattern).

---

## File Structure

**Backend**
- Modify `backend/services/derive.py` — add pure `hourly_occupancy()` aggregator.
- Modify `backend/routers/reports.py` — `/trend` calls the aggregator.
- Modify `backend/tests/test_derive.py` — tests for `hourly_occupancy()`.

**Frontend — new**
- `frontend/lib/admin-view.ts` — view-model types + pure derive helpers (`barColor`, `deriveSystemHealth`, `deriveAlerts`, stat helpers).
- `frontend/lib/use-zones.ts` — client hook, public `/api/zones`.
- `frontend/lib/use-report-history.ts` — client hook, auth `/api/reports`.
- `frontend/lib/use-occupancy-trend.ts` — client hook, auth `/api/reports/trend`.

**Frontend — modify**
- Dashboard: `app/admin/dashboard/page.tsx`, `components/admin/{OccupancyTrendChart,RealtimeActivity,SystemHealth,ZoneOverview}.tsx`.
- Reports: `app/admin/reports/page.tsx`, `components/admin/reports/{ReportStatCard,OccupancyTrendsChart,SystemStatusCard,BusiestZoneCard,ZoneBreakdown,ActivityLogTable}.tsx`.
- Monitoring: `app/admin/monitoring/page.tsx`, `app/admin/monitoring/[slug]/page.tsx`, `components/admin/monitoring/{CriticalAlerts,ActivityStream}.tsx`.

**Frontend — delete**
- `frontend/components/admin/monitoring/detail/CameraTopology.tsx` (dead).
- `frontend/lib/mock/admin.ts`, `reports.ts`, `monitoring.ts` (after consumers migrate).

---

## Phase A — Backend: historical occupancy trend

### Task A1: Pure hourly-occupancy aggregator (TDD)

**Files:**
- Modify: `backend/services/derive.py`
- Test: `backend/tests/test_derive.py`

- [ ] **Step 1: Write failing tests**

Append to `backend/tests/test_derive.py`:

```python
from backend.services.derive import hourly_occupancy


def test_hourly_occupancy_averages_per_hour_bucket():
    base = datetime(2026, 6, 17, 8, 0, 0)
    rows = [
        FakeHistory("A-01", "occupied", base),                      # 08:00 -> 1 occ
        FakeHistory("A-02", "occupied", base.replace(minute=30)),   # 08:30 -> 2 occ
        FakeHistory("A-01", "available", base.replace(hour=9)),     # 09:00 -> 1 occ
    ]
    out = hourly_occupancy(rows, total_slots=4)
    # hour 08 samples = [25.0, 50.0] -> avg 37.5 ; hour 09 samples = [25.0]
    assert out == [
        {"hour": "08:00", "occupancy": 37.5},
        {"hour": "09:00", "occupancy": 25.0},
    ]


def test_hourly_occupancy_empty_history_returns_empty():
    assert hourly_occupancy([], total_slots=4) == []


def test_hourly_occupancy_zero_slots_returns_empty():
    row = FakeHistory("A-01", "occupied", datetime(2026, 6, 17, 8, 0, 0))
    assert hourly_occupancy([row], total_slots=0) == []
```

- [ ] **Step 2: Run tests, verify they fail**

Run: `.\venv\Scripts\python.exe -m pytest backend/tests/test_derive.py -k hourly -v`
Expected: FAIL — `ImportError: cannot import name 'hourly_occupancy'`.

- [ ] **Step 3: Implement the aggregator**

Append to `backend/services/derive.py`:

```python
def hourly_occupancy(history_rows, total_slots: int) -> list:
    """Average occupancy rate per hour-of-day from chronological slot-transition history.

    history_rows: iterable ordered oldest->newest, each with .slot_id, .status, .timestamp.
    Replays transitions to track the currently-occupied slot set; each row contributes
    one occupancy sample to its hour-of-day bucket. Returns buckets that have data,
    sorted by hour, as [{"hour": "HH:00", "occupancy": <float, 1 dp>}].
    Empty history or non-positive total_slots -> [].
    """
    if total_slots <= 0:
        return []

    occupied: set = set()
    buckets: dict[int, list[float]] = {}
    for row in history_rows:
        if row.status == "occupied":
            occupied.add(row.slot_id)
        elif row.status == "available":
            occupied.discard(row.slot_id)
        rate = len(occupied) / total_slots * 100.0
        buckets.setdefault(row.timestamp.hour, []).append(rate)

    result = []
    for hour in sorted(buckets):
        samples = buckets[hour]
        avg = sum(samples) / len(samples)
        result.append({"hour": f"{hour:02d}:00", "occupancy": round(avg, 1)})
    return result
```

- [ ] **Step 4: Run tests, verify they pass**

Run: `.\venv\Scripts\python.exe -m pytest backend/tests/test_derive.py -k hourly -v`
Expected: 3 passed.

- [ ] **Step 5: Commit**

```bash
git add backend/services/derive.py backend/tests/test_derive.py
git commit -m "feat(be): real historical hourly_occupancy aggregator"
```

### Task A2: Wire `/api/reports/trend` to the aggregator

**Files:**
- Modify: `backend/routers/reports.py:93-118` (the `get_occupancy_trends` function)

- [ ] **Step 1: Replace the synthetic trend body**

In `backend/routers/reports.py`, replace the entire `get_occupancy_trends` function body (lines ~93-118) with:

```python
@router.get("/trend")
def get_occupancy_trends(
    db: Annotated[Session, Depends(get_db)] = None,
    current_user: Annotated[User, Depends(get_current_user)] = None
):
    """
    Real historical occupancy: average occupancy rate per hour-of-day,
    computed from ParkingHistory. Sparse until history accumulates.
    Requires administrator credentials.
    """
    total_slots = db.query(ParkingSlot).count()
    rows = (
        db.query(ParkingHistory)
        .order_by(ParkingHistory.timestamp.asc())
        .all()
    )
    return hourly_occupancy(rows, total_slots)
```

- [ ] **Step 2: Add the import**

At the top of `backend/routers/reports.py`, change the derive import. The file currently does not import from `derive`; add:

```python
from backend.services.derive import hourly_occupancy
```

(Place it next to the other `from backend...` imports near line 5-11.)

- [ ] **Step 3: Run the full backend suite**

Run: `.\venv\Scripts\python.exe -m pytest backend/tests/ -v`
Expected: all pass (no test imported the old curve).

- [ ] **Step 4: Smoke-check the endpoint compiles/serves**

Run: `.\venv\Scripts\python.exe -c "import backend.main"`
Expected: no import error.

- [ ] **Step 5: Commit**

```bash
git add backend/routers/reports.py
git commit -m "feat(be): /reports/trend returns real historical occupancy"
```

---

## Phase B — Frontend shared real-data layer

### Task B1: `lib/admin-view.ts` — types + pure derive helpers

**Files:**
- Create: `frontend/lib/admin-view.ts`

- [ ] **Step 1: Create the module**

```ts
import type { ZoneApi } from '@/types/parking';

// ---- presentational helpers ----
export type BarColor = 'red' | 'navy' | 'gold';
export function barColor(pct: number): BarColor {
  if (pct >= 80) return 'red';
  if (pct >= 60) return 'gold';
  return 'navy';
}

export function relTime(iso: string | null): string {
  if (!iso) return 'never';
  const secs = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (secs < 60) return `${secs}s ago`;
  if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
  return `${Math.floor(secs / 3600)}h ago`;
}

// ---- dashboard / reports view-models ----
export interface AdminStat {
  key: string;
  label: string;
  value: string;
  badge?: string;
  icon: 'parking' | 'check' | 'car' | 'signal';
}

export interface ZoneOverviewItem {
  name: string;
  pct: number;
  color: BarColor;
}

// ---- aggregate stats from zones ----
export interface ZoneTotals {
  total: number;
  available: number;
  occupied: number;
  rate: number;
  busiestName: string;
}
export function zoneTotals(zones: ZoneApi[]): ZoneTotals {
  const total = zones.reduce((a, z) => a + z.summary.total, 0);
  const available = zones.reduce((a, z) => a + z.summary.available, 0);
  const occupied = zones.reduce((a, z) => a + z.summary.occupied, 0);
  const rate = total > 0 ? Math.round((occupied / total) * 100) : 0;
  const busiest = [...zones].sort(
    (a, b) => b.summary.occupancy_rate - a.summary.occupancy_rate,
  )[0];
  return { total, available, occupied, rate, busiestName: busiest?.name ?? '—' };
}

// ---- system health (derived from device online/last_seen) ----
export interface HealthItem {
  label: string;
  status: string;
  ok: boolean;
}
export interface SystemHealthVM {
  items: HealthItem[];
  lastSync: string;
}
export function deriveSystemHealth(zones: ZoneApi[]): SystemHealthVM {
  const online = zones.filter((z) => z.online).length;
  const total = zones.length;
  const newest = zones
    .map((z) => z.last_seen)
    .filter((s): s is string => !!s)
    .sort()
    .at(-1) ?? null;
  return {
    items: [
      { label: 'Edge Devices', status: `${online}/${total} online`, ok: online === total },
      { label: 'Data Pipeline', status: online > 0 ? 'Active' : 'No signal', ok: online > 0 },
      { label: 'Last Update', status: relTime(newest), ok: !!newest },
    ],
    lastSync: relTime(newest),
  };
}

// ---- critical alerts (derived: full zone or offline device) ----
export interface AlertItem {
  severity: 'danger' | 'warning';
  title: string;
  desc: string;
}
export function deriveAlerts(zones: ZoneApi[]): AlertItem[] {
  const alerts: AlertItem[] = [];
  for (const z of zones) {
    if (!z.online) {
      alerts.push({
        severity: 'warning',
        title: `${z.name} device offline`,
        desc: `No signal since ${relTime(z.last_seen)}.`,
      });
    } else if (z.summary.occupancy_rate >= 95) {
      alerts.push({
        severity: 'danger',
        title: `${z.name} full`,
        desc: `${z.summary.occupied}/${z.summary.total} occupied (${Math.round(z.summary.occupancy_rate)}%).`,
      });
    }
  }
  return alerts;
}
```

- [ ] **Step 2: Type-check**

Run: `cd frontend && npx tsc --noEmit`
Expected: no errors. (`Array.prototype.at` and `.sort()` on string[] are fine under TS5/ES2022.)

- [ ] **Step 3: Commit**

```bash
git add frontend/lib/admin-view.ts
git commit -m "feat(fe): shared admin-view types + zone-derived helpers"
```

### Task B2: Client hooks for auth + zones

**Files:**
- Create: `frontend/lib/use-zones.ts`
- Create: `frontend/lib/use-report-history.ts`
- Create: `frontend/lib/use-occupancy-trend.ts`

- [ ] **Step 1: `use-zones.ts` (public)**

```ts
'use client';
import { useEffect, useState } from 'react';
import { fetchZones } from '@/lib/api';
import type { ZoneApi } from '@/types/parking';

export function useZones() {
  const [zones, setZones] = useState<ZoneApi[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    fetchZones()
      .then((z) => { if (alive) setZones(z); })
      .catch((e: Error) => { if (alive) setError(e.message); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);
  return { zones, loading, error };
}
```

- [ ] **Step 2: `use-report-history.ts` (auth)**

```ts
'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export interface HistoryLog {
  id: number;
  slot_id: string;
  status: string;
  timestamp: string;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

export function useReportHistory(opts?: { start?: string; end?: string }) {
  const router = useRouter();
  const [logs, setLogs] = useState<HistoryLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const start = opts?.start;
  const end = opts?.end;
  useEffect(() => {
    let alive = true;
    const token = localStorage.getItem('admin_token');
    const qs = new URLSearchParams();
    if (start) qs.set('start_date', start);
    if (end) qs.set('end_date', end);
    const url = `${API_BASE_URL}/reports${qs.toString() ? `?${qs.toString()}` : ''}`;
    setLoading(true);
    fetch(url, { headers: { Authorization: `Bearer ${token || ''}` } })
      .then(async (res) => {
        if (res.status === 401) {
          localStorage.removeItem('admin_token');
          router.push('/admin/login');
          return null;
        }
        if (!res.ok) throw new Error('Gagal memuat riwayat aktivitas.');
        return res.json();
      })
      .then((data) => { if (alive && data) setLogs(data); })
      .catch((e: Error) => { if (alive) setError(e.message); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [start, end, router]);
  return { logs, loading, error };
}
```

- [ ] **Step 3: `use-occupancy-trend.ts` (auth)**

```ts
'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export interface TrendPoint {
  hour: string;
  occupancy: number;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

export function useOccupancyTrend() {
  const router = useRouter();
  const [points, setPoints] = useState<TrendPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    const token = localStorage.getItem('admin_token');
    setLoading(true);
    fetch(`${API_BASE_URL}/reports/trend`, {
      headers: { Authorization: `Bearer ${token || ''}` },
    })
      .then(async (res) => {
        if (res.status === 401) {
          localStorage.removeItem('admin_token');
          router.push('/admin/login');
          return null;
        }
        if (!res.ok) throw new Error('Gagal memuat tren okupansi.');
        return res.json();
      })
      .then((data) => { if (alive && data) setPoints(data); })
      .catch((e: Error) => { if (alive) setError(e.message); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [router]);
  return { points, loading, error };
}
```

- [ ] **Step 4: Type-check**

Run: `cd frontend && npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add frontend/lib/use-zones.ts frontend/lib/use-report-history.ts frontend/lib/use-occupancy-trend.ts
git commit -m "feat(fe): client hooks for zones, report history, occupancy trend"
```

---

## Phase C — Dashboard

### Task C1: `OccupancyTrendChart` → real trend

**Files:**
- Modify: `frontend/components/admin/OccupancyTrendChart.tsx`

- [ ] **Step 1: Rewrite as client component using real trend**

Replace the whole file with:

```tsx
'use client';
import { useOccupancyTrend } from '@/lib/use-occupancy-trend';

const W = 600;
const H = 220;
const PADX = 30;
const PADY = 24;

export default function OccupancyTrendChart() {
  const { points, loading, error } = useOccupancyTrend();

  const body = () => {
    if (loading) return <p className="text-xs text-ink-muted">Loading trend…</p>;
    if (error) return <p className="text-xs text-red-500">{error}</p>;
    if (points.length < 2) {
      return (
        <p className="text-xs text-ink-muted">
          Collecting occupancy history… the trend appears once more data is recorded.
        </p>
      );
    }
    const cw = W - PADX * 2;
    const ch = H - PADY * 2;
    const maxV = 100;
    const pts = points.map((d, i) => ({
      x: PADX + (i / (points.length - 1)) * cw,
      y: PADY + ch - (d.occupancy / maxV) * ch,
      label: d.hour,
    }));
    const line = pts.reduce((s, p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `${s} L ${p.x} ${p.y}`), '');
    const area = `${line} L ${pts[pts.length - 1].x} ${PADY + ch} L ${pts[0].x} ${PADY + ch} Z`;
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-56">
        <defs>
          <linearGradient id="admGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#003f87" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#003f87" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#admGrad)" />
        <path d={line} fill="none" stroke="#003f87" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        {pts.map((p) => (
          <text key={p.label} x={p.x} y={H - 6} textAnchor="middle" className="fill-slate-400 text-[10px] font-semibold">
            {p.label}
          </text>
        ))}
      </svg>
    );
  };

  return (
    <div className="rounded-2xl bg-surface p-5 shadow-sm border border-slate-200">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-brand-navy">Occupancy Throughout the Day</h3>
          <p className="text-xs text-ink-muted">Average occupancy per hour, from recorded history</p>
        </div>
      </div>
      <div className="min-h-56 flex items-center justify-center">{body()}</div>
    </div>
  );
}
```

- [ ] **Step 2: Type-check**

Run: `cd frontend && npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add frontend/components/admin/OccupancyTrendChart.tsx
git commit -m "feat(fe): dashboard trend chart uses real /reports/trend"
```

### Task C2: `RealtimeActivity` → real slot-transition feed

**Files:**
- Modify: `frontend/components/admin/RealtimeActivity.tsx`

- [ ] **Step 1: Rewrite using report history**

Replace the whole file with:

```tsx
'use client';
import { LogIn, LogOut } from 'lucide-react';
import { useReportHistory } from '@/lib/use-report-history';
import { relTime } from '@/lib/admin-view';

export default function RealtimeActivity() {
  const { logs, loading, error } = useReportHistory();
  const rows = logs.slice(0, 8);

  return (
    <div className="rounded-2xl bg-surface p-5 shadow-sm border border-slate-200 h-full">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-brand-navy">Recent Slot Activity</h3>
      </div>

      {loading && <p className="text-xs text-ink-muted">Loading…</p>}
      {error && <p className="text-xs text-red-500">{error}</p>}
      {!loading && !error && rows.length === 0 && (
        <p className="text-xs text-ink-muted">No slot activity recorded yet.</p>
      )}

      <ul className="flex flex-col">
        {rows.map((a) => {
          const occupied = a.status === 'occupied';
          return (
            <li key={a.id} className="flex items-center gap-3 py-3 border-b border-slate-100 last:border-0">
              <span className={`inline-flex rounded-lg p-2 ${occupied ? 'bg-rose-50 text-rose-500' : 'bg-green-50 text-green-600'}`}>
                {occupied ? <LogIn size={16} /> : <LogOut size={16} />}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-ink">
                  Slot <span className="font-bold">{a.slot_id}</span> {occupied ? 'occupied' : 'freed'}
                </p>
                <p className="text-xs text-ink-faint">{relTime(a.timestamp)}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
```

- [ ] **Step 2: Type-check**

Run: `cd frontend && npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add frontend/components/admin/RealtimeActivity.tsx
git commit -m "feat(fe): RealtimeActivity shows real slot transitions"
```

### Task C3: `SystemHealth` → derived from zones

**Files:**
- Modify: `frontend/components/admin/SystemHealth.tsx`
- Modify: `frontend/app/admin/dashboard/page.tsx` (pass zones-derived health)

- [ ] **Step 1: Rewrite `SystemHealth` to take a derived view-model**

Replace the whole file with:

```tsx
import { ScanEye, Activity, Clock } from 'lucide-react';
import type { SystemHealthVM } from '@/lib/admin-view';

const ICONS = [ScanEye, Activity, Clock];

export default function SystemHealth({ health }: { health: SystemHealthVM }) {
  return (
    <div className="rounded-2xl bg-brand-navy text-white p-5 shadow-sm h-full flex flex-col">
      <h3 className="text-sm font-bold mb-4">System Health</h3>

      <ul className="flex flex-col gap-4">
        {health.items.map((h, i) => {
          const Icon = ICONS[i] ?? Activity;
          return (
            <li key={h.label} className="flex items-center gap-3">
              <span className="inline-flex rounded-lg bg-white/10 p-2 text-white/80">
                <Icon size={16} />
              </span>
              <span className="flex-1 text-sm text-white/90">{h.label}</span>
              <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full text-white ${h.ok ? 'bg-green-500' : 'bg-amber-500'}`}>
                {h.status}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="mt-6 pt-4 border-t border-white/10">
        <p className="text-xs text-white/60">Last device sync</p>
        <p className="text-sm font-semibold text-white/90">{health.lastSync}</p>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Update dashboard page to derive health + repoint types**

In `frontend/app/admin/dashboard/page.tsx`:

Change the imports (line 3) from:

```tsx
import type { AdminStat, ZoneOverviewItem, BarColor } from '@/lib/mock/admin';
```

to:

```tsx
import type { AdminStat, ZoneOverviewItem } from '@/lib/admin-view';
import { barColor, deriveSystemHealth, zoneTotals } from '@/lib/admin-view';
```

Delete the local `barColor` function (lines ~19-23) — now imported.

Replace the aggregate block (lines ~28-46) with:

```tsx
  const { total, available, occupied, rate, busiestName } = zoneTotals(zones);
  const health = deriveSystemHealth(zones);

  const adminStats: AdminStat[] = [
    { key: 'total', label: 'Total Slots', value: total.toLocaleString(), icon: 'parking' },
    { key: 'available', label: 'Available', value: available.toLocaleString(), icon: 'check' },
    { key: 'occupied', label: 'Occupied', value: occupied.toLocaleString(), icon: 'car' },
    { key: 'vehicles', label: 'Vehicles Parked', value: occupied.toLocaleString(), badge: 'Real-time', icon: 'signal' },
  ];

  const adminMeta = {
    busiestArea: busiestName,
    currentRate: `${rate}%`,
  };
```

Change the `<SystemHealth />` usage (line ~110) to:

```tsx
        <SystemHealth health={health} />
```

- [ ] **Step 3: Update `AdminStatCard` + `ZoneOverview` type imports**

In `frontend/components/admin/AdminStatCard.tsx` change `import type { AdminStat } from '@/lib/mock/admin';` to `import type { AdminStat } from '@/lib/admin-view';`.

In `frontend/components/admin/ZoneOverview.tsx` change `import { BarColor, ZoneOverviewItem } from '@/lib/mock/admin';` to `import type { BarColor, ZoneOverviewItem } from '@/lib/admin-view';`.

- [ ] **Step 4: Type-check**

Run: `cd frontend && npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add frontend/components/admin/SystemHealth.tsx frontend/components/admin/AdminStatCard.tsx frontend/components/admin/ZoneOverview.tsx frontend/app/admin/dashboard/page.tsx
git commit -m "feat(fe): dashboard SystemHealth derived from real zones; drop mock/admin types"
```

---

## Phase D — Reports page

### Task D1: Convert reports page to client + real stats/breakdown/cards

**Files:**
- Modify: `frontend/app/admin/reports/page.tsx`
- Modify: `frontend/components/admin/reports/ReportStatCard.tsx`
- Modify: `frontend/components/admin/reports/OccupancyTrendsChart.tsx`
- Modify: `frontend/components/admin/reports/SystemStatusCard.tsx`
- Modify: `frontend/components/admin/reports/BusiestZoneCard.tsx`
- Modify: `frontend/components/admin/reports/ZoneBreakdown.tsx`

- [ ] **Step 1: `ReportStatCard` — repoint type to admin-view**

In `frontend/lib/admin-view.ts`, append the reports stat type:

```ts
export interface ReportStat {
  label: string;
  value: string;
  badge?: string;
  icon: 'vehicles' | 'rate' | 'peak' | 'sessions';
}
```

In `frontend/components/admin/reports/ReportStatCard.tsx`, change line 2 `import type { ReportStat } from '@/lib/mock/reports';` to `import type { ReportStat } from '@/lib/admin-view';`. Remove the now-unused `delta`/`up` branch (lines ~21-30) — the new `ReportStat` has no `delta`/`up`:

Replace the `<div className="flex items-start justify-between">` block (lines ~17-40) with:

```tsx
      <div className="flex items-start justify-between">
        <span className={`inline-flex rounded-xl p-2 ${ICON_TONE[stat.icon]}`}>
          <Icon size={18} />
        </span>
        {stat.badge && (
          <span
            className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ${
              stat.badge === 'Active' ? 'bg-green-50 text-green-600' : 'bg-slate-100 text-ink-muted'
            }`}
          >
            {stat.badge}
          </span>
        )}
      </div>
```

Remove `ArrowUpRight, ArrowDownRight` from the lucide import on line 1 (now unused).

- [ ] **Step 2: `OccupancyTrendsChart` — real trend bars**

Replace the whole file with:

```tsx
'use client';
import { useOccupancyTrend } from '@/lib/use-occupancy-trend';

export default function OccupancyTrendsChart() {
  const { points, loading, error } = useOccupancyTrend();
  const peak = points.reduce((m, p) => (p.occupancy > m ? p.occupancy : m), 0);

  return (
    <div className="rounded-2xl bg-surface p-5 shadow-sm border border-slate-200 h-full">
      <div className="flex items-start justify-between mb-5">
        <div>
          <h3 className="text-sm font-bold text-brand-navy">Occupancy Trends</h3>
          <p className="text-xs text-ink-muted">Average occupancy per hour, from recorded history</p>
        </div>
      </div>

      {loading && <p className="text-xs text-ink-muted">Loading…</p>}
      {error && <p className="text-xs text-red-500">{error}</p>}
      {!loading && !error && points.length === 0 && (
        <p className="text-xs text-ink-muted">No occupancy history recorded yet.</p>
      )}

      {points.length > 0 && (
        <div className="flex items-end justify-between gap-3 h-48">
          {points.map((b) => (
            <div key={b.hour} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
              <div
                className={`w-full rounded-t-md ${b.occupancy === peak ? 'bg-brand-navy' : 'bg-slate-200'}`}
                style={{ height: `${b.occupancy}%` }}
              />
              <span className="text-[10px] font-semibold text-ink-faint">{b.hour}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 3: `SystemStatusCard` — derived from zones**

Replace the whole file with:

```tsx
import { Cpu, Activity, Clock } from 'lucide-react';
import type { SystemHealthVM } from '@/lib/admin-view';

const ICONS = [Cpu, Activity, Clock];

export default function SystemStatusCard({ health }: { health: SystemHealthVM }) {
  return (
    <div className="rounded-2xl bg-surface p-5 shadow-sm border border-slate-200">
      <h3 className="text-sm font-bold text-brand-navy mb-4">System Status</h3>
      <ul className="flex flex-col gap-3">
        {health.items.map((s, i) => {
          const Icon = ICONS[i] ?? Activity;
          return (
            <li key={s.label} className="flex items-center gap-3 rounded-lg bg-page px-3 py-2.5">
              <Icon size={16} className="text-ink-muted" />
              <span className="flex-1 text-sm text-ink">{s.label}</span>
              <span className={`flex items-center gap-1.5 text-xs font-bold ${s.ok ? 'text-green-600' : 'text-amber-600'}`}>
                <span className={`h-2 w-2 rounded-full ${s.ok ? 'bg-green-500' : 'bg-amber-500'}`} />
                {s.status}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
```

- [ ] **Step 4: `BusiestZoneCard` — real occupancy, drop duration/turnover**

Replace the whole file with:

```tsx
import type { ZoneApi } from '@/types/parking';

export default function BusiestZoneCard({ zone }: { zone: ZoneApi | null }) {
  if (!zone) {
    return (
      <div className="rounded-2xl bg-brand-navy text-white p-5 shadow-sm">
        <p className="text-xs text-white/70">Busiest Zone</p>
        <h3 className="text-base font-bold">—</h3>
      </div>
    );
  }
  const pct = Math.round(zone.summary.occupancy_rate);
  return (
    <div className="rounded-2xl bg-brand-navy text-white p-5 shadow-sm">
      <p className="text-xs text-white/70">Busiest Zone</p>
      <h3 className="text-base font-bold mb-4">{zone.name}</h3>

      <div className="mb-1 flex items-center justify-between text-xs text-white/80">
        <span>Occupancy</span>
        <span className="font-bold">{pct}%</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden mb-4">
        <div className="h-full rounded-full bg-brand-gold" style={{ width: `${pct}%` }} />
      </div>

      <div className="grid grid-cols-2 gap-3 text-center">
        <div className="rounded-lg bg-white/10 py-2">
          <p className="text-[10px] text-white/60">Occupied</p>
          <p className="text-sm font-bold">{zone.summary.occupied}/{zone.summary.total}</p>
        </div>
        <div className="rounded-lg bg-white/10 py-2">
          <p className="text-[10px] text-white/60">Available</p>
          <p className="text-sm font-bold">{zone.summary.available}</p>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: `ZoneBreakdown` — real zones**

Replace the whole file with:

```tsx
import type { ZoneApi } from '@/types/parking';
import { barColor } from '@/lib/admin-view';

const BAR: Record<string, string> = {
  navy: 'bg-brand-navy',
  red: 'bg-red-500',
  gold: 'bg-brand-gold',
};
const PCT: Record<string, string> = {
  navy: 'text-brand-navy',
  red: 'text-red-500',
  gold: 'text-brand-gold',
};

export default function ZoneBreakdown({ zones }: { zones: ZoneApi[] }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-ink">Zone Breakdown</h3>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {zones.map((z) => {
          const pct = Math.round(z.summary.occupancy_rate);
          const color = barColor(pct);
          return (
            <div key={z.id} className="rounded-2xl bg-surface p-4 shadow-sm border border-slate-200">
              <p className="text-sm font-bold text-ink">{z.name}</p>
              <p className="text-[11px] text-ink-muted mb-3">{z.sub_area ?? z.block ?? ''}</p>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-ink-muted">{z.summary.occupied}/{z.summary.total} spots</span>
                <span className={`font-bold ${PCT[color]}`}>{pct}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div className={`h-full rounded-full ${BAR[color]}`} style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
```

- [ ] **Step 6: Rewrite the reports page (client) wiring it all**

Replace the whole `frontend/app/admin/reports/page.tsx` with:

```tsx
'use client';
import { Clock, Sheet } from 'lucide-react';
import { useZones } from '@/lib/use-zones';
import { useOccupancyTrend } from '@/lib/use-occupancy-trend';
import { zoneTotals, deriveSystemHealth, relTime } from '@/lib/admin-view';
import type { ReportStat } from '@/lib/admin-view';
import ReportStatCard from '@/components/admin/reports/ReportStatCard';
import OccupancyTrendsChart from '@/components/admin/reports/OccupancyTrendsChart';
import SystemStatusCard from '@/components/admin/reports/SystemStatusCard';
import BusiestZoneCard from '@/components/admin/reports/BusiestZoneCard';
import ZoneBreakdown from '@/components/admin/reports/ZoneBreakdown';
import ActivityLogTable from '@/components/admin/reports/ActivityLogTable';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

export default function AdminReportsPage() {
  const { zones } = useZones();
  const { points } = useOccupancyTrend();

  const { available, occupied, rate, busiestName } = zoneTotals(zones);
  const health = deriveSystemHealth(zones);
  const busiest = [...zones].sort((a, b) => b.summary.occupancy_rate - a.summary.occupancy_rate)[0] ?? null;
  const peak = points.reduce((m, p) => (p.occupancy > m.occupancy ? p : m), { hour: '—', occupancy: -1 });

  const reportStats: ReportStat[] = [
    { label: 'Avg. Occupancy Rate', value: `${rate}%`, icon: 'rate' },
    { label: 'Occupied Now', value: occupied.toLocaleString(), badge: 'Active', icon: 'sessions' },
    { label: 'Available Now', value: available.toLocaleString(), icon: 'vehicles' },
    { label: 'Peak Hour', value: peak.occupancy >= 0 ? peak.hour : '—', badge: 'From history', icon: 'peak' },
  ];

  const onExport = () => {
    const token = localStorage.getItem('admin_token') || '';
    window.open(`${API_BASE_URL}/reports/export?token=${encodeURIComponent(token)}`, '_blank');
  };

  return (
    <div className="p-6 md:p-7 flex flex-col gap-5 max-w-[1400px] mx-auto w-full">
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-brand-navy">Parking Reports &amp; Analytics</h1>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted">
            <Clock size={13} />
            Last device sync: {health.lastSync}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onExport}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-navy px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-navy-deep transition-colors"
          >
            <Sheet size={15} /> Export CSV
          </button>
        </div>
      </header>

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {reportStats.map((s) => (
          <ReportStatCard key={s.label} stat={s} />
        ))}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <div className="lg:col-span-2">
          <OccupancyTrendsChart />
        </div>
        <div className="flex flex-col gap-5">
          <SystemStatusCard health={health} />
          <BusiestZoneCard zone={busiest} />
        </div>
      </section>

      <ZoneBreakdown zones={zones} />

      <ActivityLogTable />
    </div>
  );
}
```

(Note: `busiestName` is derived but the card uses the full `busiest` zone object; `busiestName` left available for future header use — remove the destructured name if `tsc` flags it as unused under the project's noUnusedLocals. If flagged, drop `busiestName` from the destructure.)

- [ ] **Step 7: Type-check**

Run: `cd frontend && npx tsc --noEmit`
Expected: no errors. If `busiestName` is flagged unused, remove it from the `zoneTotals` destructure in the page.

- [ ] **Step 8: Commit**

```bash
git add frontend/lib/admin-view.ts frontend/app/admin/reports/page.tsx frontend/components/admin/reports/ReportStatCard.tsx frontend/components/admin/reports/OccupancyTrendsChart.tsx frontend/components/admin/reports/SystemStatusCard.tsx frontend/components/admin/reports/BusiestZoneCard.tsx frontend/components/admin/reports/ZoneBreakdown.tsx
git commit -m "feat(fe): reports page real stats, trend, status, breakdown, CSV export"
```

### Task D2: `ActivityLogTable` → real slot-transition log

**Files:**
- Modify: `frontend/components/admin/reports/ActivityLogTable.tsx`

- [ ] **Step 1: Rewrite using report history**

Replace the whole file with:

```tsx
'use client';
import { useReportHistory } from '@/lib/use-report-history';

const COLS = ['Slot', 'Status', 'Time'];

function fmt(iso: string): string {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export default function ActivityLogTable() {
  const { logs, loading, error } = useReportHistory();

  return (
    <div className="rounded-2xl bg-surface shadow-sm border border-slate-200 overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4">
        <h3 className="text-sm font-bold text-ink">Recent Slot Transitions</h3>
      </div>

      {loading && <p className="px-5 pb-4 text-xs text-ink-muted">Loading…</p>}
      {error && <p className="px-5 pb-4 text-xs text-red-500">{error}</p>}

      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-page text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              {COLS.map((c) => (
                <th key={c} className="px-5 py-3 whitespace-nowrap">{c}</th>
              ))}
            </tr>
          </thead>
          <tbody className="text-sm">
            {logs.map((r) => (
              <tr key={r.id} className="border-t border-slate-100">
                <td className="px-5 py-3.5 font-semibold text-ink whitespace-nowrap">{r.slot_id}</td>
                <td className="px-5 py-3.5">
                  <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                    r.status === 'occupied' ? 'bg-rose-50 text-rose-600' : 'bg-green-50 text-green-600'
                  }`}>
                    {r.status === 'occupied' ? 'Occupied' : 'Available'}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-ink-muted whitespace-nowrap">{fmt(r.timestamp)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!loading && !error && (
        <div className="px-5 py-4 border-t border-slate-100">
          <p className="text-xs text-ink-muted">Showing {logs.length} transitions</p>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Type-check**

Run: `cd frontend && npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add frontend/components/admin/reports/ActivityLogTable.tsx
git commit -m "feat(fe): ActivityLogTable shows real slot transitions"
```

---

## Phase E — Monitoring

### Task E1: `CriticalAlerts` → derived alerts

**Files:**
- Modify: `frontend/components/admin/monitoring/CriticalAlerts.tsx`

- [ ] **Step 1: Rewrite to take derived alerts**

Replace the whole file with:

```tsx
import { AlertTriangle, CircleAlert, Info, ShieldCheck } from 'lucide-react';
import type { AlertItem } from '@/lib/admin-view';

export default function CriticalAlerts({ alerts }: { alerts: AlertItem[] }) {
  return (
    <div className="rounded-2xl bg-surface p-5 shadow-sm border border-slate-200">
      <h3 className="flex items-center gap-2 text-sm font-bold text-red-500 mb-4">
        <AlertTriangle size={16} />
        Critical Alerts
      </h3>
      {alerts.length === 0 ? (
        <div className="flex items-center gap-2 rounded-lg bg-green-50 p-3 text-sm font-semibold text-green-600">
          <ShieldCheck size={16} /> All zones nominal
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {alerts.map((a) =>
            a.severity === 'danger' ? (
              <div key={a.title} className="rounded-lg bg-red-50 border-l-4 border-red-500 p-3">
                <p className="flex items-center gap-1.5 text-sm font-bold text-red-600">
                  <CircleAlert size={14} />
                  {a.title}
                </p>
                <p className="mt-0.5 text-xs text-red-500/80">{a.desc}</p>
              </div>
            ) : (
              <div key={a.title} className="rounded-lg bg-brand-gold p-3">
                <p className="flex items-center gap-1.5 text-sm font-bold text-white">
                  <Info size={14} />
                  {a.title}
                </p>
                <p className="mt-0.5 text-xs text-white/85">{a.desc}</p>
              </div>
            ),
          )}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Commit (after E2/E3 page wires it — type-check at E4)**

No standalone command; staged with E4.

### Task E2: `ActivityStream` → real slot-transition feed

**Files:**
- Modify: `frontend/components/admin/monitoring/ActivityStream.tsx`

- [ ] **Step 1: Rewrite using report history**

Replace the whole file with:

```tsx
'use client';
import { LogIn, LogOut } from 'lucide-react';
import { useReportHistory } from '@/lib/use-report-history';
import { relTime } from '@/lib/admin-view';

export default function ActivityStream() {
  const { logs, loading, error } = useReportHistory();
  const rows = logs.slice(0, 10);

  return (
    <div className="rounded-2xl bg-surface p-5 shadow-sm border border-slate-200">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-brand-navy">Activity Stream</h3>
        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
          <span className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse" />
          Live
        </span>
      </div>

      {loading && <p className="text-xs text-ink-muted">Loading…</p>}
      {error && <p className="text-xs text-red-500">{error}</p>}
      {!loading && !error && rows.length === 0 && (
        <p className="text-xs text-ink-muted">No activity recorded yet.</p>
      )}

      <ul className="flex flex-col">
        {rows.map((a) => {
          const occupied = a.status === 'occupied';
          return (
            <li key={a.id} className="flex gap-3 py-3 border-b border-slate-100 last:border-0">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-ink-muted">
                {occupied ? <LogIn size={15} /> : <LogOut size={15} />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-bold text-ink">Slot {a.slot_id} {occupied ? 'occupied' : 'freed'}</p>
                  <span className="text-[10px] text-ink-faint whitespace-nowrap">{relTime(a.timestamp)}</span>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
```

- [ ] **Step 2: Commit (staged with E4)**

No standalone command.

### Task E3: Monitoring page — derive alerts, remove fake controls

**Files:**
- Modify: `frontend/app/admin/monitoring/page.tsx`

- [ ] **Step 1: Pass derived alerts + strip fake buttons**

In `frontend/app/admin/monitoring/page.tsx`:

Remove the now-unused mock type import. Change line 3 `import type { Camera, CamTone } from '@/lib/mock/monitoring';` to:

```tsx
import type { Camera, CamTone } from '@/lib/admin-view';
import { deriveAlerts } from '@/lib/admin-view';
```

Add `Camera`/`CamTone` to `lib/admin-view.ts` (append):

```ts
export type CamTone = 'navy' | 'red' | 'green' | 'gray';
export interface Camera {
  slug: string;
  name: string;
  cam: string;
  metric: string;
  value: string;
  valueLabel: string;
  tone: CamTone;
  status: 'live' | 'offline';
}
```

In the page body, after `const cameras = zones.map(zoneToCamera);` add:

```tsx
  const alerts = deriveAlerts(zones);
```

Remove the `RefreshCw` "Server Sync: Active" badge and the "Record All Streams" button from the header (lines ~50-58) — keep only the "Cameras Online" badge. The header `<div className="flex flex-wrap items-center gap-2.5">` should contain only:

```tsx
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-surface border border-slate-200 px-3 py-2 text-xs font-semibold text-ink">
            <Activity size={14} className="text-green-500" /> Cameras Online: {onlineCount}/{cameras.length}
          </span>
```

Remove the "Add New Camera" dashed `<button>` (lines ~69-75) from the cameras grid.

Change `<CriticalAlerts />` to `<CriticalAlerts alerts={alerts} />`.

Remove now-unused icon imports (`Plus`, `Circle`, `RefreshCw`) from line 1, keeping `Activity`.

Also update `frontend/components/admin/monitoring/CameraCard.tsx` line 3 `import type { Camera, CamTone } from '@/lib/mock/monitoring';` → `import type { Camera, CamTone } from '@/lib/admin-view';` (so the F1 mock deletion doesn't break it).

- [ ] **Step 2: Type-check (covers E1, E2, E3)**

Run: `cd frontend && npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit E1+E2+E3**

```bash
git add frontend/lib/admin-view.ts frontend/components/admin/monitoring/CriticalAlerts.tsx frontend/components/admin/monitoring/ActivityStream.tsx frontend/components/admin/monitoring/CameraCard.tsx frontend/app/admin/monitoring/page.tsx
git commit -m "feat(fe): monitoring real alerts + activity; remove fake camera controls"
```

### Task E4: Detail page — remove fake buttons; delete dead CameraTopology

**Files:**
- Modify: `frontend/app/admin/monitoring/[slug]/page.tsx`
- Delete: `frontend/components/admin/monitoring/detail/CameraTopology.tsx`

- [ ] **Step 1: Remove the fake header buttons**

In `frontend/app/admin/monitoring/[slug]/page.tsx`, remove the `<div className="flex items-center gap-2.5">` block containing the "Switch Camera" and "Export Footage" buttons (lines ~40-47). Remove `RefreshCcw, Download` from the lucide import on line 3 (keep `ChevronRight`).

- [ ] **Step 2: Delete the dead component**

Run: `git rm frontend/components/admin/monitoring/detail/CameraTopology.tsx`

- [ ] **Step 3: Type-check**

Run: `cd frontend && npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add frontend/app/admin/monitoring/[slug]/page.tsx
git commit -m "chore(fe): remove fake CCTV controls and dead CameraTopology"
```

---

## Phase F — Remove mock files + final verification

### Task F1: Delete mock data files + grep gate

**Files:**
- Delete: `frontend/lib/mock/admin.ts`, `frontend/lib/mock/reports.ts`, `frontend/lib/mock/monitoring.ts`

- [ ] **Step 1: Confirm no remaining admin imports of the mock files**

Run: `cd frontend && grep -rn "lib/mock/\(admin\|reports\|monitoring\)" app components lib`
Expected: no matches. If any remain, fix the import before deleting.

- [ ] **Step 2: Delete the three mock files**

Run:
```bash
git rm frontend/lib/mock/admin.ts frontend/lib/mock/reports.ts frontend/lib/mock/monitoring.ts
```

(Leave `frontend/lib/mock/zones.ts` — out of scope, used by user-facing pages.)

- [ ] **Step 3: Type-check + lint**

Run: `cd frontend && npx tsc --noEmit && npm run lint`
Expected: no errors.

- [ ] **Step 4: Production build**

Run: `cd frontend && npm run build`
Expected: build succeeds, all admin routes compile.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore(fe): delete mock admin/reports/monitoring data"
```

### Task F2: Manual end-to-end verification

- [ ] **Step 1: Start backend + frontend**

Run: `cd frontend && npm run dev:all`
(Backend on :8000, Next on :3000.)

- [ ] **Step 2: Log in and check each page**

- Visit `/admin/login`, log in (`admin@parking.com` / `admin123` if seeded).
- `/admin/dashboard`: stat numbers equal the sum from `GET /api/zones`; SystemHealth shows real `X/Y online`; trend chart shows real curve or the "collecting history" empty state; activity shows `Slot … occupied/freed`.
- `/admin/reports`: stats reflect real occupancy; Peak Hour from trend; ZoneBreakdown matches zones; ActivityLogTable rows are slot/status/time; Export CSV downloads a file.
- `/admin/monitoring`: camera cards from zones; CriticalAlerts shows derived alerts or "All zones nominal"; ActivityStream real; no Record/Add/Sync controls.
- A camera detail page: no "Switch Camera"/"Export Footage" buttons; topology/stats/ROI still render.

- [ ] **Step 3: Confirm no fabricated values appear**

Grep the running UI mentally against this list — none should appear: license plates (`ABC-1234`), "Total Vehicles Today", CCTV "98% Live", latency ms, "Avg. Duration", "Turnover", "Maintenance Scheduled".

- [ ] **Step 4: Verify 401 path**

In devtools, clear `admin_token` from localStorage, reload `/admin/reports`. Expected: redirect to `/admin/login`.

---

## Self-Review Notes

- **Spec coverage:** trend rewrite (A), shared helper (B1), hooks (B2), dashboard widgets (C), reports widgets + export + stats (D), monitoring alerts/activity/controls + detail + dead code (E), mock deletion + grep gate (F). Filter bar: the reports redesign drops the hardcoded filter row entirely; date-range filtering is available via the hooks' `start`/`end` params but no UI control is added in v1 (YAGNI — history endpoint already returns most-recent 100). If a date picker is wanted, it is a follow-up.
- **Type consistency:** `SystemHealthVM`/`HealthItem` shared by `SystemHealth` (C3) and `SystemStatusCard` (D1); `AlertItem` shared by `deriveAlerts` (B1) and `CriticalAlerts` (E1); `Camera`/`CamTone` moved to `admin-view` and consumed by `monitoring/page.tsx` + `CameraCard.tsx`.
- **CameraCard note:** `components/admin/monitoring/CameraCard.tsx` imports `Camera, CamTone` from `lib/mock/monitoring`. Task E3 moves those types to `admin-view`; **also update `CameraCard.tsx`'s import** to `@/lib/admin-view` (add to E3 Step 1 staging) so F1 deletion doesn't break it.
```
