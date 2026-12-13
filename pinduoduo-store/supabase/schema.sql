-- Qadam Market / Supabase database schema
-- Run this file once in Supabase SQL Editor.

create extension if not exists pgcrypto;

do $$
begin
  if not exists (
    select 1 from pg_type
    where typname = 'order_status'
      and typnamespace = 'public'::regnamespace
  ) then
    create type public.order_status as enum ('Новый', 'Подтверждён', 'Собран', 'Выдан', 'Отменён');
  end if;
end
$$;

create sequence if not exists public.order_number_seq start 1;

create table if not exists public.products (
  id text primary key,
  name text not null,
  category text not null,
  price numeric(12, 2) not null check (price >= 0),
  cost numeric(12, 2) not null default 0 check (cost >= 0),
  stock integer not null default 0 check (stock >= 0),
  emoji text not null default '📦',
  badge text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default ('QM-' || to_char(now(), 'YYMMDD') || '-' || lpad(nextval('public.order_number_seq')::text, 4, '0')),
  customer_name text not null,
  phone text not null,
  address text not null,
  status public.order_status not null default 'Новый',
  total numeric(12, 2) not null default 0 check (total >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id text not null references public.products(id),
  product_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  unit_cost numeric(12, 2) not null default 0 check (unit_cost >= 0),
  line_total numeric(12, 2) not null check (line_total >= 0)
);

create index if not exists orders_status_idx on public.orders(status);
create index if not exists orders_created_at_idx on public.orders(created_at desc);
create index if not exists order_items_order_id_idx on public.order_items(order_id);

alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

drop policy if exists "Public can view active products" on public.products;
create policy "Public can view active products"
  on public.products for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists "Authenticated users can manage products" on public.products;
create policy "Authenticated users can manage products"
  on public.products for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Authenticated users can view orders" on public.orders;
create policy "Authenticated users can view orders"
  on public.orders for select
  to authenticated
  using (true);

drop policy if exists "Authenticated users can update orders" on public.orders;
create policy "Authenticated users can update orders"
  on public.orders for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Authenticated users can view order items" on public.order_items;
create policy "Authenticated users can view order items"
  on public.order_items for select
  to authenticated
  using (true);

create or replace function public.create_order(
  p_customer_name text,
  p_phone text,
  p_address text,
  p_items jsonb
)
returns table (order_id uuid, order_number text, total numeric)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_order_number text;
  v_total numeric(12, 2) := 0;
  v_item record;
  v_product record;
  v_line_total numeric(12, 2);
begin
  if nullif(trim(p_customer_name), '') is null
     or nullif(trim(p_phone), '') is null
     or nullif(trim(p_address), '') is null then
    raise exception 'Контактные данные обязательны';
  end if;

  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Заказ должен содержать хотя бы один товар';
  end if;

  insert into public.orders (customer_name, phone, address)
  values (trim(p_customer_name), trim(p_phone), trim(p_address))
  returning id, orders.order_number into v_order_id, v_order_number;

  for v_item in
    select * from jsonb_to_recordset(p_items) as x(product_id text, quantity integer)
  loop
    if v_item.quantity is null or v_item.quantity < 1 then
      raise exception 'Количество товара должно быть больше нуля';
    end if;

    select * into v_product
      from public.products
      where id = v_item.product_id and is_active = true
      for update;

    if not found then
      raise exception 'Товар не найден или снят с продажи: %', v_item.product_id;
    end if;

    if v_product.stock < v_item.quantity then
      raise exception 'Недостаточно товара на складе: %', v_product.name;
    end if;

    v_line_total := v_product.price * v_item.quantity;
    insert into public.order_items (order_id, product_id, product_name, quantity, unit_price, unit_cost, line_total)
    values (v_order_id, v_product.id, v_product.name, v_item.quantity, v_product.price, v_product.cost, v_line_total);

    update public.products
      set stock = stock - v_item.quantity, updated_at = now()
      where id = v_product.id;

    v_total := v_total + v_line_total;
  end loop;

  update public.orders set total = v_total, updated_at = now() where id = v_order_id;
  return query select v_order_id, v_order_number, v_total;
end;
$$;

grant execute on function public.create_order(text, text, text, jsonb) to anon, authenticated;
