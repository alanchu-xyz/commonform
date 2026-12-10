-- Commonform: Application for Permission to Be Human
-- Design: the table is locked down (RLS on, zero policies, no grants).
-- The browser only ever calls four narrowly-scoped SECURITY DEFINER functions.
-- Scoring is computed here, not in the browser.

create table if not exists public.applications (
  id          uuid primary key default gen_random_uuid(),
  seq         bigint generated always as identity,
  created_at  timestamptz not null default now(),
  name        text not null
              check (char_length(name) between 1 and 24
                     and name = btrim(name)
                     and name !~ '[[:cntrl:]]'),
  is_public   boolean not null default true,
  reason      smallint not null check (reason between 0 and 4),
  c1          smallint not null check (c1 between 0 and 100),   -- signature
  c2          smallint not null check (c2 between 0 and 100),   -- respiration
  c3          smallint not null check (c3 between 0 and 100),   -- stamping
  score       smallint not null check (score between 0 and 100),
  verdict     text not null check (verdict in ('A','B','C','D','E'))
);

create index if not exists applications_score_idx on public.applications (score desc, created_at asc);

alter table public.applications enable row level security;
alter table public.applications force row level security;
revoke all on public.applications from public, anon, authenticated;
-- (intentionally no policies: direct table access is denied to every API role)

create or replace function public.commonform_verdict(p_score int)
returns text language sql immutable set search_path = '' as $$
  select case when p_score >= 90 then 'A'
              when p_score >= 75 then 'B'
              when p_score >= 60 then 'C'
              when p_score >= 40 then 'D'
              else 'E' end
$$;

-- File an application. Returns the filed record plus where it ranks.
create or replace function public.submit_application(
  p_name text, p_public boolean, p_reason int, p_c1 int, p_c2 int, p_c3 int
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
  v_c1 int := least(100, greatest(0, coalesce(p_c1, 0)));
  v_c2 int := least(100, greatest(0, coalesce(p_c2, 0)));
  v_c3 int := least(100, greatest(0, coalesce(p_c3, 0)));
  v_score int;
  v_row public.applications;
begin
  if char_length(v_name) < 1 or char_length(v_name) > 24 or v_name ~ '[[:cntrl:]]' then
    raise exception 'invalid name' using errcode = '22023';
  end if;
  if p_reason is null or p_reason < 0 or p_reason > 4 then
    raise exception 'invalid reason' using errcode = '22023';
  end if;
  -- crude global flood guard (no user identity exists, so this is per-project)
  if (select count(*) from public.applications where created_at > now() - interval '1 minute') >= 120 then
    raise exception 'The Department is processing too many applications. Please queue.' using errcode = '53400';
  end if;

  v_score := round(0.30 * v_c1 + 0.30 * v_c2 + 0.40 * v_c3);

  insert into public.applications (name, is_public, reason, c1, c2, c3, score, verdict)
  values (v_name, coalesce(p_public, true), p_reason, v_c1, v_c2, v_c3, v_score, public.commonform_verdict(v_score))
  returning * into v_row;

  return public.get_certificate(v_row.id);
end $$;

-- Look up one certificate by its (unguessable) id; includes live ranking.
create or replace function public.get_certificate(p_id uuid)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_row public.applications;
  v_total bigint;
  v_beaten bigint;
begin
  select * into v_row from public.applications where id = p_id;
  if not found then return null; end if;
  select count(*), count(*) filter (where score < v_row.score)
    into v_total, v_beaten from public.applications;
  return jsonb_build_object(
    'id', v_row.id, 'seq', v_row.seq, 'created_at', v_row.created_at,
    'name', v_row.name, 'reason', v_row.reason,
    'c1', v_row.c1, 'c2', v_row.c2, 'c3', v_row.c3,
    'score', v_row.score, 'verdict', v_row.verdict,
    'total', v_total, 'beaten', v_beaten
  );
end $$;

-- Aggregate statistics for the whole register.
create or replace function public.get_stats()
returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'total', count(*),
    'avg_score', coalesce(round(avg(score)::numeric, 1), 0),
    'avg_c1', coalesce(round(avg(c1)::numeric), 0),
    'avg_c2', coalesce(round(avg(c2)::numeric), 0),
    'avg_c3', coalesce(round(avg(c3)::numeric), 0),
    'verdicts', jsonb_build_object(
      'A', count(*) filter (where verdict = 'A'),
      'B', count(*) filter (where verdict = 'B'),
      'C', count(*) filter (where verdict = 'C'),
      'D', count(*) filter (where verdict = 'D'),
      'E', count(*) filter (where verdict = 'E'))
  ) from public.applications
$$;

-- Public register: top applicants. Names appear only if the applicant opted in.
create or replace function public.get_leaderboard(p_limit int default 10)
returns table (rank bigint, display_name text, score smallint, verdict text, seq bigint)
language sql stable security definer set search_path = '' as $$
  select row_number() over (order by a.score desc, a.created_at asc),
         case when a.is_public then a.name else 'Anonymous Applicant' end,
         a.score, a.verdict, a.seq
  from public.applications a
  order by a.score desc, a.created_at asc
  limit least(greatest(coalesce(p_limit, 10), 1), 25)
$$;

revoke all on function public.commonform_verdict(int) from public;
revoke all on function public.submit_application(text, boolean, int, int, int, int) from public;
revoke all on function public.get_certificate(uuid) from public;
revoke all on function public.get_stats() from public;
revoke all on function public.get_leaderboard(int) from public;
grant execute on function public.submit_application(text, boolean, int, int, int, int) to anon, authenticated;
grant execute on function public.get_certificate(uuid) to anon, authenticated;
grant execute on function public.get_stats() to anon, authenticated;
grant execute on function public.get_leaderboard(int) to anon, authenticated;

notify pgrst, 'reload schema';
