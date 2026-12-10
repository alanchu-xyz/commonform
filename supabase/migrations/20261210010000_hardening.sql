-- Release hardening: idempotent filing, name rules, private-by-default.
-- RLS posture is unchanged: the table stays closed; only the RPCs are callable.

-- 1. Idempotency key: a retried request can never create a second row.
alter table public.applications add column if not exists request_id uuid;
create unique index if not exists applications_request_id_key
  on public.applications (request_id) where request_id is not null;

-- 2. Names are shown publicly (if opted in) so restrict what they can contain:
--    letters/digits/space/. ' ’ -  only, must start with a letter or digit, no runs
--    of spaces, and nothing that looks like a link.
alter table public.applications drop constraint if exists applications_name_check;
alter table public.applications drop constraint if exists applications_name_chk;
alter table public.applications add constraint applications_name_chk check (
  char_length(name) between 1 and 24
  and name = btrim(name)
  and name ~ '^[[:alnum:]][[:alnum:] .''’-]*$'
  and name !~ '  '
  and name !~* '(https?|www\.|://|\.(com|net|org|io|ca|co|me|app|dev|xyz|ly|gg))'
);

-- 3. Public name sharing is opt-in.
alter table public.applications alter column is_public set default false;

-- 4. Replace the submit function (new signature adds p_request_id).
drop function if exists public.submit_application(text, boolean, int, int, int, int);

create or replace function public.submit_application(
  p_name text, p_public boolean, p_reason int, p_c1 int, p_c2 int, p_c3 int,
  p_request_id uuid default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_name text := regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g');
  v_c1 int := least(100, greatest(0, coalesce(p_c1, 0)));
  v_c2 int := least(100, greatest(0, coalesce(p_c2, 0)));
  v_c3 int := least(100, greatest(0, coalesce(p_c3, 0)));
  v_score int;
  v_id uuid;
begin
  -- idempotent replay: same request id returns the originally filed record
  if p_request_id is not null then
    select id into v_id from public.applications where request_id = p_request_id;
    if found then return public.get_certificate(v_id); end if;
  end if;

  if char_length(v_name) < 1 or char_length(v_name) > 24
     or v_name !~ '^[[:alnum:]][[:alnum:] .''’-]*$'
     or v_name ~* '(https?|www\.|://|\.(com|net|org|io|ca|co|me|app|dev|xyz|ly|gg))' then
    raise exception 'invalid name' using errcode = '22023';
  end if;
  if p_reason is null or p_reason < 0 or p_reason > 4 then
    raise exception 'invalid reason' using errcode = '22023';
  end if;

  -- double-submit guard (no request id, e.g. a double click): identical content within 30s
  select id into v_id from public.applications
   where created_at > now() - interval '30 seconds'
     and name = v_name and c1 = v_c1 and c2 = v_c2 and c3 = v_c3 and reason = p_reason
   limit 1;
  if found then return public.get_certificate(v_id); end if;

  -- crude project-wide flood guards (no user identity exists)
  if (select count(*) from public.applications where created_at > now() - interval '1 minute') >= 120 then
    raise exception 'The Department is processing too many applications. Please queue.' using errcode = '53400';
  end if;
  if (select count(*) from public.applications where created_at > now() - interval '1 hour') >= 3000 then
    raise exception 'The Department is closed for the hour. Please try later.' using errcode = '53400';
  end if;

  v_score := round(0.30 * v_c1 + 0.30 * v_c2 + 0.40 * v_c3);

  insert into public.applications (name, is_public, reason, c1, c2, c3, score, verdict, request_id)
  values (v_name, coalesce(p_public, false), p_reason, v_c1, v_c2, v_c3, v_score,
          public.commonform_verdict(v_score), p_request_id)
  on conflict (request_id) where request_id is not null do nothing
  returning id into v_id;

  if v_id is null then  -- lost a race on the same request id
    select id into v_id from public.applications where request_id = p_request_id;
  end if;
  return public.get_certificate(v_id);
end $$;

revoke all on function public.submit_application(text, boolean, int, int, int, int, uuid) from public;
grant execute on function public.submit_application(text, boolean, int, int, int, int, uuid) to anon, authenticated;

notify pgrst, 'reload schema';
