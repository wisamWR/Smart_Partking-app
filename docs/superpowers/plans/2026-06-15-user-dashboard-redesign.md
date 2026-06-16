# User Dashboard Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the user-side dashboard at `/` to match the Figma "DinusPark" light-theme design — top nav + campus-zone sidebar shell, 3 summary cards, and a parking panel with switchable Schematic (slot grid) and Animated (isometric, per-slot cars) views, driven by frontend mock data.

**Architecture:** Next.js 16 App Router with a `(user)` route group sharing a shell layout (UserTopNav + CampusSidebar). Dashboard page holds active-zone + active-view state and feeds mock data into focused presentational components under `components/user/`. Tailwind v4 `@theme` design tokens drive a light theme. Pure helpers (`summarize`, demand badge, car picker) are isolated for easy Phase 3 testing.

**Tech Stack:** Next.js 16, React 19, TypeScript, Tailwind CSS v4 (CSS `@theme`), lucide-react, SVG assets (`docs/asset/`).

---

## Conventions & deviations (read first)

- **Not a git repo** (`git rev-parse` fails). Replace "commit" with a **checkpoint**: run typecheck + lint, visually compare to the screenshot, then pause for review. If the user later runs `git init`, convert checkpoints to commits.
- **Testing is Phase 3** (user's explicit phasing). Phase 1 verification = `npx tsc --noEmit` (typecheck), `npm run lint`, and visual compare against `docs/asset/dash-user-*.png` in the browser. No test runner is installed; do **not** add one this phase. Keep pure logic in small exported functions so Phase 3 can test them.
- **Next.js 16:** before writing any component, read the relevant guide(s) in `frontend/node_modules/next/dist/docs/` (mandated by `frontend/AGENTS.md`). Pay attention to route groups, `layout.tsx`, metadata, and `next/font` usage which may differ from training data.
- **Tailwind v4:** config lives in `app/globals.css` via `@import "tailwindcss"` + `@theme`. There is no `tailwind.config.js`. Custom tokens defined in `@theme` become utilities (e.g. `--color-brand-navy` → `bg-brand-navy`).
- **Assets:** copy needed SVGs from `docs/asset/` into `frontend/public/` so the browser can serve them. Source assets: `DinusPark.svg`, `anim_parking.svg`, `mobil1.svg`–`mobil4.svg`.
- **Run dir:** all `npm`/`npx` commands run from `frontend/`.
- **Colors are placeholder** from the screenshots; a follow-up MCP `get_variable_defs` call (when Figma rate limit resets) refines exact hex/font. Build against the placeholder tokens so the refinement is a one-file change.

---

## File Structure

**Create:**
- `frontend/app/(user)/layout.tsx` — user shell (TopNav + Sidebar + content slot), holds shared active-zone state via context.
- `frontend/app/(user)/page.tsx` — Dashboard page (`/`).
- `frontend/app/(user)/map/page.tsx` — placeholder.
- `frontend/app/(user)/contact/page.tsx` — placeholder.
- `frontend/components/user/UserTopNav.tsx`
- `frontend/components/user/CampusSidebar.tsx`
- `frontend/components/user/SummaryCard.tsx`
- `frontend/components/user/SummaryRow.tsx`
- `frontend/components/user/ParkingPanel.tsx`
- `frontend/components/user/ViewToggle.tsx`
- `frontend/components/user/Legend.tsx`
- `frontend/components/user/SchematicView.tsx`
- `frontend/components/user/SlotCard.tsx`
- `frontend/components/user/AnimatedView.tsx`
- `frontend/lib/zones.ts` — zone context + helpers (`summarize`, `demandLevel`, `carForSlot`).
- `frontend/lib/mock/zones.ts` — mock zone data.
- `frontend/public/dinuspark.svg`, `frontend/public/anim_parking.svg`, `frontend/public/mobil1.svg`..`mobil4.svg` — copied assets.

**Modify:**
- `frontend/app/globals.css` — replace dark tokens with light-theme `@theme` tokens.
- `frontend/app/layout.tsx` — fonts + metadata (title "DinusPark", remove dark assumptions).
- `frontend/types/parking.ts` — add `SlotStatus` (add `reserved`), `Slot`, `Zone`, `ZoneSummary`.

**Delete:**
- `frontend/app/page.tsx` — old dark public dashboard (replaced by `(user)/page.tsx`). Its components (`StatsCard`, `ParkingGrid`, `OccupancyChart`, `DeviceStatus`) stay — admin still imports them.

---

## Task 1: Design tokens + light theme

**Files:**
- Modify: `frontend/app/globals.css`
- Modify: `frontend/app/layout.tsx`
- Create: `frontend/public/dinuspark.svg` (copy of `docs/asset/DinusPark.svg`)

- [ ] **Step 1: Copy logo asset**

```bash
cp docs/asset/DinusPark.svg frontend/public/dinuspark.svg
```

- [ ] **Step 2: Replace globals.css with light-theme tokens**

Replace the entire file with:

```css
@import "tailwindcss";

@theme {
  /* Brand */
  --color-brand-navy: #1d4ed8;
  --color-brand-navy-deep: #1e3a8a;
  --color-brand-gold: #f5b800;

  /* Surfaces */
  --color-page: #f4f6fb;
  --color-surface: #ffffff;
  --color-sidebar: #ffffff;

  /* Slot / status */
  --color-status-available: #1d4ed8;
  --color-status-occupied: #cbd5e1;
  --color-status-reserved: #f5b800;

  /* Text */
  --color-ink: #0f172a;
  --color-ink-muted: #64748b;
  --color-ink-faint: #94a3b8;

  /* Feedback */
  --color-live: #22c55e;
  --color-demand-low: #ef4444;

  --font-sans: var(--font-app-sans);
}

html, body {
  background: var(--color-page);
  color: var(--color-ink);
}
```

(Note: exact hex refined later via MCP `get_variable_defs`.)

- [ ] **Step 3: Update root layout fonts + metadata**

In `frontend/app/layout.tsx`: set `metadata.title = "DinusPark"`, `metadata.description = "Smart Parking Detection — DinusPark"`. Swap the font to one matching the design (default to `Inter` from `next/font/google` with `variable: "--font-app-sans"`); keep the `node_modules/next/dist/docs/` font guidance in mind. Body className keeps `min-h-full flex flex-col` and applies the font variable. Set `<html lang="id">`.

- [ ] **Step 4: Verify**

Run: `cd frontend && npx tsc --noEmit`
Expected: no errors. (CSS not type-checked; this confirms layout.tsx edits compile.)

- [ ] **Step 5: Checkpoint** — note tokens + theme done; proceed.

---

## Task 2: Types, mock data, and pure helpers

**Files:**
- Modify: `frontend/types/parking.ts`
- Create: `frontend/lib/zones.ts`
- Create: `frontend/lib/mock/zones.ts`

- [ ] **Step 1: Extend types**

In `frontend/types/parking.ts` add (keep existing `IngestPayload`, `ParkingSummary` for compatibility):

```ts
export type SlotStatus = 'available' | 'occupied' | 'reserved';

export interface Slot {
  id: string;                 // e.g. "A-02"
  status: SlotStatus;
  coord?: { x: number; y: number }; // percent position over animated scene
}

export interface Zone {
  id: string;                 // "gate-1"
  name: string;               // "Gate 1"
  icon: string;               // lucide icon name key (see CampusSidebar)
  block: string;              // "North Parking Block"
  capacity: number;           // e.g. 60
  slots: Slot[];
}

export interface ZoneSummary {
  available: number;
  occupied: number;
  reserved: number;
  total: number;              // slots.length
  capacity: number;
  occupancyRate: number;      // 0-100, rounded
}

export type DemandLevel = 'low' | 'moderate' | 'high';
```

- [ ] **Step 2: Pure helpers**

Create `frontend/lib/zones.ts`:

```ts
import { Zone, ZoneSummary, DemandLevel, Slot } from '@/types/parking';

export function summarize(zone: Zone): ZoneSummary {
  const available = zone.slots.filter((s) => s.status === 'available').length;
  const occupied = zone.slots.filter((s) => s.status === 'occupied').length;
  const reserved = zone.slots.filter((s) => s.status === 'reserved').length;
  const total = zone.slots.length;
  const occupancyRate = total > 0 ? Math.round((occupied / total) * 100) : 0;
  return { available, occupied, reserved, total, capacity: zone.capacity, occupancyRate };
}

export function demandLevel(occupancyRate: number): DemandLevel {
  if (occupancyRate < 40) return 'low';
  if (occupancyRate <= 75) return 'moderate';
  return 'high';
}

const CARS = ['/mobil1.svg', '/mobil2.svg', '/mobil3.svg', '/mobil4.svg'];

export function carForSlot(slot: Slot): string {
  // deterministic pick from slot id for visual variety
  let h = 0;
  for (const ch of slot.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return CARS[h % CARS.length];
}
```

- [ ] **Step 3: Mock data**

Create `frontend/lib/mock/zones.ts` exporting `const ZONES: Zone[]`. Requirements:
- 5 zones: `gate-1` (name "Gate 1", icon "gate"), `building-a` ("Building A", icon "building"), `computer-science` ("Computer Science", icon "cpu"), `engineering` ("Engineering", icon "cog"), `library` ("Library", icon "book").
- `gate-1`: block "North Parking Block", capacity 60. Slots: 18 entries labeled `A-01`..`A-09` (top row) and `B-01`..`B-09` (bottom row) with a realistic mix (~10 available, ~6 occupied, ~2 reserved) matching the screenshot pattern (A-02/A-10 occupied, A-07 reserved, etc.). Each slot has a `coord` (percent x/y) for the animated scene — author values spread across two rows (top row y≈40, bottom row y≈70, x stepped 8→92).
- Other zones: 6–12 slots each, varied mix, capacity sensible; `coord` optional (animated view can show empty scene for these).
- Export `const ZONES` and `export default ZONES`.

Author the full array literal (no placeholders). Keep ids zero-padded consistent (`A-01`).

- [ ] **Step 4: Verify**

Run: `cd frontend && npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 5: Checkpoint.**

---

## Task 3: Shell — route group, context, TopNav, Sidebar, placeholders

**Files:**
- Create: `frontend/lib/zones.ts` already has helpers; add context here OR create `frontend/app/(user)/layout.tsx` with context.
- Create: `frontend/app/(user)/layout.tsx`
- Create: `frontend/components/user/UserTopNav.tsx`
- Create: `frontend/components/user/CampusSidebar.tsx`
- Create: `frontend/app/(user)/map/page.tsx`
- Create: `frontend/app/(user)/contact/page.tsx`
- Delete: `frontend/app/page.tsx`

- [ ] **Step 1: Zone context**

Add to `frontend/lib/zones.ts` (append):

```ts
'use client';
import { createContext, useContext, useState, ReactNode } from 'react';
import ZONES from '@/lib/mock/zones';

interface ZoneCtx {
  zones: Zone[];
  activeZoneId: string;
  setActiveZoneId: (id: string) => void;
  activeZone: Zone;
}

const Ctx = createContext<ZoneCtx | null>(null);

export function ZoneProvider({ children }: { children: ReactNode }) {
  const [activeZoneId, setActiveZoneId] = useState(ZONES[0].id);
  const activeZone = ZONES.find((z) => z.id === activeZoneId) ?? ZONES[0];
  return <Ctx.Provider value={{ zones: ZONES, activeZoneId, setActiveZoneId, activeZone }}>{children}</Ctx.Provider>;
}

export function useZones() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useZones must be used within ZoneProvider');
  return c;
}
```

Note: the pure helpers (`summarize` etc.) at the top of the file are server-safe; the `'use client'` directive must be at the very top of the file for the context to work. Restructure: put `'use client'` as line 1, keep helpers and context together (helpers remain importable by client components). If a server component ever needs `summarize`, move helpers to a separate `lib/summary.ts`. For Phase 1 all consumers are client components, so a single client file is fine.

- [ ] **Step 2: UserTopNav**

Create `frontend/components/user/UserTopNav.tsx` (`'use client'`): left = `dinuspark.svg` via `next/image` or `<img>` + wordmark; center = nav links Dashboard (`/`), Map (`/map`), Contact (`/contact`) with active underline via `usePathname()`; right = "Live Status" pill with green dot. Match screenshot: white bar, subtle bottom border, navy active link with underline. Use brand tokens.

- [ ] **Step 3: CampusSidebar**

Create `frontend/components/user/CampusSidebar.tsx` (`'use client'`): header "Campus Zones" + "Select Location" muted subtitle. Maps `zones` from `useZones()`; each row shows an icon (map `zone.icon` → lucide component via a local record: gate→`DoorOpen`, building→`Building2`, cpu→`Cpu`, cog→`Cog`, book→`BookOpen`) + name. Active zone = solid navy rounded button (white text); inactive = muted text, hover light. `onClick` → `setActiveZoneId(zone.id)`.

- [ ] **Step 4: Shell layout**

Create `frontend/app/(user)/layout.tsx`:

```tsx
import { ZoneProvider } from '@/lib/zones';
import UserTopNav from '@/components/user/UserTopNav';
import CampusSidebar from '@/components/user/CampusSidebar';

