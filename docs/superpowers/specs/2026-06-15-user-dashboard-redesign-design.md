# User Dashboard Redesign — Design Spec

**Date:** 2026-06-15
**Scope:** Phase 1 (UI only). Redesign the user-side **Dashboard** page to match the Figma "DinusPark" design. Map and Contact pages are out of scope (later). Backend/DB wiring is Phase 2.

## Goal

Rebuild the public/user dashboard so it visually matches the Figma design exactly:
- Light theme (replacing the current dark slate/indigo glassmorphism theme).
- Top navigation bar + left "Campus Zones" sidebar shell.
- 3 summary metric cards.
- Parking visualization panel with two switchable views: **Schematic** (slot grid) and **Animated** (isometric scene with per-slot cars).

Phase 1 uses **mock data** in the frontend. Real backend/WebSocket wiring happens in Phase 2.

## Source of truth

Figma: https://www.figma.com/design/BrI2rsH9pM5Hsiiwqu3sbC/DinusPark (fileKey `BrI2rsH9pM5Hsiiwqu3sbC`).
Screenshots saved in `docs/asset/`: `dash-user-style1.png` (Schematic), `dash-user-style2.png` (Animated, occupied), `dash-user-style2-kosong.png` (Animated, empty).
Assets: `docs/asset/DinusPark.svg` (logo), `anim_parking.svg` (isometric lot), `mobil1.svg`–`mobil4.svg` (cars).

## Design decisions (confirmed)

1. **Data:** Mock in frontend for Phase 1; wire to backend in Phase 2.
2. **Routes:** `/` = dashboard, `/map`, `/contact`. Admin stays separate at `/admin/*` (untouched this phase).
3. **Animated View:** Dynamic per-slot — cars appear/disappear per slot based on occupancy.
4. **Scope now:** Full user dashboard (shell + 3 cards + Schematic + Animated + legend + toggle).

## Visual reference (from Figma)

**Shell (shared across all dashboard variants):**
- **Top bar:** DinusPark logo (left) · center nav `Dashboard · Map · Contact` (active link underlined) · `● Live Status` pill (green dot) on right.
- **Left sidebar:** header "Campus Zones / Select Location"; location list with icons — **Gate 1** (active = solid navy), Building A, Computer Science, Engineering, Library.
- **Main content:** 3 summary cards row, then the parking panel.

**Summary cards:**
- AVAILABLE SLOTS — big number `42` + `/ 60 total`, navy progress bar.
- OCCUPIED — `18` + `active sessions`, gray progress bar.
- OCCUPANCY RATE — `30%`, gold progress bar + red `LOW DEMAND` badge.

**Parking panel:** title "Gate 1: North Parking Block" / subtitle "Real-time floor visualization". Right side: segmented toggle `Schematic View | Animated View` + `Filter Views` button (navy). Legend below: `● Available (navy) ● Occupied (gray) ● Reserved (gold)`.

**Schematic View:** grid of vertical rounded slot cards, 2 rows. States:
- Available = solid navy fill + check-circle icon.
- Occupied = light gray fill + car icon.
- Reserved = gold fill + lock icon.
- Column labels on top (A-02, A-10, A-04, …), large faint "FLOOR 01" watermark behind grid, row label (B-01) bottom-left.

**Animated View:** isometric 3D parking lot scene (building + lot). Cars rendered per occupied slot. Empty state = no cars.

**Palette (approx, finalize via MCP `get_variable_defs`):** primary navy `#1D4ED8`-ish, accent gold `#F5B800`, occupied slate gray, page bg `#F8FAFC`, cards white, dark navy text, red badge, green live dot. Font: clean sans (Inter/Poppins — confirm via MCP).

## Architecture

### Routes (Next.js 16 App Router)
```
app/
  layout.tsx                 # root: fonts + globals.css (light theme)
  (user)/
    layout.tsx               # UserShell = UserTopNav + CampusSidebar + content slot
    page.tsx                 # Dashboard  ->  /
    map/page.tsx             # /map  (placeholder this phase)
    contact/page.tsx         # /contact (placeholder this phase)
  admin/                     # unchanged this phase
```
`(user)` is a route group sharing the shell layout. Map/Contact get minimal placeholder pages so nav links resolve.

