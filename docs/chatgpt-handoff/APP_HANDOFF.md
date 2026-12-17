# Mission Fragrances app: full project handoff

For an AI or engineer taking over this project with no prior context. Read
this first, then `docs/HANDOFF.md` (the running log; its top section is from
October and partly out of date, the dated sections below it are current),
then `docs/specs/curriculum-v2-summary.md`. The card game brief is beside
this file in `CARD_GAME.md`.

Written 17 Dec 2026.

---

## 1. Git

| | |
|---|---|
| Repository | https://github.com/aiexecutionaccelerator/mfapp (private) |
| Clone | `git clone https://github.com/aiexecutionaccelerator/mfapp.git` |
| `main` | **Production.** Netlify deploys every push. At commit `c846a51` (v3.6.0). |
| `staging` | **Review branch.** Netlify deploys every push. Ahead of `main` by the commits below. |
| `main-cig2ix` | An old working branch, equal to `main`. Not needed. |
| `copy-review-oct-29` | Old. Ignore. |

**On `staging`, not yet on `main` (v3.7.0, waiting for Yuri's go-ahead):**

| Commit | What |
|---|---|
| `354cb31` | First-session fixes and usage recording |
| `a6c448b` | Softer wording on the usage notice |
| `b2ce41d` | Onboarding is one screen |
| `9c8cda9` and later | These handoff docs |

**Flow:** work on `staging` → Yuri checks the staging site → fast-forward
`main` to `staging` (`git checkout main && git merge --ff-only staging &&
git push`). Never push to `main` without Yuri saying "merge to main".

**Commits:** short imperative subject, a body that says why. No pull
requests unless asked.

**Never commit secrets.** There is no `.env` in the repo; see section 5.

---

## 2. What the product is

Mission Fragrances sells three men's fragrances, each tied to a value:
**Honor**, **Courage**, **Commitment** (the app calls them Scent Triggers).
The app turns them into a 30-day practice: spray the scent, do one small
real-world action that lives out the value, record it.

- **Owner / final say:** Antonio Centeno. **Project lead and day-to-day
  contact:** Yuri.
- **Users:** men, mostly American. Copy must be clear to a 15-year-old.
- **Antonio's standing rule:** simplify. "If you have to explain it to
  somebody, we're just creating confusion." He has removed features for
  being confusing (XP, a second progress number).
- **Live numbers (17 Dec):** 62 signups, 52 never completed a Mission. Fixing
  that first session is the current priority.

**URLs**

| | |
|---|---|
| Production | https://app.missionfragrances.com (also https://missionfragrances.netlify.app) |
| Staging | https://staging--missionfragrances.netlify.app |
| Store | https://www.missionfragrances.com (Shopify). Set page: `/products/black-edition` |

Staging and production use the **same Supabase database**. Anything saved on
staging is real data.

---

## 3. Stack

- **Next.js 16.4** (App Router, React 19, TypeScript strict, Turbopack).
  This Next version has breaking changes from older ones: read
  `node_modules/next/dist/docs/` before using an API from memory
  (`AGENTS.md` says the same). `middleware` is deprecated in favour of
  `proxy`; the repo still uses `src/middleware.ts`.
- **Tailwind v4**, design tokens in `src/app/globals.css` (black `#07090D`,
  gold `#C9A648`, ivory `#F5F1E8`; fonts Bebas Neue and Inter).
- **Supabase**: Postgres with row-level security, email one-time-code
  sign-in, two Edge Functions.
- **Netlify** hosting (site id `b43e6a94-85db-4159-a33d-0e6333879978`),
  branch deploys on for `staging`.
- No state library, no ORM, no component library. Icons: `lucide-react`.

**Commands**

```
npm ci
npm run dev                 # demo mode if no Supabase env (see section 5)
npm run lint && npx tsc --noEmit
npm run build && PORT=3100 npm start
npm run check:copy          # Mission copy matches docs/specs/curriculum-v2-spec.txt
npm run test:db             # database rules, on PGlite (no real DB needed)
node scripts/acceptance.mjs # 34 browser scenarios, needs the server on :3100
node scripts/walkthrough.mjs# full run-through, writes docs/screenshots/
```

The two browser scripts need Playwright and
`CHROMIUM_PATH=<path to chromium>`. The first `next build` occasionally
fails once with a transient error; run it again.

---

## 4. Architecture

### Two backends behind one interface

`src/lib/data/index.ts` picks one at build time:

- **Supabase** (`supabase.ts`) when `NEXT_PUBLIC_SUPABASE_URL` is set.
- **Demo** (`local.ts`) otherwise: everything in the browser's
  `localStorage` (`mission.profile`, `mission.missions`, `mission.drafts`).
  All browser tests run in demo mode.

Screens never talk to either directly. They use `src/lib/data/store.ts`:
`useAppData()` (a small cache with `useSyncExternalStore`) for reads, and
`store.*` for writes. A write updates the cache only after it succeeds.

### Rules live in one place on each side, kept in step

- **Client:** `src/lib/curriculum.ts`: what kind of record each Mission
  saves, prerequisites, what a valid save is, unfinished-sentence and
  keyboard-mash checks, starter chips.
- **Server:** Postgres triggers in `supabase/migrations/` enforce the same
  rules at the write boundary. When you change a rule, change both, and the
  tests in `supabase/tests/`.

### Content is data

- `src/content/missions.ts`: all 30 Missions (title, scent, kind, hook,
  idea, action, prompt, starters, examples, notes). One template renders
  every Mission. Never add a per-Mission component.
- `src/content/triggers.ts`: the three values and the S.T.A.R. steps.
- `src/content/product.ts`: the set's purchase URL (one constant) and price.
- `docs/specs/curriculum-v2-spec.txt` mirrors the Mission copy.
  `node scripts/write-spec-pages.mjs` regenerates it; `npm run check:copy`
  fails if the two differ.

### Nothing is counted twice

There are no stored counters. Progress, level, streak and achievements are
computed from the records every time (`src/lib/stats.ts`,
`src/lib/game.ts`). Removing a record removes its credit until restored.

### Folder map

```
src/app/
  welcome/, verify/        sign in with an emailed code
  onboarding/              one screen: name, the four steps, "Do you have your set?"
  (app)/                   signed-in area, with the tab bar
    missions/              home: the 30 Missions
    missions/[number]/     one Mission (the single template) and its success screen
    activate/              a logged action outside the 30 (center tab)
    log/, log/[id]/        Proof Log: every record
    progress/              level, streak, Missions by scent, achievements
    personal-code/         the man's code, compiled from his answers
    settings/, shop/, how-it-works/, using-your-set/, share/
  api/account/delete/      the only server route that uses the service key
src/components/
  mission/MissionForm.tsx  the S.T.A.R. form, autosaving drafts
  mission/PartRecap.tsx    "what you've learned" after Missions 7, 14, 21, 30
  game/                    level card, achievements, badges
  usage/                   usage notice and Settings switch
  TabBar.tsx, PowerOn.tsx  bottom nav; the Activate button's power-on effect
src/lib/
  data/                    backends, store, types
  curriculum.ts            the rules (see above)
  game.ts                  level, streak, achievements
  stats.ts                 counts; nextMissionNumber(); hasSet()
  usage.ts                 10-second usage samples
  push.ts                  web push subscription
  personalCode.ts          compiles the Personal Code
supabase/
  migrations/0001–0014     schema and rules; each newer one has a *_down.sql
  functions/               send-reminders, notify-admin (Edge Functions)
  tests/                   PGlite tests of the rules
scripts/                   acceptance, walkthrough, copy check, spec writer
docs/                      HANDOFF.md (running log), specs/, screenshots/
```

---

## 5. Configuration and secrets

Environment variables (names only; values are in Netlify and Supabase, never
in the repo). See `.env.example`.

| Variable | Used for |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase client. Empty means demo mode. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only, account deletion. |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Web push. Empty means in-app reminders only. |
| `NEXT_PUBLIC_SHOPIFY_*` | Legacy checkout route; the app now links to the store page. |
| `NEXT_PUBLIC_APP_URL` | Canonical URL. |
| `NEXT_PUBLIC_DEV_TOOLS` | `true` shows reset and seed helpers in Settings. |

Supabase project ref: `vrhjzqaxksdthkeiwxrk` (us-east-2). Edge Function
secrets and the `private.app_secrets` table hold the notify secret.

**Access you will need from Yuri:** GitHub write access, the Netlify site,
the Supabase project. A Netlify personal access token was pasted into an
earlier working session; treat it as exposed and ask Yuri to revoke it.

---

## 6. Data model

All tables are in `public`, all have row-level security so a user reads and
writes only his own rows.

**`profiles`** (one per user): `display_name`, `identity_statement`,
`onboarding_completed`, `set_status` (`none` | `ordered` | `arrived`),
`owns_set` (legacy, defaults true, do not rely on it),
`notifications_enabled` (defaults true; see section 9).

**`missions`** is the one log of everything a man has done.
- `mission_number` 1–30 for a Mission, `null` for an Activate action.
- `status` `completed` is the only state new code creates. One row per user
  per Mission number (unique index).
- `kind`: `action` | `code` | `reflection` | `plan`, set by the server from
  the number.
- `trigger`: the scent he chose (`honor` | `courage` | `commitment`).
- `action_text` / `reflection`: what he wrote. `photo_url`: optional, a
  small data URL, Missions 1 and 19 only.
- `removed_at`: soft removal; restore clears it. `history`, `context`,
  `curriculum_version`, `focus_area`, `frequency`, `review_date`: see
  `docs/specs/curriculum-v2-summary.md`.

**`mission_drafts`**: autosaved unfinished answers, one per Mission.

**`analytics_events`**: insert-only (`user_id`, `name`, `props` jsonb,
`created_at`). Limits: 300 events an hour per user, 2 KB per event. Product
events and the `usage` samples both go here.

**`push_subscriptions`**, `reminders`: web push.

**`lesson_responses`, `course_progress`, `archive_*`**: from the first
version of the app. Not used by current screens.

**Migrations.** 0001–0014 are applied to production. 0009 is the curriculum
rules; 0010 hardening; 0011 unfinished sentences; 0012 then 0013 the Mission
order; 0013 and 0014 the keyboard-mash check. A new migration is run by Yuri
by pasting the file into Supabase → SQL Editor. Write each one idempotent,
with a matching `_down.sql`, and add tests. Real users exist: never write a
migration that deletes or rewrites their rows.

---

## 7. How the course works

- **30 Missions in four parts:** Know your code (1–7), Build self-trust
  (8–14), Put your values to work (15–21), Build lasting momentum (22–30).
- **Order of the first seven:** 1 Build Your Shrine, 2–4 define Honor,
  Courage, Commitment, 5–7 put each into action.
- **Recommended scent rotates** and never repeats two Missions in a row: 11
  Courage, 10 Honor, 9 Commitment. A man may pick another scent.
- **Every Mission is open.** No waiting a day (Antonio, 19 Nov). Only real
  prerequisites block: 14 and 29 need the five code lines (2, 3, 4, 11, 12);
  22–25 need the aim from 21; 28 needs one earlier action.
- **A Mission screen:** part and number, title, one line, "The idea" (two or
  three plain sentences), the video (closed until tapped), then S, T, A, R.
  Record has tappable starter chips; the answer autosaves as a draft; action
  Missions need the "I have taken this action" checkbox.
- **Answers are checked:** not empty, sentences finished, no keyboard mash.
- **Personal Code:** compiled live from Missions 2, 3, 4, 11, 12 and the
  identity sentence from 13.
- **Activate** (center tab, was "One-Off Action", "Live It", "Ignite"): log
  an action outside the 30. Never counts toward the 30.
- **Without the set (staging):** Mission 1 needs the bottles, so a man whose
  `set_status` is not `arrived` starts at Mission 2. Home shows a "My set is
  here" button.

**Levels, streak, achievements** (`src/lib/game.ts`)
- Level = Missions completed, 1 to 30. No XP during the course.
- After the course each Activate action is 100 XP; levels 30 to 50 (the cap)
  cost 24% more each.
- Day streak: consecutive days with any completed record.
- 27 achievements; Progress shows earned ones plus the next three, each with
  its description, in two looks only (earned, locked).
- Progress shows one figure ("10 of 30 Missions") and Missions by scent,
  which add up to it.

---

## 8. Recent history (newest first)

- **17 Dec (staging):** one-screen onboarding that goes straight into a
  Mission; start-without-the-set path; daily reminder offered after the first
  Mission; 10-second usage samples behind an accept/reject notice.
- **10 Dec:** purchase link is `/products/black-edition`.
- **7 Dec:** Progress simplified to one figure; badges in two states.
- **25 Nov:** levels tied to Missions; Antonio's third review (copy for
  Missions 1 and 4–10, stricter answer checks, one-tap Save as an app);
  full copy review from a spreadsheet; ideas rewritten for a young reader.