export default function UserLayout({ children }: { children: React.ReactNode }) {
  return (
    <ZoneProvider>
      <div className="min-h-screen flex flex-col bg-page text-ink">
        <UserTopNav />
        <div className="flex flex-1">
          <aside className="w-72 shrink-0 border-r border-slate-200 bg-sidebar hidden md:block">
            <CampusSidebar />
          </aside>
          <main className="flex-1 p-6 md:p-8">{children}</main>
        </div>
      </div>
    </ZoneProvider>
  );
}
```

- [ ] **Step 5: Placeholder pages**

`frontend/app/(user)/map/page.tsx` and `contact/page.tsx`: simple client/server component returning a heading "Map" / "Contact" + "Coming soon" muted text. Keeps nav links valid.

- [ ] **Step 6: Remove old root page**

```bash
rm frontend/app/page.tsx
```

(`(user)/page.tsx` created in Task 8 provides `/`. Until then `/` 404s — acceptable mid-build.)

- [ ] **Step 7: Verify**

Run: `cd frontend && npx tsc --noEmit && npm run lint`
Expected: no errors. Then `npm run dev`, open `/map` → shows placeholder with shell (topnav + sidebar). Sidebar zone clicks change the active highlight.

- [ ] **Step 8: Checkpoint** — compare shell chrome (topnav + sidebar) against `dash-user-style1.png`.

---

## Task 4: Summary cards

**Files:**
- Create: `frontend/components/user/SummaryCard.tsx`
- Create: `frontend/components/user/SummaryRow.tsx`

- [ ] **Step 1: SummaryCard**

Create `frontend/components/user/SummaryCard.tsx`. Props:

```ts
interface SummaryCardProps {
  label: string;            // "AVAILABLE SLOTS"
  value: string;            // "42"
  unit?: string;            // "/ 60 total"
  icon: React.ReactNode;
  barColor: 'navy' | 'gray' | 'gold';
  barPercent: number;       // 0-100
  badge?: { text: string; tone: 'low' | 'moderate' | 'high' };
}
```
White rounded card, soft shadow, border `border-slate-200`. Top row: uppercase muted label + small icon chip (top-right). Big bold value + smaller muted unit inline. Bottom: thin rounded progress track (`bg-slate-100`) with fill colored per `barColor` (navy/gray/gold tokens), width = `barPercent`. If `badge`, render small pill right of value (low=red bg/text, etc.). Match screenshot spacing.

- [ ] **Step 2: SummaryRow**

Create `frontend/components/user/SummaryRow.tsx`. Props: `{ summary: ZoneSummary }`. Computes the 3 cards:
- Available: value=`available`, unit=`/ ${capacity} total`, barColor navy, barPercent=`available/capacity*100`, icon `CheckCircle2`.
- Occupied: value=`occupied`, unit="active sessions", barColor gray, barPercent=`occupied/capacity*100`, icon `Car`.
- Occupancy Rate: value=`${occupancyRate}%`, barColor gold, barPercent=`occupancyRate`, icon `TrendingUp`, badge from `demandLevel(occupancyRate)` → text "LOW DEMAND"/"MODERATE"/"HIGH DEMAND".
Layout: `grid grid-cols-1 md:grid-cols-3 gap-5`.

- [ ] **Step 3: Verify**

Run: `cd frontend && npx tsc --noEmit`
Expected: no errors. (Visual check happens in Task 8 once page wires them.)

- [ ] **Step 4: Checkpoint.**

---

## Task 5: Panel chrome — Legend, ViewToggle, ParkingPanel

**Files:**
- Create: `frontend/components/user/Legend.tsx`
- Create: `frontend/components/user/ViewToggle.tsx`
- Create: `frontend/components/user/ParkingPanel.tsx`

- [ ] **Step 1: Legend**

Create `frontend/components/user/Legend.tsx`: a pill/row showing three dot+label pairs — Available (navy dot), Occupied (gray dot), Reserved (gold dot). Small, muted text, matches screenshot.

- [ ] **Step 2: ViewToggle**

Create `frontend/components/user/ViewToggle.tsx`. Props:

```ts
type ViewMode = 'schematic' | 'animated';
interface ViewToggleProps { mode: ViewMode; onChange: (m: ViewMode) => void; }
```
Segmented control: rounded container `bg-slate-100 p-1`, two buttons; active = white/navy text shadow, inactive = muted. Labels "Schematic View" / "Animated View". Export the `ViewMode` type.

- [ ] **Step 3: ParkingPanel**

Create `frontend/components/user/ParkingPanel.tsx` (`'use client'`). Props: `{ zone: Zone }`. Internal `useState<ViewMode>('schematic')`. Layout:
- Header row: left = title `${zone.name}: ${zone.block}` + subtitle "Real-time floor visualization"; right = `<ViewToggle>` + `Filter Views` button (navy, `Filter` icon). The Filter button is non-functional this phase (`onClick` no-op or `aria-disabled`; add a `title="Coming soon"`).
- `<Legend />` row.
- Body: `mode === 'schematic' ? <SchematicView zone={zone}/> : <AnimatedView zone={zone}/>`.
- Card container: white, rounded-2xl, border, padding.

Import `SchematicView` and `AnimatedView` (created next tasks). To keep this task compiling before those exist, create minimal stub files for them now returning `null`, to be filled in Tasks 6–7. (Stubs: `export default function SchematicView({ zone }: { zone: Zone }) { return null; }` etc.)

- [ ] **Step 4: Verify**

Run: `cd frontend && npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 5: Checkpoint.**

