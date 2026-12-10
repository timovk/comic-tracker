-- Longbox database schema. Paste this whole file into the Supabase SQL editor and click "Run".
-- It is safe to run more than once.

create table if not exists public.reads (
  user_id    uuid        not null default auth.uid() references auth.users on delete cascade,
  issue_id   text        not null,
  read       boolean     not null,
  read_at    timestamptz,
  -- Client clock (ms) of the change: the newest change wins when two devices disagree.
  updated_at bigint      not null,
  -- Server time the row last changed: devices pull everything newer than what they have seen.
  server_at  timestamptz not null default clock_timestamp(),
  primary key (user_id, issue_id)
);

create index if not exists reads_user_server_at on public.reads (user_id, server_at);

-- Each signed-in user can only see and change their own rows.
alter table public.reads enable row level security;
drop policy if exists "own rows" on public.reads;
create policy "own rows" on public.reads
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Upload a batch of changes. A row is only overwritten by a newer change (last writer wins).
create or replace function public.push_reads(rows jsonb)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.reads (user_id, issue_id, read, read_at, updated_at, server_at)
  select auth.uid(),
         r->>'issue_id',
         (r->>'read')::boolean,
         (r->>'read_at')::timestamptz,
         (r->>'updated_at')::bigint,
         clock_timestamp()
  from jsonb_array_elements(rows) as r
  on conflict (user_id, issue_id) do update
    set read       = excluded.read,
        read_at    = excluded.read_at,
        updated_at = excluded.updated_at,
        server_at  = clock_timestamp()
    where public.reads.updated_at < excluded.updated_at;
$$;

revoke all on function public.push_reads(jsonb) from public, anon;
grant execute on function public.push_reads(jsonb) to authenticated;
