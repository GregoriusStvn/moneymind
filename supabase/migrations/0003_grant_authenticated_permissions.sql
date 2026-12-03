-- =============================================================================
-- Migration 0003: Explicit GRANTs for authenticated role & idempotent backfill
-- Jalankan di Supabase Dashboard -> SQL Editor -> New Query -> Run
-- Mengatasi error `permission denied for table wallets` (dan tabel/RPC lain)
-- ketika project Supabase dibuat tanpa "Grant API access to new tables automatically".
-- =============================================================================

-- 1. Schema usage
grant usage on schema public to anon, authenticated;

-- 2. Table privileges for authenticated users (restricted per-user by RLS policies)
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

-- 3. Sequence privileges
grant usage, select on all sequences in schema public to authenticated;

-- 4. Execute privileges on all 5 atomic RPC functions
grant execute on function public.create_transaction(text, bigint, uuid, uuid, uuid, text, date) to authenticated;
grant execute on function public.update_transaction(uuid, text, bigint, uuid, uuid, uuid, text, date) to authenticated;
grant execute on function public.delete_transaction(uuid) to authenticated;
grant execute on function public.add_savings_contribution(uuid, bigint, uuid, text, date) to authenticated;
grant execute on function public.record_debt_payment(uuid, bigint, uuid, text, date) to authenticated;

-- 5. Default privileges for future tables, sequences, and functions in public
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;

alter default privileges in schema public
  grant usage, select on sequences to authenticated;

alter default privileges in schema public
  grant execute on functions to authenticated;

-- 6. Idempotent backfill for existing users missing profile or default categories
--    (Wallets intentionally remain empty so users can divide money into custom wallets)
insert into public.profiles (id, full_name, currency)
select
  u.id,
  coalesce(nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''), split_part(coalesce(u.email, ''), '@', 1)),
  'IDR'
from auth.users u
where not exists (
  select 1 from public.profiles p where p.id = u.id
)
on conflict (id) do nothing;

with default_categories (name, type, icon, color) as (
  values
    ('Makan & Minum', 'expense', 'utensils', '#EA580C'),
    ('Transportasi', 'expense', 'car', '#0284C7'),
    ('Belanja', 'expense', 'shopping-bag', '#DB2777'),
    ('Tagihan & Utilitas', 'expense', 'receipt', '#CA8A04'),
    ('Hiburan', 'expense', 'film', '#7C3AED'),
    ('Kesehatan', 'expense', 'heart-pulse', '#DC2626'),
    ('Pendidikan', 'expense', 'graduation-cap', '#2563EB'),
    ('Lainnya', 'expense', 'ellipsis', '#52525B'),
    ('Gaji', 'income', 'briefcase', '#15803D'),
    ('Freelance / Proyek', 'income', 'laptop', '#0D9488'),
    ('Bonus', 'income', 'gift', '#2563EB'),
    ('Investasi', 'income', 'trending-up', '#059669'),
    ('Lainnya', 'income', 'plus-circle', '#52525B')
)
insert into public.categories (user_id, name, type, icon, color, is_default)
select
  u.id,
  dc.name,
  dc.type,
  dc.icon,
  dc.color,
  true
from auth.users u
cross join default_categories dc
where not exists (
  select 1 from public.categories c where c.user_id = u.id
);
