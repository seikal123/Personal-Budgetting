-- -------------------------------------------------------------
-- SKEMA DATABASE MULTI-TENANT & CETAK BIRU KEAMANAN RLS
-- Proyek: SaaS Personal Budgeting MVP
-- Penulis: Senior Cloud Engineer
-- -------------------------------------------------------------

-- Aktifkan ekstensi UUID jika belum ada
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================================
-- TABEL 1: profiles (Menyimpan identitas global per tenant)
-- =============================================================
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    monthly_budget NUMERIC DEFAULT 5000000, -- Default limit anggaran: 5 Juta IDR
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Aktifkan RLS pada profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Kebijakan RLS untuk profiles
CREATE POLICY "Tenant can view their own profile" 
    ON public.profiles FOR SELECT 
    USING (auth.uid() = id);

CREATE POLICY "Tenant can update their own profile" 
    ON public.profiles FOR UPDATE 
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- =============================================================
-- TABEL 2: categories (Kategori transaksi, terisolasi per tenant)
-- =============================================================
CREATE TABLE IF NOT EXISTS public.categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    -- Memastikan kombinasi unik nama kategori per tenant
    UNIQUE (user_id, name, type)
);

-- Aktifkan RLS pada categories
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

-- Kebijakan RLS untuk categories
CREATE POLICY "Tenant can view their own categories" 
    ON public.categories FOR SELECT 
    USING (auth.uid() = user_id);

CREATE POLICY "Tenant can insert their own categories" 
    ON public.categories FOR INSERT 
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Tenant can update their own categories" 
    ON public.categories FOR UPDATE 
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Tenant can delete their own categories" 
    ON public.categories FOR DELETE 
    USING (auth.uid() = user_id);

-- =============================================================
-- TABEL 3: transactions (Transaksi keuangan terisolasi per tenant)
-- =============================================================
CREATE TABLE IF NOT EXISTS public.transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
    amount NUMERIC NOT NULL CHECK (amount > 0),
    transaction_date DATE NOT NULL DEFAULT CURRENT_DATE,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Aktifkan RLS pada transactions
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

-- Kebijakan RLS untuk transactions
CREATE POLICY "Tenant can view their own transactions" 
    ON public.transactions FOR SELECT 
    USING (auth.uid() = user_id);

CREATE POLICY "Tenant can insert their own transactions" 
    ON public.transactions FOR INSERT 
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Tenant can update their own transactions" 
    ON public.transactions FOR UPDATE 
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Tenant can delete their own transactions" 
    ON public.transactions FOR DELETE 
    USING (auth.uid() = user_id);

-- =============================================================
-- TRIGGER OTOMATIS: Tenant Provisioning setelah Registrasi Auth
-- =============================================================
-- Fungsi ini akan dijalankan secara otomatis saat user mendaftar di auth.users
CREATE OR REPLACE FUNCTION public.handle_new_tenant_provisioning()
RETURNS TRIGGER AS $$
DECLARE
    new_profile_id UUID;
BEGIN
    -- 1. Sisipkan profil baru ke tabel profiles
    INSERT INTO public.profiles (id, full_name, monthly_budget)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', 'Pengguna Baru'),
        5000000 -- default budget
    )
    RETURNING id INTO new_profile_id;

    -- 2. Sisipkan kategori bawaan (default categories) untuk tenant baru ini
    INSERT INTO public.categories (user_id, name, type) VALUES
        (new_profile_id, 'Makanan & Minuman', 'expense'),
        (new_profile_id, 'Transportasi', 'expense'),
        (new_profile_id, 'Belanja Bulanan', 'expense'),
        (new_profile_id, 'Tagihan & Utilitas', 'expense'),
        (new_profile_id, 'Gaji & Pendapatan', 'income'),
        (new_profile_id, 'Investasi / Dividen', 'income'),
        (new_profile_id, 'Hiburan', 'expense');

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Buat trigger setelah data masuk ke auth.users
CREATE OR REPLACE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_tenant_provisioning();
