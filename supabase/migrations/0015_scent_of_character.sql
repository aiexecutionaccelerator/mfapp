-- Scent of Character moves into the mfapp project (2026-12-23).
begin;
create table public.character_profiles (
  owner uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 100),
  marketing boolean not null default false,
  choice_at timestamptz,
  choice_source text,
  choice_version text,
  choice_wording text
);

create table public.character_entries (
  owner uuid not null references public.character_profiles(owner) on delete cascade,
  id text not null check (id ~ '^[a-zA-Z0-9_-]{1,100}$'),
  card text not null check (card ~ '^[HCK](0[1-9]|1[0-9]|20)$'),
  day date not null,
  logged_at bigint not null check (logged_at between 0 and 8640000000000000),
  note text not null default '' check (char_length(note) <= 500),
  primary key (owner, id)
);
create index character_timeline on public.character_entries(owner, logged_at desc, id desc);

alter table public.character_profiles enable row level security;
alter table public.character_entries enable row level security;
revoke all on public.character_profiles, public.character_entries from public, anon, authenticated;
grant select, insert(owner,display_name,marketing), update(display_name,marketing)
  on public.character_profiles to authenticated;
grant select, insert on public.character_entries to authenticated;

create policy profile_self_read on public.character_profiles for select to authenticated
  using ((select auth.uid()) = owner);
create policy profile_self_create on public.character_profiles for insert to authenticated
  with check ((select auth.uid()) = owner);
create policy profile_self_edit on public.character_profiles for update to authenticated
  using ((select auth.uid()) = owner) with check ((select auth.uid()) = owner);
create policy history_self_read on public.character_entries for select to authenticated
  using ((select auth.uid()) = owner);
create policy history_self_append on public.character_entries for insert to authenticated
  with check ((select auth.uid()) = owner);

-- Write the latest permission or withdrawal on the server. An unchecked signup
-- supplies no consent. An ordinary name update preserves the last decision.
create function public.character_choice_stamp() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if not new.marketing then return new; end if;
    new.choice_source := 'signup';
  else
    if new.marketing = old.marketing then return new; end if;
    new.choice_source := 'profile';
  end if;
  new.choice_at := now();
  new.choice_version := 'character-v1';
  new.choice_wording := 'Email me occasional tips and offers from Mission Fragrances.';
  return new;
end;
$$;
create trigger character_choice_stamp before insert or update of marketing
  on public.character_profiles for each row execute function public.character_choice_stamp();
revoke execute on function public.character_choice_stamp() from public, anon, authenticated;

-- Scent of Character sign-ups (user_metadata.app = 'character') still get an
-- MF App profile row, so the MF App works if they join it later, but are not
-- logged as MF App "account_created" events.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email) on conflict (id) do nothing;
  if coalesce(new.raw_user_meta_data->>'app', '') <> 'character' then
    insert into public.analytics_events (user_id, name) values (new.id, 'account_created');
  end if;
  return new;
end $$;
commit;