### Components (`components/user/`)
| Component | Responsibility | Depends on |
|-----------|----------------|------------|
| `UserTopNav` | logo, center nav links (active state via pathname), Live Status pill | next/link, usePathname |
| `CampusSidebar` | render zone list, highlight active zone, emit zone selection | zone data, active-zone state |
| `SummaryCard` | one metric: label, value, optional unit, progress bar (color variant), optional badge | — |
| `SummaryRow` | lays out 3 SummaryCards from summary object | SummaryCard |
| `ParkingPanel` | panel header (zone title/subtitle), ViewToggle, Filter button, Legend, renders active view | ViewToggle, Legend, SchematicView, AnimatedView |
| `ViewToggle` | segmented control Schematic/Animated; controlled | — |
| `Legend` | static legend of 3 statuses | tokens |
| `SchematicView` | slot grid (rows), FLOOR watermark, column/row labels | SlotCard |
| `SlotCard` | single slot; renders by status (available/occupied/reserved) with icon | lucide-react icons |
| `AnimatedView` | isometric base scene + absolutely-positioned car SVGs at slot coords for occupied slots | anim_parking.svg, mobil SVGs, coord map |

### Data model & mock (`types/parking.ts`, `lib/mock/zones.ts`)
```ts
type SlotStatus = 'available' | 'occupied' | 'reserved';
interface Slot { id: string; status: SlotStatus; coord?: { x: number; y: number }; } // coord = % position in isometric scene
interface Zone { id: string; name: string; block: string; capacity: number; slots: Slot[]; }
interface ZoneSummary { available: number; occupied: number; reserved: number; total: number; capacity: number; occupancyRate: number; }
```
- Mock: 5 zones. Gate 1 fully populated with realistic slot mix + coords for animated view. Other zones lighter (enough to switch and show different numbers).
- `ZoneSummary` derived from a zone's slots (pure function `summarize(zone)`).
- Demand badge logic: occupancyRate < 40 = "LOW DEMAND", 40–75 = "MODERATE", >75 = "HIGH DEMAND" (colors accordingly). Confirm thresholds during impl; default to this.

### State (Phase 1)
- Active zone + active view held in the Dashboard page via `useState` (or a small context if sidebar/panel need to share). Mock data imported statically. No network calls. Real-time/WS deferred to Phase 2.

### Design tokens (`app/globals.css`, Tailwind v4 `@theme`)
- Define brand + status colors, surface/bg, and font family as CSS custom properties under `@theme` so they're usable as Tailwind utilities (`bg-brand-navy`, `text-brand-gold`, etc.).
- Replace the current dark-theme tokens. Remove `prefers-color-scheme: dark` override (design is light).
- Values placeholder from screenshot now; finalize exact hex/font via one MCP `get_variable_defs` call when rate limit resets.

## Animated View — dynamic per-slot detail

- Base: isometric lot rendered from `anim_parking.svg` (as background image or inline SVG) inside a positioned container.
- Each occupied slot draws a car (`mobil1-4.svg`, picked deterministically per slot id for variety) absolutely positioned at `slot.coord` (percent-based x/y over the scene container) so it scales responsively.
- Available/reserved slots render no car (reserved may get a subtle marker — optional, confirm).
- Coords are authored manually for Gate 1 to match the scene. Other zones can reuse a generic layout or show the empty scene.
- Risk: precise car placement needs the scene's slot geometry. If `anim_parking.svg` slot positions are unclear, may request a higher-detail asset or annotate coords iteratively.

## Out of scope (this spec)
- Map page, Contact page content (placeholders only).
- Admin redesign.
- Backend changes (zones, reserved status, capacity) — Phase 2.
- Real-time WebSocket wiring — Phase 2.
- Filter Views functionality (button present, behavior deferred — confirm if it should do anything now).

## Pre-implementation note
Per `frontend/AGENTS.md`: read relevant guides in `node_modules/next/dist/docs/` before writing frontend code (Next.js 16 has breaking changes vs training data). Tailwind v4 uses CSS `@theme` config — no `tailwind.config.js`.

## Success criteria
- `/` renders the redesigned light-theme dashboard matching the Figma screenshots (shell, 3 cards, both views, legend, toggle).
- Switching sidebar zones updates panel title + summary numbers + slot grid.
- Switching Schematic/Animated swaps the visualization.
- Animated view shows cars on occupied slots, none on empty.
- No regressions to admin routes.
- Responsive: desktop-first matching Figma (1280); sensible stacking on smaller widths.
