# DUO — Two-Person Study & Progress Tracker

**Tagline:** *Two minds. Two disciplines. One shared journey.*

A dark-mode, real-time collaborative study & progress tracker built for **Aparna / Appey** (Cybersecurity Student) and **Shreya** (Data Science Student).

## Tech Stack

- **Frontend:** React, TypeScript, Tailwind CSS, Recharts, Lucide Icons
- **Backend / Realtime / Security:** Supabase (PostgreSQL, Supabase Auth, Row Level Security, Realtime Postgres Changes)
- **Local Cross-Tab Sync Fallback:** Persisted `localStorage` + `BroadcastChannel` real-time sync when `.env` Supabase credentials are not yet configured.

## Key Features

1. **Sketch-Faithful Dual Homepage:**
   - Two equal side-by-side participant areas separated by one central vertical divider.
   - Large overlapping circular comparison element positioned directly over the central divider showing both participants' daily study hours and comparison summary for Today, Yesterday, or any historical date.
   - Continuous 4-field structured activity log (`DATE`, `TASK / STUDY DONE ON`, `TIME SLOT OF TASK`, `ADDITIONAL INFORMATION`) on each side.
   - Independent `+ Add Task` and `MORE DETAILED ANALYSIS →` controls per participant.
2. **Automatic Date-Wise History & Calendar:**
   - Dynamic calendar range from tracking start date through today.
   - Distinct handling of **Activity Recorded**, explicit **No Study**, and blank **No Entry** (missing days never count as active study or rest days).
3. **Private Personal Goals & Selective Sharing:**
   - Goals and personal notes are private by default (enforced by Supabase RLS and server-side `get_shared_goals_for_me()` field filtering).
   - Granular per-goal sharing permissions and instant revocation.
4. **Detailed Analytics, Leaderboard & CSV Exports:**
   - Recharts visualizations for daily/weekly/monthly study time, subject breakdown, questions solved, goal completion status, streaks, and multi-category leaderboard.

## Quick Start

```bash
npm install
npm run dev
```

## Supabase Production Setup

1. Create a Supabase project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** and execute [`supabase/schema.sql`](./supabase/schema.sql).
3. Copy `.env.example` to `.env` and fill in:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-public-key
   ```
4. Start the app (`npm run dev`), register/sign in with Aparna's and Shreya's emails, and claim each profile.