---

## Task 6: Schematic View — slot grid

**Files:**
- Create/replace: `frontend/components/user/SlotCard.tsx`
- Create/replace: `frontend/components/user/SchematicView.tsx` (replaces stub)

- [ ] **Step 1: SlotCard**

Create `frontend/components/user/SlotCard.tsx`. Props: `{ slot: Slot; label?: boolean }`. Vertical rounded card (`h-28 w-full rounded-2xl`), styled by status:
- available: `bg-brand-navy text-white`, icon `CheckCircle2`.
- occupied: `bg-status-occupied text-slate-500`, icon `Car`.
- reserved: `bg-brand-gold text-white`, icon `Lock`, small "RESERVED" caption above.
Center the icon. Match screenshot proportions.

- [ ] **Step 2: SchematicView**

Replace `frontend/components/user/SchematicView.tsx` stub. Props: `{ zone: Zone }`. Render:
- Outer panel with large faint "FLOOR 01" watermark centered behind (absolute, `text-slate-100 font-black text-7xl select-none`).
- Top row: slots whose id starts with "A", each with its id label above (small, navy, e.g. "A-02"); reserved slots show gold "RESERVED" label.
- Bottom row: slots whose id starts with "B"; row label "B-01" bottom-left.
- Grid: `grid grid-cols-9 gap-3` (or `grid-flow-col` per row); responsive `overflow-x-auto` on small screens.
Use `SlotCard`.

