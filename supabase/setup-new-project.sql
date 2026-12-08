-- Ngopi Mana initial setup for a project without application tables.
-- Generated from versioned migrations. No DROP / DELETE / TRUNCATE statements.
-- Run in the trusted Supabase SQL Editor. Do not use this file to upgrade an existing installation.
begin;
do $$ begin
 if to_regclass('public.coffee_shops') is not null then
   raise exception 'Ngopi Mana tables already exist. Apply only pending versioned migrations instead.';
 end if;
end $$;

-- 202612030001_core.sql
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


-- 202612030002_public_admin.sql
create function public.get_leaderboard(p_page integer default 1,p_search text default '',p_district text default '',p_ranked boolean default true) returns jsonb language sql stable security definer set search_path='' as $$
 with ranked as (select c.*,row_number() over(order by elo_rating desc,id) as rank from public.coffee_shops c where is_active and total_matches>=10),
 all_cafes as (select c.*,null::bigint as rank from public.coffee_shops c where is_active and total_matches<10 union all select * from ranked),
 filtered as (select * from all_cafes where (total_matches>=10)=p_ranked and name ilike '%'||left(p_search,150)||'%' and (p_district='' or district=p_district)),
 paged as (select f.*,coalesce((select rating_after-rating_before from public.rating_history h where h.coffee_shop_id=f.id order by created_at desc,id desc limit 1),0) as trend from filtered f order by elo_rating desc,id limit 12 offset (greatest(1,least(p_page,10000))-1)*12)
 select jsonb_build_object('items',coalesce((select jsonb_agg(to_jsonb(p) order by elo_rating desc,id) from paged p),'[]'::jsonb),'total',(select count(*) from filtered));
$$;
create function public.get_cafes(p_page integer default 1,p_search text default '',p_district text default '') returns jsonb language sql stable security definer set search_path='' as $$
 with filtered as(select * from public.coffee_shops where is_active and name ilike '%'||left(p_search,150)||'%' and (p_district='' or district=p_district)),
 paged as(select * from filtered order by name,id limit 12 offset (greatest(1,least(p_page,10000))-1)*12)
 select jsonb_build_object('items',coalesce((select jsonb_agg(to_jsonb(p) order by name,id) from paged p),'[]'::jsonb),'total',(select count(*) from filtered));
$$;
create function public.get_districts() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(district order by district),'[]'::jsonb) from (select distinct district from public.coffee_shops where is_active and district is not null) d;
$$;
create function public.get_cafe_detail(p_slug text) returns jsonb language sql stable security definer set search_path='' as $$
 with ranked as(select id,row_number() over(order by elo_rating desc,id) as rank from public.coffee_shops where is_active and total_matches>=10)
 select to_jsonb(c)||jsonb_build_object('rank',r.rank) from public.coffee_shops c left join ranked r using(id) where is_active and slug=p_slug;
$$;
create function public.get_rating_history(p_cafe_id uuid,p_page integer default 1) returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(h) order by created_at,id),'[]'::jsonb) from
 (select rh.id,rh.rating_before,rh.rating_after,rh.created_at from public.rating_history rh join public.coffee_shops c on c.id=rh.coffee_shop_id where c.is_active and c.id=p_cafe_id order by rh.created_at desc,rh.id desc limit 100 offset (greatest(1,least(p_page,1000))-1)*100) h;
$$;
create function public.admin_cafes(p_page integer default 1,p_search text default '',p_active text default '') returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not public.is_admin() then raise exception 'Administrator required' using errcode='42501'; end if;
 return (with filtered as(select * from public.coffee_shops where name ilike '%'||left(p_search,150)||'%' and (p_active='' or is_active=(p_active='active'))),
 paged as(select * from filtered order by name,id limit 12 offset (greatest(1,least(p_page,10000))-1)*12)
 select jsonb_build_object('items',coalesce((select jsonb_agg(to_jsonb(p) order by name,id) from paged p),'[]'::jsonb),'total',(select count(*) from filtered)));
end $$;
create function public.admin_save_cafe(p_data jsonb,p_id uuid default null) returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
 if not public.is_admin() then raise exception 'Administrator required' using errcode='42501'; end if;
 if p_id is null then
 insert into public.coffee_shops(name,slug,description,address,district,image_path,google_maps_url,instagram_url,opening_hours,is_active)
 values(p_data->>'name',p_data->>'slug',nullif(p_data->>'description',''),nullif(p_data->>'address',''),nullif(p_data->>'district',''),nullif(p_data->>'image_path',''),nullif(p_data->>'google_maps_url',''),nullif(p_data->>'instagram_url',''),nullif(p_data->>'opening_hours',''),coalesce((p_data->>'is_active')::boolean,true)) returning id into result;
 else
 update public.coffee_shops set name=p_data->>'name',slug=p_data->>'slug',description=nullif(p_data->>'description',''),address=nullif(p_data->>'address',''),district=nullif(p_data->>'district',''),image_path=nullif(p_data->>'image_path',''),google_maps_url=nullif(p_data->>'google_maps_url',''),instagram_url=nullif(p_data->>'instagram_url',''),opening_hours=nullif(p_data->>'opening_hours',''),is_active=coalesce((p_data->>'is_active')::boolean,true),updated_at=now() where id=p_id returning id into result;
 if result is null then raise exception 'Café not found'; end if;
 end if;
 return result;
end $$;
create function public.admin_analytics() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not public.is_admin() then raise exception 'Administrator required' using errcode='42501'; end if;
 return jsonb_build_object(
 'total_cafes',(select count(*) from public.coffee_shops),
 'active_cafes',(select count(*) from public.coffee_shops where is_active),
 'total_votes',(select count(*) from public.votes),
 'completed_matches',(select count(*) from public.matches where status='completed'),
 'voting_accounts',(select count(distinct voter_id) from public.votes),
 'activity',(select coalesce(jsonb_agg(to_jsonb(s) order by day),'[]'::jsonb) from (select date_trunc('day',created_at at time zone 'UTC') as day,count(*) as votes from public.votes where created_at>=now()-interval '30 days' group by 1) s),
 'recent',(select coalesce(jsonb_agg(to_jsonb(s) order by created_at desc),'[]'::jsonb) from (select v.id,w.name as winner,l.name as loser,v.created_at from public.votes v join public.coffee_shops w on w.id=v.winner_id join public.coffee_shops l on l.id=v.loser_id order by v.created_at desc limit 20) s));
end $$;
-- Explicit allow-list. Internal helpers and trigger functions remain inaccessible.
revoke execute on function
 public.is_admin(),public.validate_vote(),public.immutable_record(),public.lock_voter(),public.limit_action(uuid,text),
 public.match_payload(public.matches),public.get_next_match(),public.vote_result(public.votes),public.submit_vote(uuid,uuid),public.skip_match(uuid),
 public.get_leaderboard(integer,text,text,boolean),public.get_cafes(integer,text,text),public.get_districts(),public.get_cafe_detail(text),public.get_rating_history(uuid,integer),
 public.admin_cafes(integer,text,text),public.admin_save_cafe(jsonb,uuid),public.admin_analytics()
