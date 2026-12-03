-- =============================================================================
-- Migration 0002: Default dompet kosong untuk akun baru
-- Jalankan di Supabase Dashboard -> SQL Editor -> New Query -> Run
-- =============================================================================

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

  -- Default wallets dibiarkan kosong agar user bebas membagi uang ke dompet sendiri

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
