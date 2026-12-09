-- Run once in Supabase SQL Editor after the website update.
drop trigger if exists products_price_history_trigger on public.products;
delete from public.price_history;
alter table public.products add column if not exists image_url text;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('product-images','product-images',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=true,file_size_limit=5242880,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
drop policy if exists "Product photos are public" on storage.objects;
create policy "Product photos are public" on storage.objects for select using(bucket_id='product-images');
drop policy if exists "Admins upload product photos" on storage.objects;
create policy "Admins upload product photos" on storage.objects for insert to authenticated with check(bucket_id='product-images' and public.is_admin());
drop policy if exists "Admins update product photos" on storage.objects;
create policy "Admins update product photos" on storage.objects for update to authenticated using(bucket_id='product-images' and public.is_admin()) with check(bucket_id='product-images' and public.is_admin());
drop policy if exists "Admins delete product photos" on storage.objects;
create policy "Admins delete product photos" on storage.objects for delete to authenticated using(bucket_id='product-images' and public.is_admin());