- **24 Nov:** levels, streak, achievements added; center tab became Activate
  with a power button.
- **23 Nov:** Mission order and scent rotation changed (migration 0013).
- **18–19 Nov:** Mission screen simplified; starters, autosave, unfinished
  sentence check (0011); first re-order (0012).
- **28–30 Oct:** curriculum revision 2 (0009) and a security audit (0010).

Details for each are in `docs/HANDOFF.md`.

---

## 9. Known issues and things to be careful of

1. **Reminders barely worked.** `notifications_enabled` defaults to true, but
   a phone only gets pushes after it subscribes, and until the staging build
   the only way to subscribe was to switch the setting off and on. The
   staging build fixes the prompt and the switch. On iPhone, push only works
   once the app is saved to the home screen.
2. **Staging reverses one of Antonio's earlier asks.** On 23 Nov he wanted
   onboarding to land on the Missions home first. It now goes straight into
   a Mission. Confirm with him before merging.
3. **`set_status` was never asked before.** Existing owners have `none`, so
   after the staging build they see Mission 2 as next until they tap "My set
   is here".
4. **Usage data** is recorded only after Accept, never includes typed text,
   and is stored in `analytics_events` as `usage` events. Whether a consent
   notice is legally required for EU and UK users is a question for a
   lawyer; the notice is there as a precaution.