from public,anon,authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.get_next_match(),public.submit_vote(uuid,uuid),public.skip_match(uuid) to authenticated;
grant execute on function public.get_leaderboard(integer,text,text,boolean),public.get_cafes(integer,text,text),public.get_districts(),public.get_cafe_detail(text),public.get_rating_history(uuid,integer) to anon,authenticated;
grant execute on function public.admin_cafes(integer,text,text),public.admin_save_cafe(jsonb,uuid),public.admin_analytics() to authenticated;
-- is_admin is used by the café read policy; unauthenticated users need its safe boolean answer.
grant execute on function public.is_admin() to anon;


-- 202612030003_storage.sql
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('cafe-images','cafe-images',true,2097152,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=true,file_size_limit=2097152,allowed_mime_types=excluded.allowed_mime_types;
create policy cafe_images_read on storage.objects for select to anon,authenticated using(bucket_id='cafe-images');
create policy cafe_images_insert on storage.objects for insert to authenticated with check(bucket_id='cafe-images' and public.is_admin());
create policy cafe_images_update on storage.objects for update to authenticated using(bucket_id='cafe-images' and public.is_admin()) with check(bucket_id='cafe-images' and public.is_admin());
create policy cafe_images_delete on storage.objects for delete to authenticated using(bucket_id='cafe-images' and public.is_admin());


-- 202612030004_match_location.sql
-- Public venue locations, never identities or pre-vote Elo, in matchmaking responses.
create or replace function public.match_payload(m public.matches) returns jsonb
language sql stable set search_path='' as $$
 select jsonb_build_object('match_id',m.id,'expires_at',m.expires_at,
 'coffee_shop_a',(select jsonb_build_object('id',id,'name',name,'slug',slug,'district',district,'address',address,'google_maps_url',google_maps_url,'image_path',image_path,'description',description) from public.coffee_shops where id=m.cafe_a_id),
 'coffee_shop_b',(select jsonb_build_object('id',id,'name',name,'slug',slug,'district',district,'address',address,'google_maps_url',google_maps_url,'image_path',image_path,'description',description) from public.coffee_shops where id=m.cafe_b_id));
$$;
revoke all on function public.match_payload(public.matches) from public,anon,authenticated;


-- 202612080001_submissions.sql
-- Private community proposals. Public catalog writes remain administrator-only.
create table public.submission_regions (
 regency text not null, district text not null, primary key(regency,district)
);
insert into public.submission_regions(regency,district) values
('Kota Yogyakarta','Danurejan'),
('Kota Yogyakarta','Gedongtengen'),
('Kota Yogyakarta','Gondokusuman'),
('Kota Yogyakarta','Gondomanan'),
('Kota Yogyakarta','Jetis'),
('Kota Yogyakarta','Kotagede'),
('Kota Yogyakarta','Kraton'),
('Kota Yogyakarta','Mantrijeron'),
('Kota Yogyakarta','Mergangsan'),
('Kota Yogyakarta','Ngampilan'),
('Kota Yogyakarta','Pakualaman'),
('Kota Yogyakarta','Tegalrejo'),
('Kota Yogyakarta','Umbulharjo'),
('Kota Yogyakarta','Wirobrajan'),
('Sleman','Berbah'),
('Sleman','Cangkringan'),
('Sleman','Depok'),
('Sleman','Gamping'),
('Sleman','Godean'),
('Sleman','Kalasan'),
('Sleman','Minggir'),
('Sleman','Mlati'),
('Sleman','Moyudan'),
('Sleman','Ngaglik'),
('Sleman','Ngemplak'),
('Sleman','Pakem'),
('Sleman','Prambanan'),
('Sleman','Seyegan'),
('Sleman','Sleman'),
('Sleman','Tempel'),
('Sleman','Turi'),
('Bantul','Bambanglipuro'),
('Bantul','Banguntapan'),
('Bantul','Bantul'),
('Bantul','Dlingo'),
('Bantul','Imogiri'),
('Bantul','Jetis'),
('Bantul','Kasihan'),
('Bantul','Kretek'),
('Bantul','Pajangan'),
('Bantul','Pandak'),
('Bantul','Piyungan'),
('Bantul','Pleret'),
('Bantul','Pundong'),
('Bantul','Sanden'),
('Bantul','Sedayu'),
('Bantul','Sewon'),
('Bantul','Srandakan'),
('Kulon Progo','Galur'),
('Kulon Progo','Girimulyo'),
('Kulon Progo','Kalibawang'),
('Kulon Progo','Kokap'),
('Kulon Progo','Lendah'),
('Kulon Progo','Nanggulan'),
('Kulon Progo','Panjatan'),
('Kulon Progo','Pengasih'),
('Kulon Progo','Samigaluh'),
('Kulon Progo','Sentolo'),
('Kulon Progo','Temon'),
('Kulon Progo','Wates'),
('Gunungkidul','Gedangsari'),
('Gunungkidul','Girisubo'),
('Gunungkidul','Karangmojo'),
('Gunungkidul','Ngawen'),
('Gunungkidul','Nglipar'),
('Gunungkidul','Paliyan'),
('Gunungkidul','Panggang'),
('Gunungkidul','Patuk'),
('Gunungkidul','Playen'),
('Gunungkidul','Ponjong'),
('Gunungkidul','Purwosari'),
('Gunungkidul','Rongkop'),
('Gunungkidul','Saptosari'),
('Gunungkidul','Semanu'),
('Gunungkidul','Semin'),
('Gunungkidul','Tanjungsari'),
('Gunungkidul','Tepus'),
('Gunungkidul','Wonosari');
alter table public.coffee_shops add column latitude double precision, add column longitude double precision, add column google_place_key text;
create unique index coffee_shops_google_place_key on public.coffee_shops(google_place_key) where google_place_key is not null;
create table public.cafe_submissions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id),
 request_id uuid unique not null,
 data jsonb not null,
 status text not null default 'uploading' check(status in ('uploading','pending','changes_requested','approved','rejected')),
 front_path text, interior_path text, front_hash text, interior_hash text,
 feedback text not null default '' check(length(feedback)<=2000),
 cafe_id uuid references public.coffee_shops(id),
 reviewed_by uuid references auth.users(id), reviewed_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check (status='uploading' or (front_path is not null and interior_path is not null and front_hash<>interior_hash)),
 check ((status='approved')=(cafe_id is not null))
);
create index cafe_submissions_user_created on public.cafe_submissions(user_id,created_at desc);
create index cafe_submissions_status_updated on public.cafe_submissions(status,updated_at desc);
create table public.submission_attempts (
 request_id uuid primary key, user_id uuid not null references auth.users(id), created_at timestamptz not null default now()
);
create index submission_attempts_user_date on public.submission_attempts(user_id,created_at);
alter table public.submission_regions enable row level security;
alter table public.cafe_submissions enable row level security;
alter table public.submission_attempts enable row level security;
revoke all on public.submission_regions,public.cafe_submissions,public.submission_attempts from anon,authenticated;
grant select on public.submission_regions to anon,authenticated;
create policy region_read on public.submission_regions for select to anon,authenticated using(true);
-- No public table access; bounded RPCs expose only the owner's proposals or the admin queue.
create function public.verified_submitter(p_user uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from auth.users where id=p_user and not is_anonymous and email_confirmed_at is not null and email is not null);
$$;
create function public.validate_submission(p jsonb) returns void language plpgsql security definer set search_path='' as $$
begin
 if jsonb_typeof(p)<>'object' or
 coalesce(length(trim(p->>'name')),0) not between 3 and 100 or
 coalesce(length(p->>'branch'),0)>100 or
 coalesce(length(trim(p->>'name')||case when coalesce(p->>'branch','')='' then '' else ' — '||trim(p->>'branch') end),0)>150 or
 length(concat_ws(', ',p->>'address',p->>'village',p->>'district',p->>'regency','DI Yogyakarta'))>500 or
 (coalesce((p->>'has_branches')::boolean,false) and coalesce(length(trim(p->>'branch')),0)<2) or
 coalesce(length(trim(p->>'description')),0) not between 50 and 500 or
 coalesce(length(trim(p->>'address')),0) not between 15 and 500 or
 coalesce(length(trim(p->>'village')),0) not between 2 and 100 or
 coalesce(length(p->>'notes'),0)>1000 or
 not exists(select 1 from public.submission_regions where regency=p->>'regency' and district=p->>'district') or
 coalesce(p->>'relationship','') not in ('visitor','owner','staff') or
 coalesce(p->>'operating_status','') not in ('open','not_open','unsure') or
 coalesce((p->>'accuracy_consent')::boolean,false)=false or
 coalesce((p->>'photo_consent')::boolean,false)=false or
 coalesce((p->>'review_consent')::boolean,false)=false or
 coalesce((p->>'latitude')::double precision,0) not between -8.25 and -7.45 or
 coalesce((p->>'longitude')::double precision,0) not between 109.95 and 110.85 or
 coalesce(p->>'maps_url','') !~ '^https://(www\.)?google\.com/maps/(place/|search/\?api=1&query=)' or
 coalesce(length(p->>'maps_url'),0)>4000 or
 coalesce(p->>'maps_key','') !~ '^(place:[A-Za-z0-9_-]{10,250}|cid:[0-9]{1,30}|ftid:0x[0-9a-f]+:0x[0-9a-f]+)$' or
 (coalesce(p->>'official_url','')<>'' and (length(p->>'official_url')>500 or p->>'official_url' !~ '^https://[^ /]+')) then
 raise exception 'Form tidak valid. Periksa kolom wajib, persetujuan, tautan tempat dan wilayah DIY.' using errcode='22023';
 end if;
