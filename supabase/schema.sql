-- LabDental — esquema Supabase (PostgreSQL)
-- Ejecutar en el SQL Editor de Supabase o como migración.

-- Extensiones
create extension if not exists "pgcrypto";

-- Perfiles (extiende auth.users) — email/password + Google/Microsoft/GitHub/Apple
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null,
  avatar_url text,
  role text not null default 'recepcion'
    check (role in ('admin', 'recepcion', 'tecnico', 'facturacion')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Si la tabla ya existía sin avatar:
alter table public.profiles add column if not exists avatar_url text;

-- Clientes (dentistas / clínicas)
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  clinic_name text,
  email text,
  phone text,
  address text,
  city text,
  tax_id text,
  notes text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Órdenes de trabajo
create table if not exists public.work_orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  client_id uuid not null references public.clients(id),
  patient_name text not null,
  work_type text not null
    check (work_type in ('corona','puente','protesis','carilla','implante','ortodoncia','ferula','otro')),
  description text,
  tooth_numbers text,
  material text,
  color_shade text,
  status text not null default 'recibida'
    check (status in ('recibida','en_diseno','en_proceso','control_calidad','lista','entregada','cancelada')),
  priority text not null default 'normal'
    check (priority in ('normal','urgente')),
  received_at timestamptz not null default now(),
  due_date date,
  delivered_at timestamptz,
  price numeric(12,2) not null default 0,
  assigned_to uuid references public.profiles(id),
  notes text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Historial de estados
create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  work_order_id uuid not null references public.work_orders(id) on delete cascade,
  from_status text,
  to_status text not null,
  changed_by uuid references public.profiles(id),
  notes text,
  created_at timestamptz not null default now()
);

-- Inventario
create table if not exists public.materials (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sku text,
  category text not null default 'otro'
    check (category in ('zirconio','metal','ceramica','resina','impresion_3d','consumible','otro')),
  unit text not null default 'ud',
  stock_qty numeric(12,2) not null default 0,
  min_stock numeric(12,2) not null default 0,
  unit_cost numeric(12,2) not null default 0,
  supplier text,
  notes text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Facturas
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique,
  client_id uuid not null references public.clients(id),
  status text not null default 'borrador'
    check (status in ('borrador','emitida','pagada','vencida','anulada')),
  issue_date date not null default current_date,
  due_date date,
  subtotal numeric(12,2) not null default 0,
  tax_rate numeric(5,2) not null default 21,
  tax_amount numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  notes text,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  work_order_id uuid references public.work_orders(id),
  description text not null,
  quantity numeric(12,2) not null default 1,
  unit_price numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0
);

-- Índices
create index if not exists idx_work_orders_status on public.work_orders(status);
create index if not exists idx_work_orders_client on public.work_orders(client_id);
create index if not exists idx_work_orders_due on public.work_orders(due_date);
create index if not exists idx_invoices_client on public.invoices(client_id);
create index if not exists idx_invoices_status on public.invoices(status);
create index if not exists idx_materials_stock on public.materials(stock_qty);

-- Trigger updated_at
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists work_orders_updated_at on public.work_orders;
create trigger work_orders_updated_at
  before update on public.work_orders
  for each row execute function public.set_updated_at();

-- Crear perfil al registrarse (email o OAuth: Google, Microsoft, etc.)
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(
      new.raw_user_meta_data->>'full_name',
      new.raw_user_meta_data->>'name',
      new.raw_user_meta_data->>'preferred_username',
      split_part(coalesce(new.email, 'usuario'), '@', 1)
    ),
    coalesce(
      new.raw_user_meta_data->>'avatar_url',
      new.raw_user_meta_data->>'picture'
    ),
    coalesce(new.raw_user_meta_data->>'role', 'recepcion')
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = coalesce(nullif(public.profiles.full_name, ''), excluded.full_name),
    avatar_url = coalesce(public.profiles.avatar_url, excluded.avatar_url);
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- RLS
alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.work_orders enable row level security;
alter table public.order_status_history enable row level security;
alter table public.materials enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;

-- Helper: usuario autenticado activo
create or replace function public.is_staff()
returns boolean as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.active = true
  );
$$ language sql security definer stable;

create or replace function public.current_role()
returns text as $$
  select role from public.profiles where id = auth.uid();
$$ language sql security definer stable;

-- Políticas: personal del lab puede leer/escribir (simplificado para MVP)
-- Ajusta por rol en producción si lo necesitas.

create policy "staff_select_profiles" on public.profiles
  for select to authenticated using (
    id = auth.uid() or public.is_staff()
  );

create policy "staff_update_own_profile" on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.current_role() = 'admin');

-- Cada usuario puede crear su propio perfil (OAuth / primer login)
create policy "users_insert_own_profile" on public.profiles
  for insert to authenticated
  with check (id = auth.uid());

create policy "admin_insert_profiles" on public.profiles
  for insert to authenticated
  with check (public.current_role() = 'admin');

create policy "staff_all_clients" on public.clients
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy "staff_all_orders" on public.work_orders
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy "staff_all_history" on public.order_status_history
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy "staff_all_materials" on public.materials
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy "staff_all_invoices" on public.invoices
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy "staff_all_invoice_items" on public.invoice_items
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());
