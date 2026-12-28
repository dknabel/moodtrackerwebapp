# Mood Tracker+

A daily mood and wellness tracker. Log how you're feeling, track sleep and habits, and spot patterns over time.

**Live app:** [moodtracker.plus](https://moodtracker.plus/)

## Features

- **Daily logging** — pick a mood with one tap, then answer anything else you choose to track: scales, numbers, yes or no, written notes, and tags. Unanswered questions stay blank and are never saved
- **Autosave** — entries save automatically as you type, no Save button to remember
- **Sleep tracking** — wake time, sleep quality, and tonight's planned bedtime, with hours calculated for you
- **Medications** — manage your med list and check off daily doses
- **Reminders** — schedule daily check-in and medication notifications on the iOS/Android app
- **Day navigation** — step back through past days or jump to any date to backfill an entry
- **History** — each day is a row coloured by mood, like a knitted blanket; see it by day or as a whole year, and export to CSV or PDF
- **Charts** — everything you track on one shared timeline, plus average mood on different kinds of day, tag counts, and days in a row
- **Dark mode** — follows your device until you choose light or dark yourself
- **PWA** — installable on mobile as a native-feeling app
- **iOS & Android apps** — native wrapper (Capacitor) with local notifications and native Google sign-in
- **Authentication** — email/password and Google sign-in via Supabase Auth

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS 4
- **Native wrapper:** Capacitor (iOS + Android)
- **Backend & auth:** Supabase (Postgres + Row Level Security)
- **Deployment:** Vercel
