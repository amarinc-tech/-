-- ร้านไข่ไก่อิรชาด: schema เริ่มต้นสำหรับ Supabase
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text, nickname text, gender text, phone text, facebook_id text, line_id text,
 address text, map_lat double precision, map_lng double precision, note text,
 role text not null default 'customer' check (role in ('customer','admin')),
 created_at timestamptz not null default now()
);
create table if not exists public.products (
 id uuid primary key default gen_random_uuid(),
 name text not null unique,
 sort_order int not null default 0,
 price_tray numeric(10,2), price_half numeric(10,2),
 available boolean not null default true,
 updated_at timestamptz not null default now()
);
create table if not exists public.price_history (
 id uuid primary key default gen_random_uuid(), product_id uuid references public.products(id),
 price_tray numeric(10,2), price_half numeric(10,2),
 available boolean not null, recorded_at timestamptz not null default now(),
 recorded_by uuid references auth.users(id)
);
create table if not exists public.orders (
 id uuid primary key default gen_random_uuid(), customer_id uuid references auth.users(id),
 status text not null default 'pending' check(status in ('pending','confirmed','preparing','delivering','completed','cancelled')),
 delivery_address text, delivery_lat double precision, delivery_lng double precision,
 note text, total numeric(10,2) not null default 0, order_date date not null default (now() at time zone 'Asia/Bangkok')::date,
 created_at timestamptz not null default now()
);
create table if not exists public.order_items (
 id uuid primary key default gen_random_uuid(), order_id uuid references public.orders(id) on delete cascade,
 product_id uuid references public.products(id), product_name text not null,
 pack_type text not null check(pack_type in ('tray','half')), quantity int not null check(quantity>0),
 unit_price numeric(10,2) not null, line_total numeric(10,2) not null
);
create table if not exists public.messages (
 id uuid primary key default gen_random_uuid(), order_id uuid references public.orders(id) on delete cascade,
 sender_id uuid references auth.users(id), body text not null, created_at timestamptz not null default now()
);
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.profiles where id=auth.uid() and role='admin');
$$;
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.price_history enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.messages enable row level security;
create policy "profiles self or admin read" on public.profiles for select using (id=auth.uid() or public.is_admin());
create policy "profiles self update" on public.profiles for update using (id=auth.uid()) with check (id=auth.uid() and role='customer');
create policy "profile insert self" on public.profiles for insert with check (id=auth.uid());
create policy "products public read" on public.products for select using (true);
create policy "products admin manage" on public.products for all using (public.is_admin()) with check (public.is_admin());
create policy "history public read" on public.price_history for select using (true);
create policy "history admin manage" on public.price_history for all using (public.is_admin()) with check (public.is_admin());
create policy "orders customer/admin read" on public.orders for select using (customer_id=auth.uid() or public.is_admin());
create policy "orders customer create" on public.orders for insert with check (customer_id=auth.uid());
create policy "orders admin update" on public.orders for update using (public.is_admin()) with check (public.is_admin());
create policy "items customer/admin read" on public.order_items for select using (exists(select 1 from public.orders o where o.id=order_id and (o.customer_id=auth.uid() or public.is_admin())));
create policy "items customer create" on public.order_items for insert with check (exists(select 1 from public.orders o where o.id=order_id and o.customer_id=auth.uid()));
create policy "messages participant read" on public.messages for select using (sender_id=auth.uid() or public.is_admin());
create policy "messages signed in create" on public.messages for insert with check (sender_id=auth.uid());
insert into public.products(name,sort_order) values
 ('ไข่ไก่เบอร์ 0',0),('ไข่ไก่เบอร์ 1',1),('ไข่ไก่เบอร์ 2',2),('ไข่ไก่เบอร์ 3',3),
 ('ไข่ไก่เบอร์ 4',4),('ไข่ไก่เบอร์ 5',5),('ไข่ไก่เปลือกบาง',6)
on conflict(name) do nothing;

-- Initial prices supplied by the shop owner (Thai baht).
update public.products set price_tray=152, price_half=78 where name='ไข่ไก่เบอร์ 1';
update public.products set price_tray=133, price_half=69 where name='ไข่ไก่เบอร์ 2';
update public.products set price_tray=126, price_half=65 where name='ไข่ไก่เบอร์ 3';
update public.products set price_tray=119, price_half=62 where name='ไข่ไก่เบอร์ 4';
-- Leave sizes 0, 5 and thin-shell egg unpriced until the shop owner sets them.
-- หลังสมัครบัญชีเจ้าของร้านแล้ว ให้รันคำสั่งนี้ใน SQL Editor โดยแทนที่ UUID ด้วย user id ของเจ้าของร้าน
-- update public.profiles set role='admin' where id='YOUR_AUTH_USER_UUID';
-- ต้องสร้าง trigger สำหรับเพิ่ม profiles เมื่อสมัครสมาชิก หรือเพิ่ม profile ผ่าน server-side function ที่เชื่อถือได้