- [ ] **Step 3: Verify**

Run: `cd frontend && npx tsc --noEmit`
Expected: no errors. `npm run dev` → temporarily render `<SchematicView zone={ZONES[0]}/>` (or wait for Task 8). Compare grid to `dash-user-style1.png`: navy=available, gray+car=occupied, gold+lock=reserved, watermark visible.

- [ ] **Step 4: Checkpoint** — visual match against style1 screenshot.

---

## Task 7: Animated View — isometric scene + per-slot cars

**Files:**
- Create: `frontend/public/anim_parking.svg`, `frontend/public/mobil1.svg`..`mobil4.svg` (copied)
- Create/replace: `frontend/components/user/AnimatedView.tsx` (replaces stub)

- [ ] **Step 1: Copy assets**

```bash
cp docs/asset/anim_parking.svg frontend/public/anim_parking.svg
cp docs/asset/mobil1.svg frontend/public/mobil1.svg
cp docs/asset/mobil2.svg frontend/public/mobil2.svg
cp docs/asset/mobil3.svg frontend/public/mobil3.svg
cp docs/asset/mobil4.svg frontend/public/mobil4.svg
```

- [ ] **Step 2: AnimatedView**

Replace `frontend/components/user/AnimatedView.tsx` stub. Props: `{ zone: Zone }`. Render:
- A positioned container (`relative aspect-[16/9] w-full`) with `anim_parking.svg` as the base scene (`<img className="absolute inset-0 w-full h-full object-contain">`).
- For each slot with `status === 'occupied'` AND a `coord`, render a car image (`carForSlot(slot)`) absolutely positioned at `left: ${coord.x}%; top: ${coord.y}%` with `translate(-50%,-50%)` and a small width (e.g. `w-[6%]`). Available/reserved → no car.
- If the zone has no occupied slots (or no coords), show just the empty scene (matches `dash-user-style2-kosong.png`).
- Add a subtle transition on car appearance (`transition-opacity`).