end $$;
create function public.submission_duplicates(p_name text,p_district text,p_latitude double precision,p_longitude double precision,p_maps_key text default '') returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(c)),'[]'::jsonb) from (
 select id,name,slug,address,district from public.coffee_shops where is_active and (
 google_place_key=p_maps_key or
 (district=p_district and (lower(name) like '%'||lower(left(trim(p_name),100))||'%' or lower(left(trim(p_name),100)) like '%'||lower(name)||'%')) or
 (abs(latitude-p_latitude)<0.001 and abs(longitude-p_longitude)<0.001))
 order by name,id limit 8) c;
$$;
-- Only the Edge Function calls reservation/finalization after verifying the JWT and CAPTCHA.
-- p_user is NEVER accepted from the browser; it is the result of auth.getUser(token).
create function public.reserve_submission(p_user uuid,p_request uuid,p_data jsonb,p_revision uuid default null) returns public.cafe_submissions language plpgsql security definer set search_path='' as $$
declare s public.cafe_submissions;
begin
 if not public.verified_submitter(p_user) then raise exception 'Email terverifikasi diperlukan' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,812));
 perform public.validate_submission(p_data);
 select * into s from public.cafe_submissions where request_id=p_request;
 if found then
  if s.user_id<>p_user or s.data<>p_data then raise exception 'Request ID sudah dipakai'; end if;
  return s;
 end if;
 if (select count(*) from public.submission_attempts where user_id=p_user and created_at>=date_trunc('day',now() at time zone 'UTC') at time zone 'UTC')>=2 then
  raise exception 'Maksimal 2 pengajuan atau perbaikan per hari (UTC)';
 end if;
 if p_revision is null and (select count(*) from public.cafe_submissions where user_id=p_user and (status in ('pending','changes_requested') or (status='uploading' and updated_at>now()-interval '1 hour')))>=5 then
  raise exception 'Maksimal 5 usulan yang masih menunggu';
 end if;
 perform pg_advisory_xact_lock(hashtextextended(p_data->>'maps_key',813));
 if exists(select 1 from public.coffee_shops where google_place_key=p_data->>'maps_key') or exists(
 select 1 from public.cafe_submissions where id is distinct from p_revision and data->>'maps_key'=p_data->>'maps_key' and
 (status in ('pending','changes_requested','approved') or (status='uploading' and updated_at>now()-interval '1 hour'))) then
  raise exception 'Tempat ini sudah terdaftar atau sedang ditinjau';
 end if;
 if exists(select 1 from public.coffee_shops where district=p_data->>'district' and lower(name)=lower(trim(p_data->>'name')||case when coalesce(p_data->>'branch','')='' then '' else ' — '||trim(p_data->>'branch') end)) then
  raise exception 'Nama dan cabang ini sudah ada dalam katalog';
 end if;
 if p_revision is not null then
  select * into s from public.cafe_submissions where id=p_revision for update;
  if not found or s.user_id<>p_user or s.status<>'changes_requested' then raise exception 'Usulan tidak dapat diperbaiki' using errcode='42501'; end if;
  update public.cafe_submissions set data=p_data,status='uploading',request_id=p_request,front_path=null,interior_path=null,front_hash=null,interior_hash=null,updated_at=now() where id=p_revision returning * into s;
 else
  insert into public.cafe_submissions(user_id,request_id,data) values(p_user,p_request,p_data) returning * into s;
 end if;
 insert into public.submission_attempts(request_id,user_id) values(p_request,p_user);
 return s;
end $$;
create function public.finalize_submission(p_user uuid,p_request uuid,p_front_hash text,p_interior_hash text) returns uuid language plpgsql security definer set search_path='' as $$
declare s public.cafe_submissions; prefix text;
begin
 select * into s from public.cafe_submissions where request_id=p_request and user_id=p_user for update;
 if not found then raise exception 'Usulan tidak ditemukan'; end if;
 if s.status<>'uploading' then return s.id; end if;
 if s.updated_at<now()-interval '1 hour' then raise exception 'Unggahan kedaluwarsa. Buat pengajuan baru'; end if;
 if not public.verified_submitter(p_user) then raise exception 'Email terverifikasi diperlukan'; end if;
 if coalesce(p_front_hash,'') !~ '^[0-9a-f]{64}$' or coalesce(p_interior_hash,'') !~ '^[0-9a-f]{64}$' or p_front_hash=p_interior_hash then raise exception 'Gunakan dua foto berbeda'; end if;
 prefix:=p_user::text||'/'||p_request::text||'/';
 if not exists(select 1 from storage.objects where bucket_id='cafe-submissions' and name=prefix||'front.jpg') or not exists(select 1 from storage.objects where bucket_id='cafe-submissions' and name=prefix||'interior.jpg') then raise exception 'Dua foto tervalidasi diperlukan'; end if;
 update public.cafe_submissions set status='pending',front_path=prefix||'front.jpg',interior_path=prefix||'interior.jpg',front_hash=p_front_hash,interior_hash=p_interior_hash,updated_at=now() where id=s.id;
 return s.id;
