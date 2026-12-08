-- All privileged functions use a closed search_path and explicit authorization.
create type public.match_status as enum ('pending','completed','skipped','expired');
create table public.coffee_shops (
 id uuid primary key default gen_random_uuid(), name varchar(150) not null check(length(trim(name))>0),
 slug varchar(180) unique not null check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 description text check(length(description)<=4000), address text check(length(address)<=500), district varchar(100), image_path text,
 google_maps_url text check(google_maps_url is null or (length(google_maps_url)<=2048 and google_maps_url ~ '^https://')),
 instagram_url text check(instagram_url is null or (length(instagram_url)<=2048 and instagram_url ~ '^https://')),
 opening_hours text check(length(opening_hours)<=500),
 elo_rating numeric(12,6) not null default 1400, total_matches integer not null default 0,
 wins integer not null default 0, losses integer not null default 0, is_active boolean not null default true,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check(wins>=0 and losses>=0 and total_matches=wins+losses),
 check(image_path is null or (length(image_path)<=300 and image_path !~ '(\.\.|://)'))
);
create index cafes_ranking on public.coffee_shops(is_active,elo_rating desc,id);
create index cafes_exposure on public.coffee_shops(is_active,total_matches,id);
create index cafes_district on public.coffee_shops(district);
create table public.matches (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id),
 cafe_a_id uuid not null references public.coffee_shops(id), cafe_b_id uuid not null references public.coffee_shops(id),
 status public.match_status not null default 'pending', created_at timestamptz not null default now(),
 expires_at timestamptz not null default (now()+interval '10 minutes'), completed_at timestamptz,
 check(cafe_a_id<>cafe_b_id), check(expires_at>created_at),
 check((status='completed')=(completed_at is not null))
);
create unique index one_pending_match on public.matches(user_id) where status='pending';
create index matches_user_time on public.matches(user_id,created_at desc);
create table public.votes (
 id uuid primary key default gen_random_uuid(), match_id uuid unique not null references public.matches(id),
 voter_id uuid not null references auth.users(id), winner_id uuid not null references public.coffee_shops(id),
 loser_id uuid not null references public.coffee_shops(id), created_at timestamptz not null default now(),
 check(winner_id<>loser_id)
);
create index votes_voter_time on public.votes(voter_id,created_at desc);
create index votes_winner on public.votes(winner_id);
create index votes_loser on public.votes(loser_id);
create index votes_created on public.votes(created_at);
create table public.rating_history (
 id uuid primary key default gen_random_uuid(), coffee_shop_id uuid not null references public.coffee_shops(id),
 vote_id uuid not null references public.votes(id), rating_before numeric(12,6) not null,
 rating_after numeric(12,6) not null, created_at timestamptz not null default now(), unique(coffee_shop_id,vote_id)
);
create index history_cafe_time on public.rating_history(coffee_shop_id,created_at,id);
create table public.admin_users(user_id uuid primary key references auth.users(id),created_at timestamptz not null default now());
create table public.matchmaking_config (
 id boolean primary key default true check(id), similar_probability numeric not null default .60,
 underexposed_probability numeric not null default .25, rating_window integer not null default 200,
 recent_pairs integer not null default 10,
 check(similar_probability>=0 and underexposed_probability>=0 and similar_probability+underexposed_probability<=1),
 check(rating_window>0 and recent_pairs between 0 and 50)
);
insert into public.matchmaking_config(id) values(true);
create table public.action_events(user_id uuid not null references auth.users(id),action text not null check(action in ('create','skip')),created_at timestamptz not null default now());
create index action_user_time on public.action_events(user_id,action,created_at desc);

alter table public.coffee_shops enable row level security;
alter table public.matches enable row level security;
alter table public.votes enable row level security;
alter table public.rating_history enable row level security;
alter table public.admin_users enable row level security;
alter table public.matchmaking_config enable row level security;
alter table public.action_events enable row level security;
revoke all on public.coffee_shops,public.matches,public.votes,public.rating_history,public.admin_users,public.matchmaking_config,public.action_events from anon,authenticated;

