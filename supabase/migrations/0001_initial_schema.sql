-- =============================================================================
-- MoneyMind — Initial PostgreSQL Schema, RLS Policies, Onboarding & Atomic RPCs
-- Jalankan script ini di Supabase Dashboard -> SQL Editor -> New Query
-- =============================================================================

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. UTILITY TRIGGER: updated_at
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. TABLES
-- -----------------------------------------------------------------------------

-- Profiles (1-to-1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  currency text not null default 'IDR',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Wallets (Cash, Bank, QRIS / E-Wallet, Other)
create table if not exists public.wallets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 60),
  type text not null check (type in ('cash', 'bank', 'qris', 'other')),
  balance bigint not null default 0,
  icon text not null default 'wallet',
  color text not null default '#2563EB',
  is_archived boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_wallets_user_id on public.wallets (user_id);

create trigger trg_wallets_updated_at
  before update on public.wallets
  for each row execute function public.set_updated_at();

-- Categories (Income & Expense)
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 50),
  type text not null check (type in ('income', 'expense')),
  icon text not null default 'tag',
  color text not null default '#52525B',
  is_default boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_categories_user_type on public.categories (user_id, type);

-- Transactions (Income, Expense, Transfer)
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('income', 'expense', 'transfer')),
  amount bigint not null check (amount > 0),
  wallet_id uuid not null references public.wallets (id) on delete restrict,
  to_wallet_id uuid references public.wallets (id) on delete restrict,
  category_id uuid references public.categories (id) on delete set null,
  note text,
  transaction_date date not null default current_date,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint chk_transfer_wallets check (
    (type = 'transfer' and to_wallet_id is not null and to_wallet_id <> wallet_id)
    or (type <> 'transfer' and to_wallet_id is null)
  )
);

create index if not exists idx_transactions_user_date on public.transactions (user_id, transaction_date desc, created_at desc);
create index if not exists idx_transactions_wallet on public.transactions (wallet_id);
create index if not exists idx_transactions_category on public.transactions (category_id);

create trigger trg_transactions_updated_at
  before update on public.transactions
  for each row execute function public.set_updated_at();

-- Budgets (Monthly Expense Limit per Category)
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  amount_limit bigint not null check (amount_limit > 0),
  month int not null check (month between 1 and 12),
  year int not null check (year between 2000 and 2100),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, category_id, month, year)
);

create index if not exists idx_budgets_user_period on public.budgets (user_id, year, month);

create trigger trg_budgets_updated_at
  before update on public.budgets
  for each row execute function public.set_updated_at();

-- Savings Goals
create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  target_amount bigint not null check (target_amount > 0),
  current_amount bigint not null default 0 check (current_amount >= 0),
  deadline date,
  icon text not null default 'piggy-bank',
  color text not null default '#2563EB',
  status text not null default 'active' check (status in ('active', 'completed')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_savings_goals_user on public.savings_goals (user_id, status);

create trigger trg_savings_goals_updated_at
  before update on public.savings_goals
  for each row execute function public.set_updated_at();

-- Savings Contributions
create table if not exists public.savings_contributions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  goal_id uuid not null references public.savings_goals (id) on delete cascade,
  wallet_id uuid references public.wallets (id) on delete set null,
  amount bigint not null check (amount > 0),
  note text,
  contributed_at date not null default current_date,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_savings_contrib_goal on public.savings_contributions (goal_id, contributed_at desc);

-- Debts & Receivables
create table if not exists public.debts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('debt', 'receivable')),
  person_name text not null check (char_length(trim(person_name)) between 1 and 80),
  total_amount bigint not null check (total_amount > 0),
  remaining_amount bigint not null check (remaining_amount >= 0),
  due_date date,
  status text not null default 'unpaid' check (status in ('unpaid', 'partial', 'paid')),
  note text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_debts_user_status on public.debts (user_id, type, status);

create trigger trg_debts_updated_at
  before update on public.debts
  for each row execute function public.set_updated_at();

-- Debt Payments
create table if not exists public.debt_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  debt_id uuid not null references public.debts (id) on delete cascade,
  wallet_id uuid references public.wallets (id) on delete set null,
  amount bigint not null check (amount > 0),
  paid_at date not null default current_date,
  note text,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_debt_payments_debt on public.debt_payments (debt_id, paid_at desc);