end $$;
create function public.list_submissions(p_page integer default 1,p_admin boolean default false,p_status text default '') returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or (p_admin and not public.is_admin()) then raise exception 'Tidak diizinkan' using errcode='42501'; end if;
 return (with filtered as(select id,data,status,front_path,interior_path,feedback,cafe_id,created_at,updated_at from public.cafe_submissions where (p_admin or user_id=auth.uid()) and (p_status='' or status=p_status)),
 paged as(select * from filtered order by updated_at desc,id limit 12 offset (greatest(1,least(p_page,10000))-1)*12)
 select jsonb_build_object('items',coalesce((select jsonb_agg(to_jsonb(p)) from paged p),'[]'::jsonb),'total',(select count(*) from filtered)));
end $$;
create function public.review_submission(p_id uuid,p_action text,p_feedback text default '',p_slug text default '') returns uuid language plpgsql security definer set search_path='' as $$
declare s public.cafe_submissions; result uuid; photo text;
begin
 if not public.is_admin() then raise exception 'Administrator required' using errcode='42501'; end if;
 -- Serialize publication and lock the proposal so concurrent approvals cannot duplicate a venue.
 perform pg_advisory_xact_lock(814,1);
 select * into s from public.cafe_submissions where id=p_id for update;
 if not found then raise exception 'Usulan tidak ditemukan'; end if;
 if s.status='approved' and p_action='approve' then return s.cafe_id; end if;
 if s.status<>'pending' then raise exception 'Usulan tidak sedang menunggu review'; end if;
 if p_action in ('reject','request_changes') then
  if length(trim(p_feedback)) not between 10 and 2000 then raise exception 'Alasan review harus 10–2000 karakter'; end if;
  update public.cafe_submissions set status=case when p_action='reject' then 'rejected' else 'changes_requested' end,feedback=trim(p_feedback),reviewed_by=auth.uid(),reviewed_at=now(),updated_at=now() where id=p_id;
  return null;
 end if;
 if p_action<>'approve' or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(p_slug) not between 3 and 180 then raise exception 'Aksi atau slug tidak valid'; end if;
 perform public.validate_submission(s.data);
 if s.data->>'operating_status'<>'open' then raise exception 'Kedai harus sudah buka; minta perbaikan status terlebih dahulu'; end if;
 if exists(select 1 from public.coffee_shops where google_place_key=s.data->>'maps_key' or slug=p_slug or (district=s.data->>'district' and lower(name)=lower(trim(s.data->>'name')||case when coalesce(s.data->>'branch','')='' then '' else ' — '||trim(s.data->>'branch') end))) then raise exception 'Kedai atau slug sudah terdaftar'; end if;
 photo:='community/'||s.id::text;
 if not exists(select 1 from storage.objects where bucket_id='cafe-submissions' and name=s.front_path) then raise exception 'Foto tervalidasi tidak tersedia'; end if;
 insert into public.coffee_shops(name,slug,description,address,district,image_path,google_maps_url,is_active,latitude,longitude,google_place_key)
 values(trim(s.data->>'name')||case when coalesce(s.data->>'branch','')='' then '' else ' — '||trim(s.data->>'branch') end,p_slug,s.data->>'description',concat_ws(', ',s.data->>'address',s.data->>'village',s.data->>'district',s.data->>'regency','DI Yogyakarta'),s.data->>'district',photo,s.data->>'maps_url',true,(s.data->>'latitude')::double precision,(s.data->>'longitude')::double precision,s.data->>'maps_key') returning id into result;
 update public.cafe_submissions set status='approved',cafe_id=result,feedback='Usulan disetujui. Terima kasih!',reviewed_by=auth.uid(),reviewed_at=now(),updated_at=now() where id=p_id;
 return result;
end $$;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('cafe-submissions','cafe-submissions',false,2097152,array['image/jpeg']);
-- Policy helper avoids granting direct reads of proposals to storage callers.
create function public.can_read_submission_photo(p_path text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.cafe_submissions s where (s.user_id=auth.uid() or public.is_admin()) and p_path in (s.front_path,s.interior_path));
$$;
create policy submission_photo_read on storage.objects for select to authenticated using(bucket_id='cafe-submissions' and public.can_read_submission_photo(name));
revoke all on function public.verified_submitter(uuid),public.validate_submission(jsonb),public.submission_duplicates(text,text,double precision,double precision,text),public.reserve_submission(uuid,uuid,jsonb,uuid),public.finalize_submission(uuid,uuid,text,text),public.list_submissions(integer,boolean,text),public.review_submission(uuid,text,text,text),public.can_read_submission_photo(text) from public,anon,authenticated;
grant execute on function public.submission_duplicates(text,text,double precision,double precision,text),public.list_submissions(integer,boolean,text),public.review_submission(uuid,text,text,text),public.can_read_submission_photo(text) to authenticated;
grant execute on function public.reserve_submission(uuid,uuid,jsonb,uuid),public.finalize_submission(uuid,uuid,text,text) to service_role;
grant all on public.cafe_submissions,public.submission_attempts to service_role;
-- Role membership alone is insufficient until the permanent email account is confirmed.
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and exists(select 1 from public.admin_users a join auth.users u on u.id=a.user_id where a.user_id=auth.uid() and u.is_anonymous=false and u.email_confirmed_at is not null);
$$;

-- Generated from src/data/jogja-cafes.json. See docs/CAFE_SOURCES.md.
-- Real venue facts, reviewed 2026-12-03; photographs are labeled illustrations.
-- No imported Google ratings, reviews, visitor identities, or fabricated votes.
-- Retire ONLY recognizable fictional seed records; preserve all voting history.
update public.coffee_shops set is_active=false, updated_at=now()
where slug in ('ruang-senja','kopi-halaman','sela-coffee','titik-teduh','pagi-pelan','nara-brew','lantai-dua','kebun-kecil','antara-kopi','sore-studio','jendela-utara','rona-roastery')
  and description like '%Demonstration venue.%' and image_path like 'demo/%';

