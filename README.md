# Sadhana Tracker v0.2

Clean-room React + TypeScript web app starter with Capacitor Android configuration and Express/MySQL API starter, based on the screenshots and weekly spreadsheet supplied in chat.

## Included
- Home, Daily Entry, Weekly Report, Syllabus placeholder, Profile.
- Local browser persistence, edit-by-date, weekly Sunday-Saturday view, CSV export.
- Daily entry: wake time, bedtime, day rest, japa completion time, book reading minutes, lecture hearing minutes, six morning program statuses, Shikshashtakam status, study hours, cleanliness, allotted-area cleaning, skill learning, Sadhana-card completion.
- Arjun/Bhim/Yud targets: reading 270/300/330 minutes; hearing 180/210/240 minutes.
- Book Reading marks: min(weekly minutes / category target * 120, 120).
- Lecture Hearing marks: min(weekly minutes / category target * 30, 30).
- Common Hearing is excluded as requested.

## Run web app
Requires Node 20.19+ or 22.12+.
```bash
npm install
npm run dev
```

## Android
Install Android Studio + SDK, then:
```bash
npm run android:add
npm run android:sync
```
Open `client/android` in Android Studio to build APK/AAB.

## API
Run `database/schema.sql` in MySQL; copy `server/.env.example` to `server/.env`, set credentials, then `npm run dev:server`.

## Important scoring note
Only user-confirmed formulas and visible thresholds are represented. Some spreadsheet rules remain ambiguous (e.g. daily-to-weekly aggregation and study-target deduction). Treat total score calculations as provisional until all rules are verified. Current client persists to localStorage; API, authentication, cloud sync, counselor sharing, reminders and production deployment are not yet integrated. This project is not affiliated with the original app.


## Login, registration and Supabase setup

The client now includes responsive sign-in and registration screens, password reset,
category selection (Arjun/Bhim/Yud), and an approval-status screen. Authentication
uses Supabase Auth. New registrations are assigned `role=user` and
`approval_status=pending` by the database trigger; public registration cannot choose
an admin role.

### 1. Create the Supabase profile table

1. Create a Supabase project.
2. Open **SQL Editor** in the Supabase dashboard.
3. Run `database/supabase-auth.sql`.
4. In **Authentication > URL Configuration**, set your local and deployed site URLs.

### 2. Configure the client

From the `client` directory:
```bash
cp .env.example .env.local
```
Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local` using the
project URL and publishable/anon key from Supabase project API settings. Never put
a `service_role` or secret key in this file or in frontend code.

Install dependencies and start:
```bash
npm install
npm run dev
```

### 3. Create the one super-admin account

1. Register the intended admin email through the app.
2. If email confirmation is enabled, confirm that email.
3. In Supabase SQL Editor, edit the commented bootstrap statement at the bottom
   of `database/supabase-auth.sql` with that exact email and run it once.
4. The app will then recognize that account as the single super admin.

The partial unique index prevents a second admin. Do not add public admin signup.

### Current integration boundary

Supabase Auth, profile lookup, pending/rejected/suspended account gating, and sign-out
are wired in the client. The existing Sādhana entries and weekly reports still use
browser localStorage; they are not yet stored in Supabase or shared with the admin.
The profile approval screen will work once the SQL migration above is installed.
