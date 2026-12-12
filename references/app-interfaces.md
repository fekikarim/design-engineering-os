# App interfaces: SaaS, enterprise, dashboards, data visualisation, healthcare

**Activate:** archetypes enterprise-saas, fintech-dashboard, internal-admin, healthcare, developer-tool.

## 1. Principles

Speed and clarity beat spectacle. The interface is judged by time-to-task, error rate, and calm at 4pm on day 200. Motion ceiling is `subtle`. No marketing devices (hero gradients, scroll effects, mascots) inside the app.

## 2. Layout and navigation

- App shell: left sidebar (collapsible, 220-264px) or top bar; command palette (⌘K) once there are >10 destinations or actions; breadcrumbs; persistent page header with title, status, primary action.
- Density modes (comfortable/compact); table rows 32-40px compact, 48 comfortable; 14px base text is acceptable, never below 12px.
- Settings: grouped, searchable, each group saves independently or has a clear save bar.
- Multi-tenant: workspace switcher visible; permissions explained, not hidden.

## 3. Tables and lists (the core of most SaaS)

Sticky header, sortable columns with `aria-sort`, resizable/hideable columns for wide data, right-align numbers with tabular figures, row selection with bulk-action bar, persistent filters in URL, server-side pagination or virtualised infinite scroll for >200 rows, empty/filtered-empty/error states, keyboard nav (arrow keys, space select, enter open), column truncation with tooltip, export. Never make the whole row a link if it contains actions.

## 4. Dashboards

1. Start from the 3-5 decisions the viewer makes, then pick metrics. Lead with the answer ("Revenue is down 8% vs last week") not the chart.
2. KPI cards: value, unit, delta with direction **and** sign/arrow (not colour only), comparison period, sparkline optional.
3. One filter bar (date range, segment) applying to all widgets; show the active scope.
4. Group by question, not by data source. 8-12 widgets max per view; drill-down for detail.
5. Real-time: show "updated Ns ago", don't animate every tick.

## 5. Data visualisation

- Chart choice: comparison → bars; trend → line; part-to-whole (≤5 parts) → stacked bar or donut with labels; distribution → histogram/box; relationship → scatter; flow → Sankey sparingly; geography only when location matters. Avoid 3D, dual axes, pie >5 slices.
- Bars start at zero. Lines may not, but say so. Label units, time zone, and range.
- Colour: categorical palette ≤8, colour-blind-safe (test with simulation), plus direct labels or patterns; sequential palette for magnitude; diverging only with a meaningful midpoint. Semantic colours (red/green) always paired with icon/text.
- Interaction: tooltip on hover **and** focus; keyboard-reachable data points; legend toggles; zoom/brush for time series; consistent hover across linked charts.
- Accessibility: `role="img"` + `aria-label` summary, and a data table alternative (toggle or `<details>`); don't rely on tooltip for the only access to values.
- Performance: aggregate server-side, downsample >2k points, canvas/WebGL over SVG for >5k marks, debounce resize.
- Use the `dataviz` skill when available for palette validation.

## 6. Forms and workflows in apps

Inline edit for single fields; drawers for contextual edits; dialogs for short confirmations; full pages for complex creation. Autosave with visible status; optimistic UI; undo over confirm. Bulk operations show a preview and result summary.

## 7. Healthcare / clinical-adjacent interfaces

- **Contrast AAA for body text (7:1)**, large touch targets (≥44px), generous spacing, 16-18px minimum body, plain language (reading grade ≤8), no jargon without explanation.
- Motion `subtle` at most; no auto-playing media; no experimental layouts; no dark patterns; no urgency timers.
- Privacy and consent visible at the point of data entry; show what is shared and with whom; no tracking scripts on sensitive pages without consent.
- Never present unverified clinical claims, certifications (HIPAA, GDPR, ISO), prices or reviews as facts. Use clearly marked placeholders or the client's real data.
- Errors never lose entered data; session timeouts warn and preserve; appointment/medication flows confirm with a summary and a way to correct.
- Accessibility beyond WCAG: support text zoom 200%+, high-contrast mode, screen reader labelling of status (not colour), clear focus, simple language toggle if multilingual.
- Emergency pathways ("If this is an emergency, call …") visible and unobstructed where the product is patient-facing.
- Regulated contexts (HIPAA, GDPR, MDR): flag to the user that compliance is a legal/engineering matter this skill does not certify.

## 8. Fintech additions

Tabular numerals, currency/locale formatting, clear fee display before commitment, explicit confirmation for money movement with summary, irreversible-action warnings, no gamification of risk, security signals (last login, device) without fake badges.

## 9. Developer tools

Monospace for code/IDs, themeable syntax highlighting with contrast-checked tokens, copy buttons, keyboard-first, real command output rather than fake terminals, docs-like clarity, dark by default but light supported.

## 10. Resource use

`ui-ux-pro-max` (dashboard/enterprise styles and chart guidance), `impeccable` (critique/polish/harden), `emil-design-eng` (interaction polish), `21st.dev` and shadcn (tables, sidebars, command palette structure), `Astryx` only if the project is React 19 and unstyled/greenfield, `context7` for library APIs (TanStack Table, Recharts, etc.).
