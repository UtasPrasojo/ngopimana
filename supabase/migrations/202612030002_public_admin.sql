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