create function public.is_admin() returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and exists(select 1 from public.admin_users a join auth.users u on u.id=a.user_id where a.user_id=auth.uid() and u.is_anonymous=false);
$$;
create policy active_cafes on public.coffee_shops for select to anon,authenticated using(is_active or public.is_admin());
grant select on public.coffee_shops to anon,authenticated;
-- No table grants on private records, even to application administrators.
create function public.validate_vote() returns trigger language plpgsql set search_path='' as $$
begin
 if not exists(select 1 from public.matches m where m.id=new.match_id and m.user_id=new.voter_id and m.status='pending'
 and ((m.cafe_a_id=new.winner_id and m.cafe_b_id=new.loser_id) or (m.cafe_b_id=new.winner_id and m.cafe_a_id=new.loser_id))) then
 raise exception 'Invalid vote participants'; end if;
 return new;
end $$;
create trigger vote_integrity before insert on public.votes for each row execute function public.validate_vote();
create function public.immutable_record() returns trigger language plpgsql set search_path='' as $$ begin raise exception 'Voting records are immutable'; end $$;
create trigger immutable_votes before update or delete on public.votes for each row execute function public.immutable_record();
create trigger immutable_history before update or delete on public.rating_history for each row execute function public.immutable_record();

-- Internal helpers are not callable through the public API.
create function public.lock_voter() returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); begin
 if u is null then raise exception 'Authentication required' using errcode='42501'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(u::text,0)); return u;
end $$;
create function public.limit_action(u uuid,a text) returns void language plpgsql security definer set search_path='' as $$
begin
 if (select count(*) from public.action_events where user_id=u and action=a and created_at>now()-interval '1 minute')>=20
 or (select count(*) from public.action_events where user_id=u and action=a and created_at>=date_trunc('day',now() at time zone 'UTC') at time zone 'UTC')>=500 then
 raise exception 'Action rate limit reached. Please try again later.' using errcode='P0001'; end if;
 insert into public.action_events(user_id,action) values(u,a);
end $$;
create function public.match_payload(m public.matches) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('match_id',m.id,'expires_at',m.expires_at,
 'coffee_shop_a',(select jsonb_build_object('id',id,'name',name,'slug',slug,'district',district,'image_path',image_path,'description',description) from public.coffee_shops where id=m.cafe_a_id),
 'coffee_shop_b',(select jsonb_build_object('id',id,'name',name,'slug',slug,'district',district,'image_path',image_path,'description',description) from public.coffee_shops where id=m.cafe_b_id));
$$;
create function public.get_next_match() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=public.lock_voter(); m public.matches; a public.coffee_shops; b public.coffee_shops;
 cfg public.matchmaking_config; mode numeric:=random(); pivot uuid:=gen_random_uuid(); swap uuid;
begin
 update public.matches set status='expired' where user_id=u and status='pending' and (expires_at<=now() or not exists(select 1 from public.coffee_shops c where c.id=cafe_a_id and c.is_active) or not exists(select 1 from public.coffee_shops c where c.id=cafe_b_id and c.is_active));
 select * into m from public.matches where user_id=u and status='pending';
 if found then return public.match_payload(m); end if;
 if (select count(*) from (select id from public.coffee_shops where is_active limit 2) s)<2 then return null; end if;
 perform public.limit_action(u,'create');
 select * into cfg from public.matchmaking_config;
 -- Indexed pivot scans and bounded candidate sorting; never ORDER BY random() over the full catalog.
 if mode>=cfg.similar_probability and mode<cfg.similar_probability+cfg.underexposed_probability then
 select * into a from (select * from public.coffee_shops where is_active order by total_matches,id limit 40) c order by random() limit 1;
 else
 select * into a from public.coffee_shops where is_active and id>=pivot order by id limit 1;
 if not found then select * into a from public.coffee_shops where is_active order by id limit 1; end if;
 end if;
 with recent as (select cafe_a_id,cafe_b_id from public.matches where user_id=u order by created_at desc limit cfg.recent_pairs),
 candidates as (
 (select * from public.coffee_shops where is_active and id<>a.id and elo_rating between a.elo_rating-cfg.rating_window and a.elo_rating+cfg.rating_window order by elo_rating,id limit 80)
 union
 (select * from public.coffee_shops where is_active and id<>a.id and id>=pivot order by id limit 40)
 union
 (select * from public.coffee_shops where is_active and id<>a.id order by total_matches,id limit 40)
 )
 select c.* into b from candidates c order by
 exists(select 1 from recent r where (r.cafe_a_id=a.id and r.cafe_b_id=c.id) or (r.cafe_b_id=a.id and r.cafe_a_id=c.id)),
 case when mode<cfg.similar_probability then abs(c.elo_rating-a.elo_rating) else 0 end,
 random() limit 1;
 if random()<.5 then swap:=a.id; a.id:=b.id; b.id:=swap; end if;
 insert into public.matches(user_id,cafe_a_id,cafe_b_id) values(u,a.id,b.id) returning * into m;
 return public.match_payload(m);
