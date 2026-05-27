-- Supabase Database Schema Setup for Deliversystem-v2
-- Run this script in the Supabase SQL Editor (https://supabase.com/dashboard/project/_/sql)

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =========================================================================
-- 1. PROFILES TABLE
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT,
    phone TEXT,
    role TEXT CHECK (role IN ('super_admin', 'admin', 'trackon_courier', 'delivery_boy')) DEFAULT 'delivery_boy',
    zone TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- RLS (Row Level Security) for Profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow read access to authenticated users" ON public.profiles
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow update access to users for their own profile" ON public.profiles
    FOR UPDATE TO authenticated USING (auth.uid() = id);

CREATE POLICY "Allow admins full access to profiles" ON public.profiles
    FOR ALL TO authenticated USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role IN ('admin', 'super_admin')
        )
    );

-- Automatically create a profile when a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, role)
  VALUES (new.id, COALESCE(new.raw_user_meta_data->>'full_name', ''), 'delivery_boy')
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =========================================================================
-- 2. PARTIES TABLE
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.parties (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    address TEXT NOT NULL,
    phone TEXT,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT unique_party_name_address UNIQUE (name, address)
);

-- RLS for Parties
ALTER TABLE public.parties ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow select for authenticated users" ON public.parties
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow insert/update/delete for admins/super_admins" ON public.parties
    FOR ALL TO authenticated USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role IN ('admin', 'super_admin')
        )
    );

-- =========================================================================
-- 3. ORDERS TABLE
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tracking_number TEXT UNIQUE,
    customer_name TEXT NOT NULL,
    customer_phone TEXT,
    address TEXT NOT NULL,
    items TEXT,
    notes TEXT,
    send_date TEXT, -- Stored as TEXT format from client (e.g. YYYY-MM-DD)
    kg NUMERIC DEFAULT 0,
    total_pc INTEGER DEFAULT 0,
    ctn INTEGER DEFAULT 0,
    party_id UUID REFERENCES public.parties(id) ON DELETE SET NULL,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    status TEXT CHECK (status IN ('pending', 'assigned', 'out_for_delivery', 'delivered', 'failed')) DEFAULT 'pending',
    assigned_to UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    price_per_kg NUMERIC DEFAULT 26,
    total_price NUMERIC GENERATED ALWAYS AS (kg * price_per_kg) STORED,
    assign_date TIMESTAMP WITH TIME ZONE,
    start_delivery_date TIMESTAMP WITH TIME ZONE,
    end_date TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- RLS for Orders
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow select access to authenticated users" ON public.orders
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow insert access to admins" ON public.orders
    FOR INSERT TO authenticated WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role IN ('admin', 'super_admin')
        )
    );

CREATE POLICY "Allow updates to admins or assigned delivery boys" ON public.orders
    FOR UPDATE TO authenticated USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role IN ('admin', 'super_admin', 'trackon_courier')
        ) OR assigned_to = auth.uid()
    );

-- Trigger to automatically generate professional tracking numbers (e.g. DEL-260527-E4B2)
CREATE OR REPLACE FUNCTION public.generate_tracking_number()
RETURNS trigger AS $$
DECLARE
  new_track text;
  is_unique boolean := false;
BEGIN
  IF NEW.tracking_number IS NULL OR NEW.tracking_number = '' THEN
    WHILE NOT is_unique LOOP
      new_track := 'DEL-' || to_char(NOW(), 'YYMMDD') || '-' || upper(substring(md5(random()::text) from 1 for 4));
      SELECT NOT EXISTS (SELECT 1 FROM public.orders WHERE tracking_number = new_track) INTO is_unique;
    END LOOP;
    NEW.tracking_number := new_track;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER trg_generate_tracking_number
BEFORE INSERT ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.generate_tracking_number();

-- Trigger to automatically update status change dates (assign_date, start_delivery_date, end_date)
CREATE OR REPLACE FUNCTION public.update_order_dates()
RETURNS trigger AS $$
BEGIN
  -- Status: assigned
  IF NEW.status = 'assigned' AND (OLD.status IS NULL OR OLD.status != 'assigned') THEN
    NEW.assign_date := NOW();
  -- Status: out_for_delivery
  ELSIF NEW.status = 'out_for_delivery' AND (OLD.status IS NULL OR OLD.status != 'out_for_delivery') THEN
    NEW.start_delivery_date := NOW();
  -- Status: delivered or failed
  ELSIF NEW.status IN ('delivered', 'failed') AND (OLD.status IS NULL OR OLD.status NOT IN ('delivered', 'failed')) THEN
    NEW.end_date := NOW();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER trg_update_order_dates
BEFORE UPDATE OF status ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.update_order_dates();

-- =========================================================================
-- 4. EXCEL IMPORTS TABLE
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.excel_imports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    imported_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    filename TEXT NOT NULL,
    rows_imported INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- RLS for Excel Imports
ALTER TABLE public.excel_imports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow select for authenticated users" ON public.excel_imports
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow insert for admins" ON public.excel_imports
    FOR INSERT TO authenticated WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role IN ('admin', 'super_admin')
        )
    );