-- -----------------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY (RLS)
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.wallets enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;
alter table public.savings_goals enable row level security;
alter table public.savings_contributions enable row level security;
alter table public.debts enable row level security;
alter table public.debt_payments enable row level security;

-- Profiles policies
create policy "Users can view own profile" on public.profiles
  for select using (auth.uid() = id);
create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id);
create policy "Users can insert own profile" on public.profiles
  for insert with check (auth.uid() = id);

-- Wallets policies
create policy "Users manage own wallets" on public.wallets
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Categories policies
create policy "Users manage own categories" on public.categories
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Transactions policies
create policy "Users manage own transactions" on public.transactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Budgets policies
create policy "Users manage own budgets" on public.budgets
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Savings Goals policies
create policy "Users manage own savings goals" on public.savings_goals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Savings Contributions policies
create policy "Users manage own savings contributions" on public.savings_contributions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Debts policies
create policy "Users manage own debts" on public.debts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Debt Payments policies
create policy "Users manage own debt payments" on public.debt_payments
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 4. AUTO-ONBOARDING TRIGGER FOR NEW USERS
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Create profile
  insert into public.profiles (id, full_name, currency)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    'IDR'
  )
  on conflict (id) do nothing;

  -- Wallets start empty by default so users can divide money into custom wallets (Cash, QRIS, Bank, etc.)

  -- Seed default expense categories
  insert into public.categories (user_id, name, type, icon, color, is_default)
  values
    (new.id, 'Makan & Minum', 'expense', 'utensils', '#EA580C', true),
    (new.id, 'Transportasi', 'expense', 'car', '#0284C7', true),
    (new.id, 'Belanja', 'expense', 'shopping-bag', '#DB2777', true),
    (new.id, 'Tagihan & Utilitas', 'expense', 'receipt', '#CA8A04', true),
    (new.id, 'Hiburan', 'expense', 'film', '#7C3AED', true),
    (new.id, 'Kesehatan', 'expense', 'heart-pulse', '#DC2626', true),
    (new.id, 'Pendidikan', 'expense', 'graduation-cap', '#2563EB', true),
    (new.id, 'Lainnya', 'expense', 'ellipsis', '#52525B', true);

  -- Seed default income categories
  insert into public.categories (user_id, name, type, icon, color, is_default)
  values
    (new.id, 'Gaji', 'income', 'briefcase', '#15803D', true),
    (new.id, 'Freelance / Proyek', 'income', 'laptop', '#0D9488', true),
    (new.id, 'Bonus', 'income', 'gift', '#2563EB', true),
    (new.id, 'Investasi', 'income', 'trending-up', '#059669', true),
    (new.id, 'Lainnya', 'income', 'plus-circle', '#52525B', true);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 5. ATOMIC RPC FUNCTIONS (GUARANTEED BALANCE INTEGRITY)
-- -----------------------------------------------------------------------------

-- Create transaction + update wallet balance(s) atomically
create or replace function public.create_transaction(
  p_type text,
  p_amount bigint,
  p_wallet_id uuid,
  p_to_wallet_id uuid default null,
  p_category_id uuid default null,
  p_note text default null,
  p_transaction_date date default current_date
)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_tx_id uuid;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  if p_amount <= 0 then
    raise exception 'Nominal harus lebih dari 0';
  end if;

  if not exists (select 1 from public.wallets where id = p_wallet_id and user_id = v_uid) then
    raise exception 'Dompet asal tidak ditemukan';
  end if;

  if p_type = 'transfer' then
    if p_to_wallet_id is null or p_to_wallet_id = p_wallet_id then
      raise exception 'Dompet tujuan harus berbeda dari dompet asal';
    end if;
    if not exists (select 1 from public.wallets where id = p_to_wallet_id and user_id = v_uid) then
      raise exception 'Dompet tujuan tidak ditemukan';
    end if;
  end if;

  insert into public.transactions (
    user_id, type, amount, wallet_id, to_wallet_id, category_id, note, transaction_date
  ) values (
    v_uid,
    p_type,
    p_amount,
    p_wallet_id,
    case when p_type = 'transfer' then p_to_wallet_id else null end,
    case when p_type = 'transfer' then null else p_category_id end,
    nullif(trim(coalesce(p_note, '')), ''),
    coalesce(p_transaction_date, current_date)
  )
  returning id into v_tx_id;

  if p_type = 'income' then
    update public.wallets set balance = balance + p_amount where id = p_wallet_id and user_id = v_uid;
  elsif p_type = 'expense' then
    update public.wallets set balance = balance - p_amount where id = p_wallet_id and user_id = v_uid;
  elsif p_type = 'transfer' then
    update public.wallets set balance = balance - p_amount where id = p_wallet_id and user_id = v_uid;
    update public.wallets set balance = balance + p_amount where id = p_to_wallet_id and user_id = v_uid;
  end if;

  return v_tx_id;