5. **The store's product page** shows a bot check to automated requests, so
   the claim link can't be verified by script. Check it by hand.
6. **`src/middleware.ts`** uses the deprecated name; moving to `proxy` is
   outstanding. Check the runtime notes in the Next 16 upgrade guide first.
7. **Server and client rules can drift.** Any change to Mission numbers,
   kinds or validation must be made in `curriculum.ts`, a new migration and
   the tests together.
8. **Mission 2's video** (`a9yG3pylUKY`) showed no thumbnail in one review;
   check it is public on YouTube.

---

## 10. What's next

**Waiting on a decision**
- Merge the staging build to `main`.
- What real rewards Antonio will offer (a discount at Mission 7, a coin at
  30, and so on).

**Proposed, not built**
- A drop-off report from the usage data once a week of it exists.
- "Mission 2 is waiting" emails through Omnisend (Yuri's side).
- A game layer. Two concepts were discussed: a **collectible card set**
  (see `CARD_GAME.md`, style chosen, design not started) and a **3D forge**
  on the home screen (three.js, each Mission is a hammer strike, the fire is
  the streak). Yuri wants it to feel "more like a game, less like an app".
  Whichever is built must not add a second number or currency.
- One step per screen inside a Mission.

**Housekeeping**
- Revoke the exposed Netlify token.
- Rewrite the October section at the top of `docs/HANDOFF.md`.

---

## 11. How work gets accepted

1. `npm run lint`, `npx tsc --noEmit`, `npm run check:copy`,
   `npm run test:db` all clean.
2. `npm run build`, then `scripts/acceptance.mjs` (34 of 34) and
   `scripts/walkthrough.mjs` pass.
3. Push to `staging`, confirm the staging site shows the change.
4. Tell Yuri in plain language what changed, what was tested, and anything
   that reverses an earlier decision. He merges by saying "merge to main".
5. If a migration is needed, give Yuri the file to paste into Supabase and a
   one-line query that proves it ran.

**Writing for users:** short, plain, second person. No hype, no metaphors
that need explaining, no em dashes. All user-facing copy lives in
`src/content/*`; edit it there.
