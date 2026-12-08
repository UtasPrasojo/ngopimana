insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('cafe-images','cafe-images',true,2097152,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=true,file_size_limit=2097152,allowed_mime_types=excluded.allowed_mime_types;
create policy cafe_images_read on storage.objects for select to anon,authenticated using(bucket_id='cafe-images');
create policy cafe_images_insert on storage.objects for insert to authenticated with check(bucket_id='cafe-images' and public.is_admin());
create policy cafe_images_update on storage.objects for update to authenticated using(bucket_id='cafe-images' and public.is_admin()) with check(bucket_id='cafe-images' and public.is_admin());
create policy cafe_images_delete on storage.objects for delete to authenticated using(bucket_id='cafe-images' and public.is_admin());
