-- Run this SQL once in Supabase SQL Editor.
-- Auto-create customer profiles; never accept an admin role from signup metadata.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into public.profiles(id,full_name,nickname,gender,phone,facebook_id,line_id,address,map_lat,map_lng,note,role)
 values(new.id,coalesce(new.raw_user_meta_data->>'full_name',''),new.raw_user_meta_data->>'nickname',
 new.raw_user_meta_data->>'gender',new.raw_user_meta_data->>'phone',new.raw_user_meta_data->>'facebook_id',
 new.raw_user_meta_data->>'line_id',new.raw_user_meta_data->>'address',nullif(new.raw_user_meta_data->>'map_lat','')::double precision,nullif(new.raw_user_meta_data->>'map_lng','')::double precision,new.raw_user_meta_data->>'note','customer')
 on conflict(id) do nothing;
 return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

-- Automatically record price changes.
create or replace function public.record_product_price_change()
returns trigger language plpgsql security definer set search_path=public as $$
begin
 if old.price_tray is distinct from new.price_tray or old.price_half is distinct from new.price_half
    or old.available is distinct from new.available then
  insert into public.price_history(product_id,price_tray,price_half,available,recorded_by)
  values(new.id,new.price_tray,new.price_half,new.available,auth.uid());
 end if;
 return new;
end; $$;
drop trigger if exists products_price_history_trigger on public.products;
create trigger products_price_history_trigger after update on public.products
for each row execute procedure public.record_product_price_change();

-- Customer order creation: server-side prices and 15:00 Asia/Bangkok cutoff.
create or replace function public.place_order(p_items jsonb,p_delivery_address text default null,
 p_delivery_lat double precision default null,p_delivery_lng double precision default null,p_note text default null)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_user uuid:=auth.uid(); v_order uuid; v_total numeric(10,2):=0;
 v_item jsonb; v_product public.products%rowtype; v_pack text; v_qty integer; v_price numeric(10,2);
begin
 if v_user is null then raise exception 'กรุณาเข้าสู่ระบบก่อนสั่งซื้อ'; end if;
 if (now() at time zone 'Asia/Bangkok')::time >= time '15:00' then
  raise exception 'ร้านปิดรับออเดอร์ประจำวันแล้ว กรุณาสั่งใหม่วันถัดไป';
 end if;
 if jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)=0 then raise exception 'กรุณาเลือกสินค้า'; end if;
 insert into public.orders(customer_id,delivery_address,delivery_lat,delivery_lng,note,status,total)
 values(v_user,p_delivery_address,p_delivery_lat,p_delivery_lng,p_note,'pending',0) returning id into v_order;
 for v_item in select * from jsonb_array_elements(p_items) loop
  select * into v_product from public.products where id=(v_item->>'product_id')::uuid and available=true;
  if not found then raise exception 'สินค้าไม่พร้อมขาย'; end if;
  v_pack:=v_item->>'pack_type'; v_qty:=(v_item->>'quantity')::integer;
  if v_pack not in ('tray','half') or v_qty<1 or v_qty>100 then raise exception 'จำนวนสินค้าไม่ถูกต้อง'; end if;
  v_price:=case when v_pack='tray' then v_product.price_tray else v_product.price_half end;
  if v_price is null then raise exception 'ยังไม่ได้กำหนดราคา'; end if;
  v_total:=v_total+v_price*v_qty;
  insert into public.order_items(order_id,product_id,product_name,pack_type,quantity,unit_price,line_total)
  values(v_order,v_product.id,v_product.name,v_pack,v_qty,v_price,v_price*v_qty);
 end loop;
 update public.orders set total=v_total where id=v_order;
 return v_order;
end; $$;
revoke all on function public.place_order(jsonb,text,double precision,double precision,text) from public;
grant execute on function public.place_order(jsonb,text,double precision,double precision,text) to authenticated;

-- Set initial shop prices supplied by the owner (Thai baht).
update public.products set price_tray=152, price_half=78 where name='ไข่ไก่เบอร์ 1';
update public.products set price_tray=133, price_half=69 where name='ไข่ไก่เบอร์ 2';
update public.products set price_tray=126, price_half=65 where name='ไข่ไก่เบอร์ 3';
update public.products set price_tray=119, price_half=62 where name='ไข่ไก่เบอร์ 4';
-- Sizes 0, 5 and thin-shell egg remain NULL (not priced).

-- Backfill profiles for accounts that existed before the signup trigger.
insert into public.profiles(id,full_name,role)
select id,coalesce(raw_user_meta_data->>'full_name',''),'customer' from auth.users
on conflict(id) do nothing;

-- Tighten profile inserts and prevent customers from changing their own role.
drop policy if exists "profile insert self" on public.profiles;
create policy "profile insert customer self" on public.profiles for insert
 with check(id=auth.uid() and role='customer');
create or replace function public.guard_profile_role()
returns trigger language plpgsql security definer set search_path=public as $$
begin
 if auth.uid()=old.id and not public.is_admin() and new.role is distinct from old.role then
  raise exception 'ไม่อนุญาตให้เปลี่ยนสิทธิ์บัญชี';
 end if;
 return new;
end; $$;
drop trigger if exists guard_profile_role_trigger on public.profiles;
create trigger guard_profile_role_trigger before update on public.profiles
for each row execute procedure public.guard_profile_role();

-- Let each customer read every message in their own order, including shop replies.
-- Admins can read messages for all orders.
drop policy if exists "messages participant read" on public.messages;
create policy "messages participant read" on public.messages for select
using (exists (
 select 1 from public.orders o
 where o.id=order_id and (o.customer_id=auth.uid() or public.is_admin())
));

-- Remove the legacy message insert policy; it allowed messaging unrelated orders.
drop policy if exists "messages signed in create" on public.messages;
drop policy if exists "messages participant create" on public.messages;
create policy "messages participant create" on public.messages for insert
with check (sender_id=auth.uid() and exists(
 select 1 from public.orders o where o.id=order_id and (o.customer_id=auth.uid() or public.is_admin())
));

-- Direct order/item inserts are disabled; use place_order() to prevent forged prices.
drop policy if exists "orders customer create" on public.orders;
drop policy if exists "items customer create" on public.order_items;

-- Explicit table privileges used together with RLS policies.
grant select on public.products, public.price_history to anon, authenticated;
grant select,insert,update on public.profiles to authenticated;
grant select,update on public.orders to authenticated;
grant select on public.order_items to authenticated;
grant select,insert on public.messages to authenticated;
grant update on public.products to authenticated;
grant select,insert on public.price_history to authenticated;