- [ ] **Step 3: Verify**

Run: `cd frontend && npx tsc --noEmit`
Expected: no errors. `npm run dev`, switch panel to Animated (after Task 8): occupied slots show cars over the scene; toggling a zone with no occupancy shows the empty lot. Compare to `dash-user-style2.png` (occupied) and `dash-user-style2-kosong.png` (empty).

- [ ] **Step 4: Coord tuning** — cars likely won't land perfectly first try. Adjust each `coord` in `lib/mock/zones.ts` for Gate 1 against the screenshot until cars sit in stalls. If `anim_parking.svg` stall geometry is too ambiguous to place cars, STOP and ask the user for a higher-detail asset or a reference with marked stall positions.

- [ ] **Step 5: Checkpoint.**

---

## Task 8: Dashboard page wiring + responsive QA

**Files:**
- Create: `frontend/app/(user)/page.tsx`

- [ ] **Step 1: Dashboard page**

Create `frontend/app/(user)/page.tsx` (`'use client'`):

```tsx
'use client';
import { useZones, summarize } from '@/lib/zones';
import SummaryRow from '@/components/user/SummaryRow';
import ParkingPanel from '@/components/user/ParkingPanel';

export default function DashboardPage() {
  const { activeZone } = useZones();
  const summary = summarize(activeZone);
  return (
    <div className="flex flex-col gap-6">
      <SummaryRow summary={summary} />
      <ParkingPanel zone={activeZone} />
    </div>
  );
}
```

