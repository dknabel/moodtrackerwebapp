# Mood Blanket Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Drew asked for the build to continue in-session, so it is carried out natively without a second approval stop.

**Goal:** Rebuild every screen of Mood Tracker+ around the mood blanket, keeping its data layer.

**Architecture:** Pure functions in `src/lib` decide colours, days, tracks and comparisons and are unit-tested. Components consume them and named Tailwind tokens. Old token names stay as aliases until the last task so the app works after each commit.

**Tech Stack:** React 19, TypeScript, Tailwind 4, Supabase, date-fns, Vitest. Adds `@fontsource-variable/familjen-grotesk`. Removes recharts and JetBrains Mono.

**Spec:** `docs/superpowers/specs/2026-12-28-mood-blanket-ui-redesign-design.md`; look and behaviour in the mockup beside it.

## Global Constraints

- Tokens, sizes, copy and colours are the spec's exact values. Colour means mood only.
- Sentence case. No uppercase or monospaced labels. No cards or shadows.
- 44px minimum target height. Inputs 16px. Reduced motion respected.
- An unanswered field is never written (already fixed on `fix/save-only-real-answers`).
- `/log/:date`, autosave with flush on leaving, safe-area insets, sign-in and notification logic keep working.
- Commit after each task on `feat/mood-blanket`. No push.

## Review Focus

1. A slider with an odd range (0 to 100, or -5 to 5): picker usable, right colour, right bar height. Tasks 2, 3, 5.
2. Nobody has a mood slider: no page breaks. Tasks 3, 4, 5.
3. More than 1,000 rows in a year: nothing missing. Task 1.
4. A brand-new account: History, Year and Charts show guidance, not a wall of gaps. Tasks 4, 5.
5. A save fails while scrolled down: the message is visible and can be retried. Task 3.

---

### Task 1: Load complete histories

**Files:** Create `src/lib/fetchAll.ts` + test. Modify `useLogs`, `useFieldValuesBulk`, `useMedicationLogsBulk`, `exportData` and their tests.

**Produces:** `fetchAllRows<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<{ data: T[] | null; error: { message: string } | null }>`, 1,000 per page. `useFieldValuesBulk(from, to, fieldId?)`.

- [ ] Test: 2,500 rows arrive complete in three requests with ranges 0–999, 1000–1999, 2000–2999; exactly 1,000 rows ends after one empty request; an error on page two returns `data: null` and the error.
- [ ] Implement. Each query orders by `date` then `id` so pages can't overlap.
- [ ] Suite passes; commit.

### Task 2: Mood colours, tokens, type and shared controls

**Files:** Create `src/lib/moodScale.ts` + test, `ui/Segmented.tsx`, `ui/ScaleInput.tsx`, `ui/Sheet.tsx` + tests. Modify `index.css`, `styles.ts`, `ConfirmDialog`, `Skeleton`, `ThemeProvider`, `index.html`.

**Produces:**
- `findMoodField(fields: CustomField[]): CustomField | null`
- `scalePosition(value: number, min: number, max: number): number` (0 to 1, clamped)
- `moodColor(position: number, isDark: boolean): { background: string; text: string }`
- `moodStyle(value: number, field: CustomField, isDark: boolean): CSSProperties` setting `--mood` and `--mood-text`, for the `mood-fill` utility
- `<ScaleInput label value min max lowLabel? highLabel? onChange(v: number | null)>`: numbered buttons up to 11 values, else a range; pressing the chosen value clears it
- `<Sheet title onClose>`; `<Segmented label options value onChange>`

- [ ] Tests: ten steps strictly lighter in each theme; text at least 4.5:1 on all ten; ends equal the spec's hex values; range 0–100 and -5–5; "mood" beats an earlier slider; archived mood ignored; ScaleInput clears, and uses a range above 11 values; theme follows device with no saved choice and a saved choice wins.
- [ ] Implement; commit.

### Task 3: Navigation and Today