insert into public.coffee_shops(id,name,slug,district,address,description,image_path,google_maps_url,instagram_url,opening_hours) values
('71000000-0000-4000-8000-000000000001','Hayati Specialty Coffee','hayati-specialty-coffee','Depok','Jl. Demangan Baru No. 7, Caturtunggal, Depok, Sleman, DI Yogyakarta 55281','Kedai Hayati di Demangan Baru, bagian dari Hayati Coffee Roaster.','external/hayati-specialty-coffee','https://maps.google.com/?q=Demangan+Baru+No.+7+Caturtunggal+Depok+Sleman+55281',null,null),
('71000000-0000-4000-8000-000000000002','Klinik Kopi','klinik-kopi','Ngaglik','Jl. Kaliurang KM 7,8, Gang Bima, Sinduharjo, Ngaglik, Sleman, DI Yogyakarta','Kedai kopi di kawasan Sinduharjo, utara Yogyakarta.','external/klinik-kopi','https://www.google.com/maps/search/?api=1&query=Klinik%20Kopi%20Jl.%20Kaliurang%20KM%207%2C8%2C%20Gang%20Bima%2C%20Sinduharjo%2C%20Ngaglik%2C%20Sleman%2C%20DI%20Yogyakarta',null,null),
('71000000-0000-4000-8000-000000000003','Blanco Coffee and Books','blanco-coffee-and-books','Jetis','Jl. Kranggan No. 30, Cokrodiningratan, Jetis, Kota Yogyakarta','Coffee shop Blanco di Jalan Kranggan, Yogyakarta.','external/blanco-coffee-and-books','https://www.google.com/maps/search/?api=1&query=Blanco%20Coffee%20and%20Books%20Jl.%20Kranggan%20No.%2030%2C%20Cokrodiningratan%2C%20Jetis%2C%20Kota%20Yogyakarta',null,null),
('71000000-0000-4000-8000-000000000004','Simetri Coffee Roaster','simetri-coffee-roaster','Gondokusuman','Jl. Sabirin No. 20, Kotabaru, Gondokusuman, Kota Yogyakarta 55224','Coffee roaster di kawasan Kotabaru dengan lokasi yang ditautkan akun resmi kedai.','external/simetri-coffee-roaster','https://www.google.com/maps/place/Simetri+Coffee+Roaster/@-7.7843039,110.3734324,19.24z/data=!4m6!3m5!1s0x2e7a58321847366b:0x2d1c974a3f408e1e!8m2!3d-7.784344!4d110.3740934!16s%2Fg%2F11dxnm7j9g',null,null),
('71000000-0000-4000-8000-000000000005','Epic Coffee & Epilog Furniture','epic-coffee-epilog-furniture','Ngaglik','Jl. Palagan Tentara Pelajar No. 29, Mudal, Sariharjo, Ngaglik, Sleman, DI Yogyakarta','Kedai kopi dan ruang furnitur di Jalan Palagan Tentara Pelajar.','external/epic-coffee-epilog-furniture','https://www.google.com/maps/search/?api=1&query=Epic%20Coffee%20%26%20Epilog%20Furniture%20Jl.%20Palagan%20Tentara%20Pelajar%20No.%2029%2C%20Mudal%2C%20Sariharjo%2C%20Ngaglik%2C%20Sleman%2C%20DI%20Yogyakarta',null,null),
('71000000-0000-4000-8000-000000000006','Silol Kopi & Eatery','silol-kopi-eatery','Gondokusuman','Jl. Suroto No. 7, Kotabaru, Gondokusuman, Kota Yogyakarta','Kedai kopi dan tempat makan di kawasan Kotabaru.','external/silol-kopi-eatery','https://www.google.com/maps/search/?api=1&query=Silol%20Kopi%20%26%20Eatery%20Jl.%20Suroto%20No.%207%2C%20Kotabaru%2C%20Gondokusuman%2C%20Kota%20Yogyakarta',null,null),
('71000000-0000-4000-8000-000000000007','Lantai Bumi Coffee & Space','lantai-bumi-coffee-space','Mlati','Pogung Baru Blok C28, Sinduadi, Mlati, Sleman, DI Yogyakarta 55284','Kedai kopi di kawasan Pogung Baru, Sinduadi.','external/lantai-bumi-coffee-space','https://www.google.com/maps/search/?api=1&query=Lantai%20Bumi%20Coffee%20%26%20Space%20Pogung%20Baru%20Blok%20C28%2C%20Sinduadi%2C%20Mlati%2C%20Sleman%2C%20DI%20Yogyakarta%2055284',null,null),
('71000000-0000-4000-8000-000000000008','Ekologi Desk & Coffee','ekologi-desk-coffee','Depok','Jl. Pandean Sari Blok IV No. 10A, Condongcatur, Depok, Sleman, DI Yogyakarta','Kedai kopi dengan konsep ruang kerja di Condongcatur.','external/ekologi-desk-coffee','https://www.google.com/maps/search/?api=1&query=Ekologi%20Desk%20%26%20Coffee%20Jl.%20Pandean%20Sari%20Blok%20IV%20No.%2010A%2C%20Condongcatur%2C%20Depok%2C%20Sleman%2C%20DI%20Yogyakarta',null,null),
('71000000-0000-4000-8000-000000000009','Couvee Seturan','couvee-seturan','Depok','Jl. Seturan Raya No. 88, Kledokan, Caturtunggal, Depok, Sleman, DI Yogyakarta','Cabang Couvee di Jalan Seturan Raya.','external/couvee-seturan','https://www.google.com/maps/place/Couvee+-+Seturan/@-7.7717774,110.4073499,17z/data=!3m1!4b1!4m5!3m4!1s0x2e7a590e156f7c1f:0x2502cff3b7310971!8m2!3d-7.7717774!4d110.4095386',null,null),
('71000000-0000-4000-8000-000000000010','Couvee Kaliurang','couvee-kaliurang','Depok','Jl. Kaliurang KM 5, Jl. Pandega Karya No. 18, Caturtunggal, Depok, Sleman, DI Yogyakarta 55281','Cabang Couvee di kawasan Kaliurang dan Pandega Karya.','external/couvee-kaliurang','https://maps.app.goo.gl/uR1uTixstwCHiVmX7',null,null),
('71000000-0000-4000-8000-000000000011','Couvee Ahmad Dahlan','couvee-ahmad-dahlan','Ngampilan','Jl. KH. Ahmad Dahlan No. 98, Notoprajan, Ngampilan, Kota Yogyakarta','Cabang Couvee di Jalan KH. Ahmad Dahlan.','external/couvee-ahmad-dahlan','https://www.google.com/maps/place/Couvee+Ahmad+Dahlan/@-7.8011084,110.3563877,17z/data=!3m1!4b1!4m5!3m4!1s0x2e7a573e13d94583:0x8fcc28ae24625944!8m2!3d-7.8011084!4d110.3585764',null,null),
('71000000-0000-4000-8000-000000000012','BRI x COUVEE','bri-x-couvee','Gondokusuman','Jl. Sagan Timur No. 123, Terban, Gondokusuman, Kota Yogyakarta 55223','Gerai BRI x COUVEE di kawasan Sagan.','external/bri-x-couvee','https://maps.app.goo.gl/ryWRhageBRgV9xfCA',null,null),
('71000000-0000-4000-8000-000000000013','Space Roastery — Space Coffee Bar','space-roastery-space-coffee-bar','Mlati','Kutu Patran, Sinduadi, Mlati, Sleman','Space Roastery — Space Coffee Bar berada di kawasan Mlati, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/space-roastery-space-coffee-bar','https://www.google.com/maps/search/?api=1&query=Space%20Roastery%20%E2%80%94%20Space%20Coffee%20Bar%20Kutu%20Patran%2C%20Sinduadi%2C%20Mlati%2C%20Sleman',null,null),
('71000000-0000-4000-8000-000000000014','Tadasih','tadasih','Kraton','Jl. Langenarjan Kidul No. 29, Panembahan, Kraton, Yogyakarta','Tadasih berada di kawasan Kraton, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/tadasih','https://www.google.com/maps/search/?api=1&query=Tadasih%20Jl.%20Langenarjan%20Kidul%20No.%2029%2C%20Panembahan%2C%20Kraton%2C%20Yogyakarta',null,null),
('71000000-0000-4000-8000-000000000015','Toko Kopi TUKU — Kotabaru','toko-kopi-tuku-kotabaru','Gondokusuman','Jl. Sajiono No. 15, Kotabaru, Gondokusuman, Yogyakarta','Toko Kopi TUKU — Kotabaru berada di kawasan Gondokusuman, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/toko-kopi-tuku-kotabaru','https://www.google.com/maps/search/?api=1&query=Toko%20Kopi%20TUKU%20%E2%80%94%20Kotabaru%20Jl.%20Sajiono%20No.%2015%2C%20Kotabaru%2C%20Gondokusuman%2C%20Yogyakarta',null,null),
('71000000-0000-4000-8000-000000000016','Tanamera Coffee — Yogyakarta','tanamera-coffee-yogyakarta','Jetis','Jl. Jend. Sudirman No. 3, Cokrodiningratan, Jetis, Yogyakarta','Tanamera Coffee — Yogyakarta berada di kawasan Jetis, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/tanamera-coffee-yogyakarta','https://www.google.com/maps/search/?api=1&query=Tanamera%20Coffee%20%E2%80%94%20Yogyakarta%20Jl.%20Jend.%20Sudirman%20No.%203%2C%20Cokrodiningratan%2C%20Jetis%2C%20Yogyakarta',null,null),
('71000000-0000-4000-8000-000000000017','Punika Deli','punika-deli','Depok','Royal Ambarrukmo, Jl. Laksda Adisutjipto No. 81, Yogyakarta','Punika Deli berada di kawasan Depok, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/punika-deli','https://www.google.com/maps/search/?api=1&query=Punika%20Deli%20Royal%20Ambarrukmo%2C%20Jl.%20Laksda%20Adisutjipto%20No.%2081%2C%20Yogyakarta',null,null),
('71000000-0000-4000-8000-000000000018','Tugu Lor','tugu-lor','Jetis','Jl. A.M. Sangaji No. 72, Cokrodiningratan, Jetis, Yogyakarta','Tugu Lor berada di kawasan Jetis, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/tugu-lor','https://www.google.com/maps/search/?api=1&query=Tugu%20Lor%20Jl.%20A.M.%20Sangaji%20No.%2072%2C%20Cokrodiningratan%2C%20Jetis%2C%20Yogyakarta',null,null),
('71000000-0000-4000-8000-000000000019','Warung Kopi Merapi','warung-kopi-merapi','Cangkringan','Dusun Petung, Kepuharjo, Cangkringan, Sleman','Warung Kopi Merapi berada di kawasan Cangkringan, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/warung-kopi-merapi','https://www.google.com/maps/search/?api=1&query=Warung%20Kopi%20Merapi%20Dusun%20Petung%2C%20Kepuharjo%2C%20Cangkringan%2C%20Sleman',null,null),
('71000000-0000-4000-8000-000000000020','Warung Kopi Klotok','warung-kopi-klotok','Pakem','Jl. Kaliurang KM 16, Kledokan, Pakembinangun, Pakem, Sleman','Warung Kopi Klotok berada di kawasan Pakem, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/warung-kopi-klotok','https://www.google.com/maps/search/?api=1&query=Warung%20Kopi%20Klotok%20Jl.%20Kaliurang%20KM%2016%2C%20Kledokan%2C%20Pakembinangun%2C%20Pakem%2C%20Sleman',null,null),
('71000000-0000-4000-8000-000000000021','Roaster and Bear','roaster-and-bear','Jetis','Jl. P. Mangkubumi No. 52, Gowongan, Jetis, Yogyakarta','Roaster and Bear berada di kawasan Jetis, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/roaster-and-bear','https://www.google.com/maps/search/?api=1&query=Roaster%20and%20Bear%20Jl.%20P.%20Mangkubumi%20No.%2052%2C%20Gowongan%2C%20Jetis%2C%20Yogyakarta',null,null),
('71000000-0000-4000-8000-000000000022','Legend Coffee','legend-coffee','Gondokusuman','Jl. Abu Bakar Ali No. 24, Kotabaru, Gondokusuman, Yogyakarta','Legend Coffee berada di kawasan Gondokusuman, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/legend-coffee','https://www.google.com/maps/search/?api=1&query=Legend%20Coffee%20Jl.%20Abu%20Bakar%20Ali%20No.%2024%2C%20Kotabaru%2C%20Gondokusuman%2C%20Yogyakarta',null,null),
('71000000-0000-4000-8000-000000000023','Loko Cafe — Malioboro','loko-cafe-malioboro','Gedongtengen','Jl. Pasar Kembang No. 3A, Sosromenduran, Gedongtengen, Yogyakarta','Loko Cafe — Malioboro berada di kawasan Gedongtengen, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/loko-cafe-malioboro','https://www.google.com/maps/search/?api=1&query=Loko%20Cafe%20%E2%80%94%20Malioboro%20Jl.%20Pasar%20Kembang%20No.%203A%2C%20Sosromenduran%2C%20Gedongtengen%2C%20Yogyakarta',null,null),
('71000000-0000-4000-8000-000000000024','Kalluna','kalluna','Gondokusuman','Jl. Sajiono No. 13, Kotabaru, Gondokusuman, Yogyakarta','Kalluna berada di kawasan Gondokusuman, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/kalluna','https://www.google.com/maps/search/?api=1&query=Kalluna%20Jl.%20Sajiono%20No.%2013%2C%20Kotabaru%2C%20Gondokusuman%2C%20Yogyakarta',null,null),
('71000000-0000-4000-8000-000000000025','Kebon Ndalem Coffee & Eatery','kebon-ndalem-coffee-eatery','Jetis','Jl. Pangeran Mangkubumi No. 101, Gowongan, Jetis, Yogyakarta','Kebon Ndalem Coffee & Eatery berada di kawasan Jetis, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/kebon-ndalem-coffee-eatery','https://www.google.com/maps/search/?api=1&query=Kebon%20Ndalem%20Coffee%20%26%20Eatery%20Jl.%20Pangeran%20Mangkubumi%20No.%20101%2C%20Gowongan%2C%20Jetis%2C%20Yogyakarta',null,null),
('71000000-0000-4000-8000-000000000026','Carney Co','carney-co','Depok','Jl. Padjajaran, Maguwoharjo, Depok, Sleman','Carney Co berada di kawasan Depok, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/carney-co','https://www.google.com/maps/search/?api=1&query=Carney%20Co%20Jl.%20Padjajaran%2C%20Maguwoharjo%2C%20Depok%2C%20Sleman',null,null),
('71000000-0000-4000-8000-000000000027','Tusen Coffee & Bar','tusen-coffee-bar','Gondokusuman','Jl. Sunaryo No. 12, Kotabaru, Yogyakarta','Tusen Coffee & Bar berada di kawasan Gondokusuman, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/tusen-coffee-bar','https://www.google.com/maps/search/?api=1&query=Tusen%20Coffee%20%26%20Bar%20Jl.%20Sunaryo%20No.%2012%2C%20Kotabaru%2C%20Yogyakarta',null,null),
('71000000-0000-4000-8000-000000000028','Chéri Patisserie & Brasserie','cheri-patisserie-brasserie','Jetis','Jl. Kranggan No. 28, Jetis, Yogyakarta','Chéri Patisserie & Brasserie berada di kawasan Jetis, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/cheri-patisserie-brasserie','https://www.google.com/maps/search/?api=1&query=Ch%C3%A9ri%20Patisserie%20%26%20Brasserie%20Jl.%20Kranggan%20No.%2028%2C%20Jetis%2C%20Yogyakarta',null,null),
('71000000-0000-4000-8000-000000000029','Mosu Coffee — Pogung','mosu-coffee-pogung','Mlati','Jl. Pogung Baru, Sinduadi, Mlati, Sleman','Mosu Coffee — Pogung berada di kawasan Mlati, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/mosu-coffee-pogung','https://www.google.com/maps/search/?api=1&query=Mosu%20Coffee%20%E2%80%94%20Pogung%20Jl.%20Pogung%20Baru%2C%20Sinduadi%2C%20Mlati%2C%20Sleman',null,null),
('71000000-0000-4000-8000-000000000030','Copenhagen','copenhagen','Ngaglik','Jl. Kaliurang KM 9, Sinduharjo, Ngaglik, Sleman','Copenhagen berada di kawasan Ngaglik, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/copenhagen','https://www.google.com/maps/search/?api=1&query=Copenhagen%20Jl.%20Kaliurang%20KM%209%2C%20Sinduharjo%2C%20Ngaglik%2C%20Sleman',null,null),
('71000000-0000-4000-8000-000000000031','Nabe Coffee — Demangan','nabe-coffee-demangan','Depok','Ruko Sorento Demangan No. 1, Jl. Demangan Baru, Mrican, Caturtunggal, Depok, Sleman','Nabe Coffee — Demangan berada di kawasan Depok, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/nabe-coffee-demangan','https://www.google.com/maps/search/?api=1&query=Nabe%20Coffee%20%E2%80%94%20Demangan%20Ruko%20Sorento%20Demangan%20No.%201%2C%20Jl.%20Demangan%20Baru%2C%20Mrican%2C%20Caturtunggal%2C%20Depok%2C%20Sleman',null,null),
('71000000-0000-4000-8000-000000000032','COSAN Reserve — Harper Malioboro','cosan-reserve-harper-malioboro','Jetis','Jl. P. Mangkubumi No. 52, Gowongan, Jetis, Yogyakarta','COSAN Reserve — Harper Malioboro berada di kawasan Jetis, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/cosan-reserve-harper-malioboro','https://www.google.com/maps/search/?api=1&query=COSAN%20Reserve%20%E2%80%94%20Harper%20Malioboro%20Jl.%20P.%20Mangkubumi%20No.%2052%2C%20Gowongan%2C%20Jetis%2C%20Yogyakarta',null,null),
('71000000-0000-4000-8000-000000000033','UD. Djaya Coffee — Jakal','ud-djaya-coffee-jakal','Depok','Jl. Pandega Karya No. 2, Caturtunggal, Depok, Sleman','UD. Djaya Coffee — Jakal berada di kawasan Depok, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/ud-djaya-coffee-jakal','https://www.google.com/maps/search/?api=1&query=UD.%20Djaya%20Coffee%20%E2%80%94%20Jakal%20Jl.%20Pandega%20Karya%20No.%202%2C%20Caturtunggal%2C%20Depok%2C%20Sleman',null,null),
('71000000-0000-4000-8000-000000000034','Svarga Flora Coffee & Plants — Hutan Satu','svarga-flora-coffee-plants-hutan-satu','Depok','Jl. Affandi No. 26A, Soropadan, Caturtunggal, Depok, Sleman','Svarga Flora Coffee & Plants — Hutan Satu berada di kawasan Depok, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/svarga-flora-coffee-plants-hutan-satu','https://www.google.com/maps/search/?api=1&query=Svarga%20Flora%20Coffee%20%26%20Plants%20%E2%80%94%20Hutan%20Satu%20Jl.%20Affandi%20No.%2026A%2C%20Soropadan%2C%20Caturtunggal%2C%20Depok%2C%20Sleman',null,null),
('71000000-0000-4000-8000-000000000035','Svarga Flora Coffee & Plants — Hutan Dua','svarga-flora-coffee-plants-hutan-dua','Depok','Jl. Sidomukti, Tiyosan, Condongcatur, Depok, Sleman','Svarga Flora Coffee & Plants — Hutan Dua berada di kawasan Depok, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/svarga-flora-coffee-plants-hutan-dua','https://www.google.com/maps/search/?api=1&query=Svarga%20Flora%20Coffee%20%26%20Plants%20%E2%80%94%20Hutan%20Dua%20Jl.%20Sidomukti%2C%20Tiyosan%2C%20Condongcatur%2C%20Depok%2C%20Sleman',null,null),
('71000000-0000-4000-8000-000000000036','Dasawarsa Coffee Roasters','dasawarsa-coffee-roasters','Jetis','Jl. Poncowinatan No. 79, Yogyakarta','Dasawarsa Coffee Roasters berada di kawasan Jetis, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/dasawarsa-coffee-roasters','https://www.google.com/maps/search/?api=1&query=Dasawarsa%20Coffee%20Roasters%20Jl.%20Poncowinatan%20No.%2079%2C%20Yogyakarta',null,null),
('71000000-0000-4000-8000-000000000037','Khwa Coffee — Yogyakarta','khwa-coffee-yogyakarta','Gondokusuman','Jl. Sagan Utara No. 12, Terban, Gondokusuman, Yogyakarta','Khwa Coffee — Yogyakarta berada di kawasan Gondokusuman, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/khwa-coffee-yogyakarta','https://www.google.com/maps/search/?api=1&query=Khwa%20Coffee%20%E2%80%94%20Yogyakarta%20Jl.%20Sagan%20Utara%20No.%2012%2C%20Terban%2C%20Gondokusuman%2C%20Yogyakarta',null,null),
('71000000-0000-4000-8000-000000000038','Maige Coffee Roastery','maige-coffee-roastery','Mantrijeron','Jl. Tirtodipuran No. 10A, Yogyakarta','Maige Coffee Roastery berada di kawasan Mantrijeron, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/maige-coffee-roastery','https://www.google.com/maps/search/?api=1&query=Maige%20Coffee%20Roastery%20Jl.%20Tirtodipuran%20No.%2010A%2C%20Yogyakarta',null,null),
('71000000-0000-4000-8000-000000000039','Noren Coffee & Roastery','noren-coffee-roastery','Danurejan','Jl. Sosrokusuman, Suryatmajan, Danurejan, Yogyakarta','Noren Coffee & Roastery berada di kawasan Danurejan, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/noren-coffee-roastery','https://www.google.com/maps/search/?api=1&query=Noren%20Coffee%20%26%20Roastery%20Jl.%20Sosrokusuman%2C%20Suryatmajan%2C%20Danurejan%2C%20Yogyakarta',null,null),
('71000000-0000-4000-8000-000000000040','Pier Coffee','pier-coffee','Jetis','Jl. Bumijo Tengah No. 11, Yogyakarta','Pier Coffee berada di kawasan Jetis, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/pier-coffee','https://www.google.com/maps/search/?api=1&query=Pier%20Coffee%20Jl.%20Bumijo%20Tengah%20No.%2011%2C%20Yogyakarta',null,null),
('71000000-0000-4000-8000-000000000041','Saka Coffee','saka-coffee','Tegalrejo','Jl. Bener No. 4, Yogyakarta','Saka Coffee berada di kawasan Tegalrejo, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/saka-coffee','https://www.google.com/maps/search/?api=1&query=Saka%20Coffee%20Jl.%20Bener%20No.%204%2C%20Yogyakarta',null,null),
('71000000-0000-4000-8000-000000000042','Bura Bura Coffee — Kotabaru','bura-bura-coffee-kotabaru','Gondokusuman','Jl. Lawu No. 2, Kotabaru, Gondokusuman, Yogyakarta','Bura Bura Coffee — Kotabaru berada di kawasan Gondokusuman, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/bura-bura-coffee-kotabaru','https://www.google.com/maps/search/?api=1&query=Bura%20Bura%20Coffee%20%E2%80%94%20Kotabaru%20Jl.%20Lawu%20No.%202%2C%20Kotabaru%2C%20Gondokusuman%2C%20Yogyakarta',null,null),
('71000000-0000-4000-8000-000000000043','Dopio Donuts & Coffee — Taman Siswa','dopio-donuts-coffee-taman-siswa','Mergangsan','Jl. Taman Siswa No. 152, Wirogunan, Mergangsan, Yogyakarta','Dopio Donuts & Coffee — Taman Siswa berada di kawasan Mergangsan, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/dopio-donuts-coffee-taman-siswa','https://www.google.com/maps/search/?api=1&query=Dopio%20Donuts%20%26%20Coffee%20%E2%80%94%20Taman%20Siswa%20Jl.%20Taman%20Siswa%20No.%20152%2C%20Wirogunan%2C%20Mergangsan%2C%20Yogyakarta',null,null),
('71000000-0000-4000-8000-000000000044','Omah Kalang Coffee & Space','omah-kalang-coffee-space','Kotagede','Jl. Tegal Gendu No. 28, Prenggan, Kotagede, Yogyakarta','Omah Kalang Coffee & Space berada di kawasan Kotagede, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/omah-kalang-coffee-space','https://www.google.com/maps/search/?api=1&query=Omah%20Kalang%20Coffee%20%26%20Space%20Jl.%20Tegal%20Gendu%20No.%2028%2C%20Prenggan%2C%20Kotagede%2C%20Yogyakarta',null,null),
('71000000-0000-4000-8000-000000000045','Cafe Brick','cafe-brick','Ngaglik','Jl. Damai No. 8, Tambakan, Sinduharjo, Ngaglik, Sleman','Cafe Brick berada di kawasan Ngaglik, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/cafe-brick','https://www.google.com/maps/search/?api=1&query=Cafe%20Brick%20Jl.%20Damai%20No.%208%2C%20Tambakan%2C%20Sinduharjo%2C%20Ngaglik%2C%20Sleman',null,null),
('71000000-0000-4000-8000-000000000046','Kafe 80’s Bocor Alus','kafe-80s-bocor-alus','Sewon','Jl. Parangtritis KM 5,5, Tarudan, Bangunharjo, Sewon, Bantul','Kafe 80’s Bocor Alus berada di kawasan Sewon, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/kafe-80s-bocor-alus','https://www.google.com/maps/search/?api=1&query=Kafe%2080%E2%80%99s%20Bocor%20Alus%20Jl.%20Parangtritis%20KM%205%2C5%2C%20Tarudan%2C%20Bangunharjo%2C%20Sewon%2C%20Bantul',null,null),
('71000000-0000-4000-8000-000000000047','Filosofi Kopi — Jogja','filosofi-kopi-jogja','Ngaglik','Jl. Pandhawa No. 001/17, Tegal Rejo, Sariharjo, Ngaglik, Sleman','Filosofi Kopi — Jogja berada di kawasan Ngaglik, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/filosofi-kopi-jogja','https://www.google.com/maps/search/?api=1&query=Filosofi%20Kopi%20%E2%80%94%20Jogja%20Jl.%20Pandhawa%20No.%20001/17%2C%20Tegal%20Rejo%2C%20Sariharjo%2C%20Ngaglik%2C%20Sleman',null,null),
('71000000-0000-4000-8000-000000000048','Filosofi Kopi — Jogja National Museum','filosofi-kopi-jogja-national-museum','Wirobrajan','Kompleks Jogja National Museum, Jl. Prof. Dr. Ki Amri Yahya No. 1, Pakuncen, Wirobrajan, Yogyakarta','Filosofi Kopi — Jogja National Museum berada di kawasan Wirobrajan, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/filosofi-kopi-jogja-national-museum','https://www.google.com/maps/search/?api=1&query=Filosofi%20Kopi%20%E2%80%94%20Jogja%20National%20Museum%20Kompleks%20Jogja%20National%20Museum%2C%20Jl.%20Prof.%20Dr.%20Ki%20Amri%20Yahya%20No.%201%2C%20Pakuncen%2C%20Wirobrajan%2C%20Yogyakarta',null,null),
('71000000-0000-4000-8000-000000000049','NOX Coffee Boutique','nox-coffee-boutique','Depok','Lantai 2 Natasha Skin Clinic, Jl. Kaliurang KM 5 No. 53, Manggung, Caturtunggal, Depok, Sleman','NOX Coffee Boutique berada di kawasan Depok, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/nox-coffee-boutique','https://www.google.com/maps/search/?api=1&query=NOX%20Coffee%20Boutique%20Lantai%202%20Natasha%20Skin%20Clinic%2C%20Jl.%20Kaliurang%20KM%205%20No.%2053%2C%20Manggung%2C%20Caturtunggal%2C%20Depok%2C%20Sleman',null,null),
('71000000-0000-4000-8000-000000000050','Dongeng Kopi','dongeng-kopi','Kalasan','Jl. Dalangan, Kalimati, Tirtomartani, Kalasan, Sleman','Dongeng Kopi berada di kawasan Kalasan, DI Yogyakarta. Lihat sumber lokasi dan tautan peta sebelum berkunjung.','external/dongeng-kopi','https://www.google.com/maps/search/?api=1&query=Dongeng%20Kopi%20Jl.%20Dalangan%2C%20Kalimati%2C%20Tirtomartani%2C%20Kalasan%2C%20Sleman',null,null)
on conflict(slug) do nothing;
-- Existing records and ratings are deliberately not overwritten.

commit;
