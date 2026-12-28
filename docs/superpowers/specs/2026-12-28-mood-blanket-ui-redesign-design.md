# UI redesign: the mood blanket

**Date:** 2026-12-28
**Status:** Approved by Drew on 2026-12-28. The saving fix ships first, on `fix/save-only-real-answers`; no review of old answers.
**Mockup:** [2026-12-28-mood-blanket-mockup.html](2026-12-28-mood-blanket-mockup.html) (sample data; open in a browser)
**Replaces:** the "Instrument" design (2026-07-25) and the "Journal" design (2026-07-24)

Items marked **(my call)** were not discussed with Drew. Everything else was shown in the mockup or agreed in conversation.

## Why

Mood Tracker+ is a general mood tracker used mostly on phones. The current look is near-black with one orange accent and small monospaced capitals, so a daily check-in feels like operating equipment. Mood sits below a full screen of sleep inputs. Untouched sliders are saved as real answers. Charts runs to about 5½ phone screens, and the "Add reminder" button runs off the edge of a phone.

The new design borrows from the temperature blanket, where a knitter adds one row a day coloured by the weather. Here each day adds a row coloured by mood, so a person's own history becomes the look of the app.

## Goals

- Mood is the first thing you answer, in one tap.
- The app only stores answers the person gave.
- History reads as a blanket, by day and by year.
- Charts shows every measure on one shared timeline.
- All four pages, sign-in and the edit screens share one visual system on phone and desktop, in light and dark.

## Not in this project

- New kinds of tracking, new pages or web addresses, and database schema changes.
- Cleaning up mid-scale answers already saved by accident. They can't be told apart from real ones.
- New app icons and splash screens for the iPhone and Android apps **(my call)**. The website icon and installed-website icons do change.
- Restyling the exported CSV and PDF files **(my call)**.

## What would make this a failure

- A low day looks like a bad mark. No red, no sad faces, no warnings about mood.
- A missed day scolds. It is a plain gap.
- The knit texture makes words harder to read.
- Someone loses an answer, or finds one they didn't give.

## Approaches

1. **Keep the dark look and fix the layout.** Least work, and solves the usability problems. The app would still feel technical. Offered; not picked.
2. **Rebuild the screens around the blanket and keep the data layer.** Pages, controls and charts are rewritten; sign-in, storage, reminders and export logic stay. **Picked by Drew after seeing the mockup.**
3. **Recolour the current screens with the blanket palette.** Quicker than 2, but mood stays buried and Charts stays long, so the idea would only be decoration. Ruled out **(my call)**.

## Visual system

### Colour

| Token | Light | Dark | Use |
|---|---|---|---|
| `ground` | `#ECEAF1` | `#1E1526` | Page background |
| `panel` | `#F8F7FB` | `#2A1F34` | Inputs, unselected choices, dialogs |
| `ink` | `#2A1B33` | `#F1EDF5` | Text, selected choices, main buttons, focus ring |
| `muted` | `#665870` | `#B5A8C1` | Secondary text, neutral bars |
| `line` | `#D0CADA` | `#45384F` | Dividers and input borders |
| `danger` | `#A3294A` | `#FF9DB0` | Errors and permanent deletion, always with words **(my call)** |

Mood scale, lowest to highest:

| Stop | Light | Dark |
|---|---|---|
| 0% aubergine | `#43284F` | `#69447D` |
| 25% denim | `#35618E` | `#366396` |
| 50% sea green | `#4BA893` | same |
| 75% fresh green | `#A6CB6B` | same |
| 100% marigold | `#F7C244` | same |

- Colours between stops are mixed in OKLab. Position is `(value - min) / (max - min)`, so any slider range works.
- Colour means mood and nothing else. Other measures use `ink` and `muted`. The exceptions are `danger` and Google's logo.
- Each step is lighter than the last in both themes. Text on a mood colour is white or `#20132A`, whichever contrasts more. The ten steps of a 1–10 scale must reach 4.5:1; the mockup measured 4.76:1 or better.
- Marigold is only about 1.4:1 against the light background. Mood is therefore never shown by colour alone: there is always a number, a bar height or a spoken label. In the Year view, Days and the pointer readout supply the number.