end;
$$;

-- Update transaction + reconcile wallet balances atomically
create or replace function public.update_transaction(
  p_id uuid,
  p_type text,
  p_amount bigint,
  p_wallet_id uuid,
  p_to_wallet_id uuid default null,
  p_category_id uuid default null,
  p_note text default null,
  p_transaction_date date default current_date
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_old public.transactions%rowtype;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select * into v_old from public.transactions where id = p_id and user_id = v_uid for update;
  if not found then
    raise exception 'Transaksi tidak ditemukan';
  end if;

  -- Reverse previous balance impact
  if v_old.type = 'income' then
    update public.wallets set balance = balance - v_old.amount where id = v_old.wallet_id and user_id = v_uid;
  elsif v_old.type = 'expense' then
    update public.wallets set balance = balance + v_old.amount where id = v_old.wallet_id and user_id = v_uid;
  elsif v_old.type = 'transfer' then
    update public.wallets set balance = balance + v_old.amount where id = v_old.wallet_id and user_id = v_uid;
    update public.wallets set balance = balance - v_old.amount where id = v_old.to_wallet_id and user_id = v_uid;
  end if;

  -- Validate new wallets
  if not exists (select 1 from public.wallets where id = p_wallet_id and user_id = v_uid) then
    raise exception 'Dompet asal tidak ditemukan';
  end if;

  if p_type = 'transfer' then
    if p_to_wallet_id is null or p_to_wallet_id = p_wallet_id then
      raise exception 'Dompet tujuan harus berbeda dari dompet asal';
    end if;
    if not exists (select 1 from public.wallets where id = p_to_wallet_id and user_id = v_uid) then
      raise exception 'Dompet tujuan tidak ditemukan';
    end if;
  end if;

  -- Update record
  update public.transactions
  set
    type = p_type,
    amount = p_amount,
    wallet_id = p_wallet_id,
    to_wallet_id = case when p_type = 'transfer' then p_to_wallet_id else null end,
    category_id = case when p_type = 'transfer' then null else p_category_id end,
    note = nullif(trim(coalesce(p_note, '')), ''),
    transaction_date = coalesce(p_transaction_date, current_date)
  where id = p_id and user_id = v_uid;

  -- Apply new balance impact
  if p_type = 'income' then
    update public.wallets set balance = balance + p_amount where id = p_wallet_id and user_id = v_uid;
  elsif p_type = 'expense' then
    update public.wallets set balance = balance - p_amount where id = p_wallet_id and user_id = v_uid;
  elsif p_type = 'transfer' then
    update public.wallets set balance = balance - p_amount where id = p_wallet_id and user_id = v_uid;
    update public.wallets set balance = balance + p_amount where id = p_to_wallet_id and user_id = v_uid;
  end if;
end;
$$;

-- Delete transaction + reverse wallet balances atomically
create or replace function public.delete_transaction(p_id uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_old public.transactions%rowtype;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select * into v_old from public.transactions where id = p_id and user_id = v_uid for update;
  if not found then
    raise exception 'Transaksi tidak ditemukan';
  end if;

  if v_old.type = 'income' then
    update public.wallets set balance = balance - v_old.amount where id = v_old.wallet_id and user_id = v_uid;
  elsif v_old.type = 'expense' then
    update public.wallets set balance = balance + v_old.amount where id = v_old.wallet_id and user_id = v_uid;
  elsif v_old.type = 'transfer' then
    update public.wallets set balance = balance + v_old.amount where id = v_old.wallet_id and user_id = v_uid;
    update public.wallets set balance = balance - v_old.amount where id = v_old.to_wallet_id and user_id = v_uid;
  end if;

  delete from public.transactions where id = p_id and user_id = v_uid;
end;
$$;

-- Add savings contribution + optionally deduct wallet atomically
create or replace function public.add_savings_contribution(
  p_goal_id uuid,
  p_amount bigint,
  p_wallet_id uuid default null,
  p_note text default null,
  p_contributed_at date default current_date
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_goal public.savings_goals%rowtype;
  v_new_amount bigint;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  if p_amount <= 0 then
    raise exception 'Nominal setoran harus lebih dari 0';
  end if;

  select * into v_goal from public.savings_goals where id = p_goal_id and user_id = v_uid for update;
  if not found then
    raise exception 'Target tabungan tidak ditemukan';
  end if;

  if p_wallet_id is not null then
    if not exists (select 1 from public.wallets where id = p_wallet_id and user_id = v_uid) then
      raise exception 'Dompet sumber tidak ditemukan';
    end if;
    update public.wallets set balance = balance - p_amount where id = p_wallet_id and user_id = v_uid;
  end if;

  insert into public.savings_contributions (user_id, goal_id, wallet_id, amount, note, contributed_at)
  values (v_uid, p_goal_id, p_wallet_id, p_amount, nullif(trim(coalesce(p_note, '')), ''), coalesce(p_contributed_at, current_date));

  v_new_amount := v_goal.current_amount + p_amount;

  update public.savings_goals
  set
    current_amount = v_new_amount,
    status = case when v_new_amount >= target_amount then 'completed' else 'active' end
  where id = p_goal_id and user_id = v_uid;
end;
$$;

-- Record debt/receivable payment + optionally update wallet atomically
create or replace function public.record_debt_payment(
  p_debt_id uuid,
  p_amount bigint,
  p_wallet_id uuid default null,
  p_note text default null,
  p_paid_at date default current_date
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_debt public.debts%rowtype;
  v_remaining bigint;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  if p_amount <= 0 then
    raise exception 'Nominal pembayaran harus lebih dari 0';
  end if;

  select * into v_debt from public.debts where id = p_debt_id and user_id = v_uid for update;
  if not found then
    raise exception 'Catatan hutang/piutang tidak ditemukan';
  end if;

  if p_amount > v_debt.remaining_amount then
    raise exception 'Nominal melebihi sisa tagihan';
  end if;

  if p_wallet_id is not null then
    if not exists (select 1 from public.wallets where id = p_wallet_id and user_id = v_uid) then
      raise exception 'Dompet tidak ditemukan';
    end if;
    if v_debt.type = 'debt' then
      -- Membayar hutang mengurangi saldo dompet
      update public.wallets set balance = balance - p_amount where id = p_wallet_id and user_id = v_uid;
    else
      -- Menerima pelunasan piutang menambah saldo dompet
      update public.wallets set balance = balance + p_amount where id = p_wallet_id and user_id = v_uid;
    end if;
  end if;

  insert into public.debt_payments (user_id, debt_id, wallet_id, amount, note, paid_at)
  values (v_uid, p_debt_id, p_wallet_id, p_amount, nullif(trim(coalesce(p_note, '')), ''), coalesce(p_paid_at, current_date));

  v_remaining := v_debt.remaining_amount - p_amount;

  update public.debts
  set
    remaining_amount = v_remaining,
    status = case
      when v_remaining = 0 then 'paid'
      when v_remaining < total_amount then 'partial'
      else 'unpaid'
    end
  where id = p_debt_id and user_id = v_uid;
end;
$$;

-- -----------------------------------------------------------------------------
-- 6. EXPLICIT GRANTS FOR SUPABASE API ROLES (anon, authenticated)
-- -----------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on table
  public.profiles,
  public.wallets,
  public.categories,
  public.transactions,
  public.budgets,
  public.savings_goals,
  public.savings_contributions,
  public.debts,
  public.debt_payments
to authenticated;

grant usage, select on all sequences in schema public to authenticated;

grant execute on function public.create_transaction(text, bigint, uuid, uuid, uuid, text, date) to authenticated;
grant execute on function public.update_transaction(uuid, text, bigint, uuid, uuid, uuid, text, date) to authenticated;
grant execute on function public.delete_transaction(uuid) to authenticated;
grant execute on function public.add_savings_contribution(uuid, bigint, uuid, text, date) to authenticated;
grant execute on function public.record_debt_payment(uuid, bigint, uuid, text, date) to authenticated;

alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;

alter default privileges in schema public
  grant usage, select on sequences to authenticated;

alter default privileges in schema public
  grant execute on functions to authenticated;
