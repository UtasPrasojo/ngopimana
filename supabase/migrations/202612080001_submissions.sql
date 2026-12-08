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
