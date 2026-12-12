# UX and information architecture (Phase 4)

**Activate:** Modes A, B, C, G whenever structure, flow or state design is in scope.

## 1. Order of work

1. **Jobs to be done:** top 3 user goals and the one primary action per screen.
2. **Information architecture:** inventory content/entities → group by user mental model → name with the user's words → depth ≤3 clicks for core tasks. Navigation pattern by size: ≤5 destinations top/tab bar; 6-12 sidebar; >12 grouped sidebar + search/command palette.
3. **Journeys:** write each key flow as steps with states (entry, success, error, empty, interrupted). Remove steps before adding UI.
4. **Screen inventory and hierarchy:** for each screen, primary action, secondary actions, and what is hidden behind progressive disclosure.
5. **States:** design these before polish, they carry most real-world quality.

## 2. State checklist (BLOCK if a core flow lacks them)

| State | Requirements |
|---|---|
| Loading | skeleton matching layout (no spinners >1s without context); reserve space (no CLS) |
| Empty | explains what goes here, one action to fill it; never a blank panel |
| Error | what happened, why if known, how to fix, retry; preserves user input; never blames |
| Success | confirms what changed, offers next step; undo preferred to confirm dialogs |
| Partial/offline | stale-while-revalidate hint; queued actions marked |
| Permission denied | says who can grant it |
| Long/overflowing content | truncation rules, wrapping, tooltip/expand |
| Destructive | specific verb label ("Delete project"), consequence stated, undo or typed confirmation for irreversible |

## 3. Forms

Visible labels (not placeholders), one column by default, group related fields, mark optional rather than required, correct `type`/`inputmode`/`autocomplete`, validate on blur and on submit, inline errors adjacent plus a summary with focus moved to it, keep values after errors, disable-submit only with explanation, show password toggle, don't block paste. Multi-step: progress, back, save draft.

## 4. Onboarding and activation

Defer account creation until value is shown when possible; one question per step; skip allowed; checklist tied to real activation events; empty states do the teaching. No product tours that cover the UI on first load.

## 5. Microinteractions and feedback

Immediate acknowledgement (<100ms) for every action; optimistic updates with rollback; toasts for non-blocking confirmations (not for errors needing action); keyboard shortcuts for frequent actions with discoverable hints; focus management after dialog close, route change and deletion.

## 6. Navigation and wayfinding

Current location always marked (`aria-current`); breadcrumbs for depth >2; search with recent/suggestions; stable URLs for state (filters, tabs, selected item); back button never broken.

## 7. Copy (UX writing)

Verbs on buttons ("Save changes", not "Submit"); sentence case; plain language (grade 8 or lower for public/healthcare); error messages say what to do next; consistent terms (one noun per concept); no humour in error states for serious domains. Use `design-skills:ux-writing` / `ux-copy` skills if present.

## 8. Heuristic review quick list

Visibility of status · match with real world · user control/undo · consistency · error prevention · recognition over recall · flexibility for experts · minimal design · error recovery · help. Rate each flow 0-2 and list evidence.

## 9. Tools

Optional UX skills (design-skills, vectorlab-ux-skills, ux-ui-audit) can run heuristic evaluation, journey mapping and research plans. Use them if installed; this file is the fallback.