- [ ] **Step 2: Verify full page**

Run: `cd frontend && npx tsc --noEmit && npm run lint`
Expected: no errors. `npm run dev`, open `/`:
- Shell (topnav + sidebar) renders.
- 3 summary cards show Gate 1 numbers; occupancy badge reflects demand.
- Schematic view shows the slot grid; toggle switches to Animated (cars on occupied).
- Clicking a different zone in the sidebar updates title, summary numbers, and grid.

- [ ] **Step 3: Side-by-side compare**

Open `docs/asset/dash-user-style1.png` and the running `/` at desktop width (~1280). Compare: layout, spacing, colors, typography. Note diffs and fix className/token values. Repeat for style2 (Animated) and style2-kosong.

- [ ] **Step 4: Responsive pass**

Check narrow width: sidebar hides below `md` (acceptable for Phase 1) or collapses; summary cards stack; slot grid scrolls horizontally. Ensure no overflow/clipping. Desktop-first fidelity is the priority.

- [ ] **Step 5: Admin regression check**

Open `/admin/login` and `/admin/dashboard` — confirm they still render (old dark components untouched). The admin redesign is a later phase.

- [ ] **Step 6: Final checkpoint** — full dashboard matches Figma; report any remaining gaps (esp. exact colors/font pending MCP token refinement).