**Files:** Create `layout/TabNav.tsx`, `layout/MoreMenu.tsx`, `today/MoodPicker.tsx`, `today/AnswerRow.tsx`, `today/SaveNotice.tsx` + tests. Rewrite `AppShell`, `TodayPage`, `FieldSection`, `SleepSection`, `MedsSection`. Remove `BottomNav`, `ui/Slider`, `ui/Stepper`, `ui/ClearButton`, `greeting`.

**Consumes:** Task 2. **Produces:** `lib/fields.ts` `answerSummary(field, value): string` ("7 of 10", "3 cups", "Yes", "Written", tags joined, "" when unset).

- [ ] Tests: order is mood, other fields, Sleep, Medications; one row opens at a time; unset rows say "Not set"; tapping the chosen mood clears it; arrows move mood; large scale shows a range; no mood slider still renders rows; past day asks "How was this day?" with "Back to today"; failed save shows reason and "Try again" outside the header; More contains the four actions; existing autosave, flush, date-validation and date-navigation tests kept.
- [ ] Implement; check at 375px and 1280px; commit.

### Task 4: History and Year

**Files:** Create `lib/blanket.ts` + test, `history/DayRow.tsx`, `history/YearBlanket.tsx`, `history/ExportPanel.tsx` + tests. Rewrite `HistoryPage`; remove `HistoryEntry`. Show `YearBlanket` beside Today from 900px.

**Produces:** `buildBlanketDays({ from, to, logs, values, fields, medLogs, moodField }): BlanketDay[]`, newest first; `BlanketDay = { date, mood: number | null, note: string, logged: boolean, sleepHours, sleepQuality, items }`. Trailing days before the first entry are dropped.

- [ ] Tests: missed days become gaps; nothing before the first entry; medication-only day counts as logged; note comes from the first text field; tapping a logged row opens it and links to `/log/date`; tapping a gap goes straight there; "Show earlier days" adds 90; Year hidden without a mood slider; empty account sees guidance; export still works.
- [ ] Implement; check; commit.

### Task 5: Charts

**Files:** Create `lib/timeline.ts` + test, `charts/Timeline.tsx`, `charts/Comparisons.tsx`, `charts/TagCounts.tsx`, `charts/StreakTable.tsx` + tests. Rewrite `ChartsPage`. Modify `lib/correlations.ts` to use `findMoodField` and plain labels. Remove the old chart components, `overlay`, `dial`, `heatmap`, `adherence`, `chartColors` and recharts.

**Produces:** `lastDays(count: number, now?: Date): string[]`; `buildTracks(...): Track[]`; `Track = { key, name, kind: 'mood' | 'line' | 'bar' | 'cell', min, max, values: (number | null)[], format(v): string, summary: string }`.

- [ ] Tests: exactly 7, 30 or 90 days ending today; gaps stay null; `show_in_charts` respected; medication without a record is null, `taken: false` is 0; sleep hours and quality are separate tracks; negative ranges give positive bar heights; arrows and Escape drive the readout; comparisons need 3 days a side; streak numbers unchanged.
- [ ] Implement; check; commit.

### Task 6: Reminders

**Files:** Create `reminders/ReminderRow.tsx`, `reminders/ReminderForm.tsx`. Rewrite `RemindersPage` + test.

- [ ] Tests: existing behaviours kept; edits written once on "Save changes"; delete asks first; refused permission shows an explanation; web switches disabled with the spec's note; load and save errors shown.
- [ ] Implement; check; commit.

### Task 7: Sign-in and edit screens

**Files:** Modify `auth/*`, `ManageFieldsModal`, `ManageMedsModal`, `GoogleButton`, `ErrorBoundary`.

- [ ] Tests: existing sign-in, field and medication tests keep passing with updated titles; every input has a visible label.
- [ ] Implement; check; commit.

### Task 8: Clean up and check everything

- [ ] Remove alias tokens, old fonts and unused packages. Update README, favicon, website icons and installed-website colours.
- [ ] `grep` finds no `signal`, `font-mono`, `uppercase`, `recharts` in `src`.
- [ ] Test, lint and build pass. All pages at 375px and 1280px, light and dark, by keyboard, no sideways overflow. Both phone apps opened once if their tools are available; otherwise reported as not done.