### Texture

A faint knit stitch covers mood-coloured areas only: header, picker, day rows, mood bars and the sign-in band. It uses `#20132A` at 10% opacity. The thin rows in Year have no texture.

### Type

Familjen Grotesk throughout, bundled with the app from `@fontsource-variable/familjen-grotesk` (OFL licence) so it works offline. Sentence case everywhere, no monospaced labels.

| Use | Size and weight |
|---|---|
| Today's question | 38px, 600 |
| Page title | 30px, 600 |
| Section heading | 21px, 600 |
| Answer rows | 17px, value 600 |
| Body and inputs | 16px |
| Secondary | 15px; axis labels 13px |

### Shape and motion

- Left-aligned throughout. Rows and dividers, not cards. Corners are 6px on controls and square on blanket rows. No shadows or glows.
- Motion only answers an action: the header takes the mood colour, the chosen segment rises, a row opens. All of it stops when the device asks for reduced motion.
- Touch targets are at least 44px high. Mood segments may be narrower, about 33px wide on a small phone, because the whole band can also be dragged.

## Shared rules

**Which answer is "mood".** The active slider named "Mood", ignoring capitals; otherwise the first active slider. Charts already does this but the comparisons use a different rule, so one shared helper replaces both. With no slider at all, Today shows the date and answer rows, History rows are plain, the Year view is hidden, and Charts starts at the next measure.

**What counts as logged.** A day with at least one saved answer, sleep value or medication record. The logging streak keeps its current rule, which leaves medication-only days out.

**Unanswered stays unanswered.**
- A field with no saved value shows "Not set" and is never written.
- Clearing an answer deletes the saved value. Every control has a way to clear it, including sleep quality.
- Zero meals and "No" to exercise are real answers and are saved.
- Sleep quality no longer starts at 3; it starts as "Not set".
- Last night's bedtime is still filled in from yesterday's plan and still produces hours slept once a wake time is given.
- An unticked medication with no record means "not recorded", not "missed".

**Large histories.** Supabase returns at most 1,000 rows per request by default, and a year with six fields can reach 2,190. A shared helper requests rows in ordered pages until all have arrived, for daily logs, field values and medication logs. Export uses it too, because "All time" has the same limit. If any page fails, the whole request reports an error instead of showing partial data.

## Screens

### Navigation

Text tabs: Today, History, Charts, Reminders. On phones they are fixed at the bottom, above the safe area. From 900px wide they run along the top left.

"More" opens a short menu: Edit what you track, Edit medications, Light or Dark, Sign out. It sits in Today's header on phones and at the right of the tab bar on desktop **(my call)**.

With no saved choice, the theme follows the device, where today it starts dark **(my call)**. A saved choice still wins.

### Today

1. **Header.** The date with previous and next arrows; tapping the date opens the date picker. The mockup left the arrows out. Then "How was today?", or "How was this day?" for a past date, with a "Back to today" link. The header takes the mood colour once mood is set.
2. **Mood picker.** One colour segment per value, tapped or dragged. Tapping the chosen value again clears it. Arrow keys work. Scales with more than 11 values use ten colour bands with a slider and show the exact number.
3. **Answer rows,** in the person's own field order, then Sleep and Medications. Each shows its name and its value or "Not set". Tapping opens the control in place, one row at a time.
   - Slider: numbered buttons up to 11 values, otherwise a slider. Low and high labels appear if the field has them.
   - Number: minus and plus, with the unit.
   - Toggle: Yes and No.
   - Tags: buttons. Text: a text box.
   - Sleep: wake time, how well you slept (1 to 5), tonight's bedtime.
   - Medications: one button per medication, with its time.
4. **Edit what you track** at the end.

Saving stays automatic. "Saving" and "Saved" appear quietly in the header. A failed save shows a bar above the tabs with the reason and "Try again", because the header may be scrolled away **(my call)**.

From 900px the year blanket sits beside the entry. Its data loads only at that width.

### History