---

## Task 9: Token refinement (deferred / when Figma MCP available)

**Files:**
- Modify: `frontend/app/globals.css`

- [ ] **Step 1:** When Figma MCP rate limit resets, call `get_variable_defs` for nodeId `1:2` (fileKey `BrI2rsH9pM5Hsiiwqu3sbC`) to get exact color/spacing variables, and confirm the font from `get_design_context`/`get_metadata`.
- [ ] **Step 2:** Update the `@theme` hex values and `--font-app-sans` to match. Re-run the visual compare in Task 8 Step 3.
- [ ] **Step 3: Checkpoint.**

---

## Self-Review (completed)

- **Spec coverage:** shell/topnav/sidebar (T3), summary cards incl. demand badge (T4), panel + toggle + legend + filter button (T5), schematic + 3 statuses + watermark/labels (T6), animated dynamic per-slot (T7), routes `/`,`/map`,`/contact` (T3/T8), mock data + types incl. `reserved` (T2), light tokens (T1), responsive + admin regression (T8). Token refinement (T9) covers the "finalize via MCP" requirement. All spec sections mapped.
- **Open spec items resolved in plan:** demand thresholds defined (`demandLevel`); Filter Views = present but no-op this phase (T5 Step 3); reserved marker in animated = no car (T7). Flag these to the user at first checkpoint if different behavior is wanted.
- **Type consistency:** `Slot`, `Zone`, `ZoneSummary`, `SlotStatus`, `DemandLevel`, `ViewMode` defined once (T2/T5) and reused; `summarize`/`demandLevel`/`carForSlot` signatures stable across tasks.
- **Placeholder scan:** mock data array must be authored in full at T2 Step 3 (no literal "TODO"); component styling is iterated against screenshots — acceptable since pixel values come from the design, not invented.
- **Deviations noted:** no git (checkpoints), no test runner (testing is Phase 3), Next 16 docs read first.
