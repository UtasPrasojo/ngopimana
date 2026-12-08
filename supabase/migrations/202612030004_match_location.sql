-- Public venue locations, never identities or pre-vote Elo, in matchmaking responses.
create or replace function public.match_payload(m public.matches) returns jsonb
language sql stable set search_path='' as $$
 select jsonb_build_object('match_id',m.id,'expires_at',m.expires_at,
 'coffee_shop_a',(select jsonb_build_object('id',id,'name',name,'slug',slug,'district',district,'address',address,'google_maps_url',google_maps_url,'image_path',image_path,'description',description) from public.coffee_shops where id=m.cafe_a_id),
 'coffee_shop_b',(select jsonb_build_object('id',id,'name',name,'slug',slug,'district',district,'address',address,'google_maps_url',google_maps_url,'image_path',image_path,'description',description) from public.coffee_shops where id=m.cafe_b_id));
$$;
revoke all on function public.match_payload(public.matches) from public,anon,authenticated;
