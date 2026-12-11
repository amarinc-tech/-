-- Add payment selection and a trusted order-placement RPC.
alter table public.orders
  add column if not exists payment_method text not null default 'cod',
  add column if not exists payment_status text not null default 'pending';

do $$ begin
  alter table public.orders add constraint orders_payment_method_check
    check (payment_method in ('promptpay','cod'));
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.orders add constraint orders_payment_status_check
    check (payment_status in ('pending','paid','failed','refunded'));
exception when duplicate_object then null; end $$;

create or replace function public.place_order(
  p_items jsonb,
  p_delivery_address text,
  p_delivery_lat double precision,
  p_delivery_lng double precision,
  p_note text default null,
  p_payment_method text default 'cod'
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_order uuid;
  v_item jsonb;
  v_product public.products%rowtype;
  v_pack text;
  v_qty integer;
  v_price numeric(10,2);
  v_total numeric(10,2) := 0;
begin
  if v_user is null then raise exception 'กรุณาเข้าสู่ระบบก่อนสั่งซื้อ'; end if;
  if p_payment_method not in ('promptpay','cod') then raise exception 'วิธีชำระเงินไม่ถูกต้อง'; end if;
  if p_delivery_lat is null or p_delivery_lng is null then raise exception 'กรุณาระบุตำแหน่งจัดส่ง'; end if;
  if (now() at time zone 'Asia/Bangkok')::time >= time '15:00' then raise exception 'ร้านปิดรับออเดอร์เวลา 15:00 น.'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items)=0 then raise exception 'กรุณาเลือกสินค้า'; end if;

  insert into public.orders(customer_id,delivery_address,delivery_lat,delivery_lng,note,total,payment_method,payment_status)
  values(v_user,p_delivery_address,p_delivery_lat,p_delivery_lng,p_note,0,p_payment_method,'pending')
  returning id into v_order;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_pack := v_item->>'pack_type';
    v_qty := (v_item->>'quantity')::integer;
    if v_qty <= 0 or v_qty > 100 then raise exception 'จำนวนสินค้าไม่ถูกต้อง'; end if;
    if v_pack not in ('tray','half') then raise exception 'ชนิดแผงไม่ถูกต้อง'; end if;
    select * into v_product from public.products where id=(v_item->>'product_id')::uuid and available=true;
    if not found then raise exception 'ไม่พบสินค้าหรือสินค้าหมด'; end if;
    v_price := case when v_pack='tray' then v_product.price_tray else v_product.price_half end;
    if v_price is null then raise exception 'สินค้านี้ยังไม่ได้กำหนดราคา'; end if;
    v_total := v_total + (v_price * v_qty);
    insert into public.order_items(order_id,product_id,product_name,pack_type,quantity,unit_price,line_total)
    values(v_order,v_product.id,v_product.name,v_pack,v_qty,v_price,v_price*v_qty);
  end loop;
  update public.orders set total=v_total where id=v_order;
  return v_order;
end;
$$;

revoke all on function public.place_order(jsonb,text,double precision,double precision,text,text) from public;
grant execute on function public.place_order(jsonb,text,double precision,double precision,text,text) to authenticated;
