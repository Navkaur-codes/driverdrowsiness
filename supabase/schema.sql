-- DriveSafe — Supabase database tables (Final plan Step 3)
--
-- How to use: Supabase dashboard → SQL Editor → New query → paste this whole file → Run.
-- It is safe to run again: tables are only created if they don't exist yet,
-- and the access rules (policies) are dropped and re-created.
--
-- Design:
-- * Every id is TEXT and is made by the app (createTripId() in core/tripStore.ts).
--   The app can save a row offline and upload it later; if the same row is sent
--   twice, the second copy is ignored (same id) — so nothing is ever duplicated.
-- * No video, no images, no real names: a participant is only a code like "P01".
-- * Times inside a trip are seconds since the trip started. "end" is an SQL keyword,
--   so the event columns are called start_s / end_s / duration_s.

-- ---------- Tables ----------

create table if not exists participants (
  id            text primary key,
  code          text not null,            -- e.g. "P01" (never a real name)
  glasses       boolean not null default false,
  beard         boolean not null default false,
  head_covering boolean not null default false,
  notes         text,
  created_at    timestamptz not null default now()
);

-- One test session = one participant under one set of conditions
create table if not exists sessions (
  id             text primary key,
  participant_id text not null references participants (id),
  device         text,                    -- e.g. "laptop", "phone"
  lighting       text,                    -- "normal" / "low" / "bright"
  lux            real,                    -- measured light, if known
  eyewear        text,                    -- "none" / "glasses" / "sunglasses"
  passenger      boolean not null default false,
  driver_side    text,                    -- passenger sessions: 'left' / 'right' (driver's seat)
  created_at     timestamptz not null default now()
);

-- One recorded trip. session_id is null for normal drives (outside test mode).
-- The 1-per-second samples are NOT uploaded (too big); they stay in History / the export files.
create table if not exists trips (
  id         text primary key,
  session_id text references sessions (id),
  started_at timestamptz not null,
  ended_at   timestamptz not null,
  totals     jsonb not null,              -- TripTotals (core/trip.ts)
  summary    jsonb not null,              -- TripSummary (core/trip.ts)
  created_at timestamptz not null default now()
);

-- Events of a trip. id = trip id + "-" + the event's position in the trip (0, 1, 2 ...)
create table if not exists trip_events (
  id         text primary key,
  trip_id    text not null references trips (id),
  type       text not null,               -- eye_closure, drowsiness, yawn, distraction, phone_use, overspeed, warning
  start_s    real not null,               -- seconds since the trip started
  end_s      real,                        -- null = still going when the trip ended
  duration_s real not null,
  speed_kmh  real,
  max_risk   real not null,
  message    text,                        -- for 'warning' events: what was said
  speech_delay_s real                     -- for 'warning' events: decision -> voice start (s)
);

-- One spoken cue in a test session and what the app detected
create table if not exists test_trials (
  id         text primary key,
  session_id text not null references sessions (id),
  trial      text not null,               -- e.g. "eyes closed 3 s"
  detector   text not null,               -- drowsiness, yawning, attention, phone, overspeed, risk
  expected   text not null,               -- "yes" / "no" (or a risk level for combined trials)
  detected   text,                        -- what the app actually did
  cue_t      real not null,               -- cue time, seconds since the trip started
  end_t      real,                        -- end of the trial window
  event_t    real,                        -- event start time (null = no event)
  delay_s    real,                        -- event_t - cue_t
  warning_delay_s real,                   -- voice start - event start
  created_at timestamptz not null default now()
);

-- Calculated results per detector, for one session or for one condition
create table if not exists test_results (
  id         text primary key,
  session_id text references sessions (id),
  condition  text,                        -- e.g. "low light" (when the row is not for one session)
  detector   text not null,
  tp         integer not null,
  fp         integer not null,
  fn         integer not null,
  tn         integer not null,
  accuracy   real,
  precision  real,
  recall     real,
  f1         real,
  mean_delay real,
  created_at timestamptz not null default now()
);

-- ---------- Columns added later (Steps 5 and 6) ----------
-- For databases created before these steps (does nothing if the column already exists)
alter table trip_events add column if not exists speech_delay_s real;
alter table test_trials add column if not exists end_t real;
-- Step 6
alter table sessions    add column if not exists driver_side text;
alter table test_trials add column if not exists warning_delay_s real;

-- ---------- Access rules (Row Level Security) ----------
-- RLS is ON for every table. The app uses the public (anon / publishable) key, and the
-- anon role may only READ and ADD rows. There is no UPDATE or DELETE rule, so research
-- data cannot be changed or removed from the app (only from the Supabase dashboard).
-- Honest limit: the public key is inside the app, so anyone who has it can read and add
-- rows. That is acceptable here because the data has no names, images or video.

alter table participants enable row level security;
alter table sessions     enable row level security;
alter table trips        enable row level security;
alter table trip_events  enable row level security;
alter table test_trials  enable row level security;
alter table test_results enable row level security;

grant select, insert on participants, sessions, trips, trip_events, test_trials, test_results to anon;

drop policy if exists "anon can read" on participants;
drop policy if exists "anon can add"  on participants;
create policy "anon can read" on participants for select to anon using (true);
create policy "anon can add"  on participants for insert to anon with check (true);

drop policy if exists "anon can read" on sessions;
drop policy if exists "anon can add"  on sessions;
create policy "anon can read" on sessions for select to anon using (true);
create policy "anon can add"  on sessions for insert to anon with check (true);

drop policy if exists "anon can read" on trips;
drop policy if exists "anon can add"  on trips;
create policy "anon can read" on trips for select to anon using (true);
create policy "anon can add"  on trips for insert to anon with check (true);

drop policy if exists "anon can read" on trip_events;
drop policy if exists "anon can add"  on trip_events;
create policy "anon can read" on trip_events for select to anon using (true);
create policy "anon can add"  on trip_events for insert to anon with check (true);

drop policy if exists "anon can read" on test_trials;
drop policy if exists "anon can add"  on test_trials;
create policy "anon can read" on test_trials for select to anon using (true);
create policy "anon can add"  on test_trials for insert to anon with check (true);

drop policy if exists "anon can read" on test_results;
drop policy if exists "anon can add"  on test_results;
create policy "anon can read" on test_results for select to anon using (true);
create policy "anon can add"  on test_results for insert to anon with check (true);
