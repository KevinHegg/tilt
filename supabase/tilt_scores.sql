-- Tilt! score board. Safe to run in an existing project: it only adds things named tilt_*.
-- Nobody can touch the table directly. The public key can only call the two functions at the bottom.
create table if not exists public.tilt_scores (
  id uuid primary key,
  player uuid not null,
  ini text not null check (ini ~ '^[A-Z0-9]{3}$'),
  score integer not null check (score between 1 and 5000000),
  balls integer not null check (balls between 0 and 200),
  day date,                               -- null for a regular game
  created_at timestamptz not null default now()
);
create index if not exists tilt_scores_all on public.tilt_scores (score desc) where day is null;
create index if not exists tilt_scores_day on public.tilt_scores (day, score desc) where day is not null;
create unique index if not exists tilt_scores_once on public.tilt_scores (player, day) where day is not null;
-- One row per post for a day, with a hashed address, only to limit how often anyone can post.
create table if not exists public.tilt_log (ip text not null, at timestamptz not null default now());
create index if not exists tilt_log_ip on public.tilt_log (ip, at);
alter table public.tilt_log enable row level security;
revoke all on public.tilt_log from anon, authenticated;
alter table public.tilt_scores enable row level security;
revoke all on public.tilt_scores from anon, authenticated;

create or replace function public.tilt_post(p_id uuid, p_player uuid, p_ini text, p_score integer, p_balls integer, p_day date default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_ip text := md5('tilt' || coalesce(split_part(nullif(current_setting('request.headers', true), '')::json ->> 'x-forwarded-for', ',', 1), ''));
begin
  if p_id is null or p_player is null or p_ini !~ '^[A-Z0-9]{3}$' or p_score < 1 or p_balls < 0 then raise exception 'bad entry'; end if;
  -- A generous ceiling on what the game can pay. It stops lazy fakes, not determined ones.
  if p_score > 60000 + p_balls * 40000 then raise exception 'score not possible'; end if;
  if p_day is not null and abs(p_day - (now() at time zone 'utc')::date) > 1 then raise exception 'wrong day'; end if;
  -- Changing the initials of a game that is already up.
  update public.tilt_scores set ini = p_ini where id = p_id and player = p_player and score = p_score;
  if found then return '{"ok":true}'; end if;
  if (select count(*) from public.tilt_log where ip = v_ip and at > now() - interval '1 hour') >= 40 then raise exception 'slow down'; end if;
  delete from public.tilt_log where at < now() - interval '1 day';
  insert into public.tilt_log (ip) values (v_ip);
  if p_day is null then
    insert into public.tilt_scores (id, player, ini, score, balls) values (p_id, p_player, p_ini, p_score, p_balls) on conflict (id) do nothing;
    delete from public.tilt_scores where day is null and player = p_player
      and id not in (select id from public.tilt_scores where day is null and player = p_player order by score desc limit 10);
  else
    insert into public.tilt_scores (id, player, ini, score, balls, day) values (p_id, p_player, p_ini, p_score, p_balls, p_day)
    on conflict (player, day) where day is not null do update
      set id = excluded.id, ini = excluded.ini, score = excluded.score, balls = excluded.balls, created_at = now()
      where public.tilt_scores.score < excluded.score;
  end if;
  return '{"ok":true}';
end $$;

create or replace function public.tilt_board(p_player uuid default null, p_day date default null)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'top', coalesce((select jsonb_agg(t) from (select ini i, score s, balls b, coalesce(player = p_player, false) me from public.tilt_scores where day is null order by score desc, created_at limit 25) t), '[]'),
    'day', coalesce((select jsonb_agg(t) from (select ini i, score s, balls b, coalesce(player = p_player, false) me from public.tilt_scores where day = p_day order by score desc, created_at limit 25) t), '[]'))
$$;

revoke all on function public.tilt_post(uuid, uuid, text, integer, integer, date) from public;
revoke all on function public.tilt_board(uuid, date) from public;
grant execute on function public.tilt_post(uuid, uuid, text, integer, integer, date) to anon, authenticated;
grant execute on function public.tilt_board(uuid, date) to anon, authenticated;