- **Days** (default): full-width rows, newest first, grouped by month. Each has the date, weekday, the start of the first written note, and the mood number.
- Tapping a logged row opens its answers and an "Open this day" link **(my call: today a tap leaves the page straight away)**.
- Missed days are plain gaps. Tapping one opens that day to fill in. Nothing is shown before the first entry.
- A day logged without mood is a plain row with its note.
- It starts with 90 days, as now. "Show earlier days" adds 90 more, up to 12 months **(my call)**.
- **Year:** one thin row per day, newest first, with month labels. It covers the last 12 months and is titled "Your last 12 months" **(my call: the mockup said "Your 2026", which would be nearly empty every January)**. On desktop, pointing reads out a day and clicking opens it. Screen readers get a summary, and Days holds the same information.
- On desktop, Days and Year sit side by side.
- **Export** stays at the top with the same ranges and formats. The mockup left it out.

### Charts

Range is 7, 30 or 90 days, covering exactly that many days including today. The default is 30.

1. **Timeline.** Mood as coloured bars, then the person's charted fields in their order, then sleep hours, sleep quality and each active medication. All rows share the same days.
   - Sliders are lines, broken at gaps. Numbers and sleep hours are bars from zero. Toggles and medications are filled, outlined or blank cells for yes, no and not recorded.
   - Each row shows its average or count. Dragging, pointing or using arrow keys picks a day, and every row shows that day's value. The date stays in view while scrolling. Escape clears it.
   - The "show in charts" setting is respected. Written notes aren't charted.
2. **Mood on different days.** Average mood for each pair, using the comparisons the app already calculates and its minimum of 3 days on each side. A line says this doesn't show cause. The mockup's "Social day" pair was invented for the sample and is not included.
3. **Tags,** one section per tag field, with counts.
4. **Days in a row.** Now and longest, for logging, each toggle and all medications.

The mood dial, month heat map and Compare chart go away. Year replaces the heat map; the shared timeline replaces Compare. This means two measures can no longer be drawn on top of each other. Recharts is removed once nothing uses it **(my call)**.

### Reminders

- Two groups: Daily check-in and Medications. Each reminder is a large time with a switch.
- Tapping the time opens a form with "Save changes". Check-ins can have a message and can be deleted after a confirmation.
- "Add a check-in" opens the same form.
- On the website, switches are disabled and a note says "Reminders arrive on your phone. Turn them on in the iPhone or Android app."
- If notification permission is refused, say so and explain how to allow it. Today nothing happens **(my call)**.

### Sign-in and edit screens (not in the mockup)

- **Sign-in, sign-up and password screens:** a knit band in the ten mood colours across the top, then "Mood Tracker", then the existing forms and Google button. On desktop the form stays a single left-aligned column up to 400px wide, centred on the page.
- **Edit what you track** and **Edit medications:** a sheet from the bottom on phones, a dialog on desktop. Same abilities as today: add, edit, reorder, archive, restore, delete.
- **Loading** shows plain blocks in the shape of the page. **Empty** pages say what to do next, such as "Pick a mood on Today to add your first row."

These will be shown to Drew in the browser when built, since the mockup didn't cover them.

## Building it

- Work happens on a branch, page by page, with the app working after each step. It ships in one go so people never see half of each design **(my call)**.
- Order: saving only real answers and paged loading, which are behaviour changes and get tests first; colours, type and shared controls; navigation; Today; History; Charts; Reminders; sign-in and edit screens; then removing old code.
- Mood colours come from one tested function returning a colour and its text colour. Components use named tokens, not raw values.
- Kept: page addresses, `/log/:date`, autosave and its flush on leaving, offline font loading, safe-area spacing, sign-in and notification logic.
- Inputs are 16px, so the setting that blocks pinch-zoom is no longer needed and is removed **(my call)**.
- The README, installed-website colours and website icons are updated to match.

## Done means

- `npm run test`, `npm run lint` and `npm run build` pass. The starting point on 2026-12-28 is 271 tests passing and lint clean. Tests that check the old style names are rewritten.
- New tests cover: untouched answers never saved, clearing deletes, paging past 1,000 rows, mood colours and text contrast, unusual slider ranges, no mood slider, missed days, and comparisons.
- Every page is checked in the browser at 375px and 1280px, light and dark, by keyboard, and with nothing running off the side.
- The iPhone and Android apps are opened once each to check safe areas and dragging.