end $$;
create function public.vote_result(v public.votes) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('vote_id',v.id,'match_id',v.match_id,'winner_id',v.winner_id,'loser_id',v.loser_id,
 'ratings',(select jsonb_agg(jsonb_build_object('coffee_shop_id',coffee_shop_id,'rating_before',rating_before,'rating_after',rating_after) order by coffee_shop_id) from public.rating_history where vote_id=v.id));
$$;
create function public.submit_vote(p_match_id uuid,p_winner_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=public.lock_voter(); m public.matches; v public.votes; w public.coffee_shops; l public.coffee_shops; loser uuid; delta numeric(12,6);
begin
 select * into m from public.matches where id=p_match_id for update;
 if not found or m.user_id<>u then raise exception 'Match not found' using errcode='42501'; end if;
 if m.status='completed' then
 select * into v from public.votes where match_id=m.id;
 if v.winner_id is distinct from p_winner_id then raise exception 'Conflicting vote retry'; end if;
 return public.vote_result(v);
 end if;
 if m.status<>'pending' or m.expires_at<=now() then raise exception 'Match expired or unavailable'; end if;
 if p_winner_id is null or p_winner_id not in (m.cafe_a_id,m.cafe_b_id) then raise exception 'Invalid winner'; end if;
 if (select count(*) from public.votes where voter_id=u and created_at>now()-interval '1 minute')>=10
 or (select count(*) from public.votes where voter_id=u and created_at>=date_trunc('day',now() at time zone 'UTC') at time zone 'UTC')>=100 then
 raise exception 'Vote limit reached. Please come back later.'; end if;
 loser:=case when p_winner_id=m.cafe_a_id then m.cafe_b_id else m.cafe_a_id end;
 perform id from public.coffee_shops where id in (p_winner_id,loser) order by id for update;
 select * into w from public.coffee_shops where id=p_winner_id;
 select * into l from public.coffee_shops where id=loser;
 if m.expires_at<=clock_timestamp() then raise exception 'Match expired'; end if;
 if not w.is_active or not l.is_active then raise exception 'A café is no longer active'; end if;
 delta:=round(32*(1-1/(1+power(10::numeric,(l.elo_rating-w.elo_rating)/400))),6);
 insert into public.votes(match_id,voter_id,winner_id,loser_id) values(m.id,u,w.id,l.id) returning * into v;
 update public.coffee_shops set elo_rating=elo_rating+delta,wins=wins+1,total_matches=total_matches+1,updated_at=now() where id=w.id;
 update public.coffee_shops set elo_rating=elo_rating-delta,losses=losses+1,total_matches=total_matches+1,updated_at=now() where id=l.id;
 insert into public.rating_history(coffee_shop_id,vote_id,rating_before,rating_after) values(w.id,v.id,w.elo_rating,w.elo_rating+delta),(l.id,v.id,l.elo_rating,l.elo_rating-delta);
 update public.matches set status='completed',completed_at=now() where id=m.id;
 return public.vote_result(v);
end $$;
create function public.skip_match(p_match_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare u uuid:=public.lock_voter(); m public.matches;
begin
 select * into m from public.matches where id=p_match_id for update;
 if not found or m.user_id<>u then raise exception 'Match not found' using errcode='42501'; end if;
 if m.status='skipped' then return; end if;
 if m.status<>'pending' then raise exception 'Match is unavailable'; end if;
 perform public.limit_action(u,'skip');
 update public.matches set status=case when expires_at<=now() then 'expired'::public.match_status else 'skipped'::public.match_status end where id=m.id;
end $$;
