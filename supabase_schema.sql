-- ==============================================================================
-- RETINAFORMER SUPABASE PERMISSION & SCHEMA REPAIR SCRIPT
-- Run this in the Supabase Dashboard -> SQL Editor -> Click "Run"
-- ==============================================================================

-- 1. Grant explicit schema usage and table permissions to PostgREST roles
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO anon, authenticated, service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON ROUTINES TO anon, authenticated, service_role;

-- 2. Profiles Table (Clinical Patient & Doctor Demographics)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  email text NOT NULL,
  full_name text,
  role text DEFAULT 'patient' CHECK (role IN ('patient', 'doctor', 'admin')),
  diabetes_type text CHECK (diabetes_type IN ('type_1', 'type_2', 'gestational', 'pre_diabetes', 'none')),
  years_with_diabetes int DEFAULT 0,
  latest_hba1c numeric(4,1),
  preferred_language text DEFAULT 'en',
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Reset Profiles RLS Policies
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Service role can manage all profiles" ON public.profiles;

CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  USING ( auth.uid() = id );

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING ( auth.uid() = id );

CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  WITH CHECK ( auth.uid() = id );

CREATE POLICY "Service role can manage all profiles"
  ON public.profiles FOR ALL
  TO service_role
  USING ( true )
  WITH CHECK ( true );

-- 3. Automatic Profile Creation Trigger on Auth Signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, preferred_language)
  VALUES (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'preferred_language', 'en')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Backfill profile for any existing user who signed up previously
INSERT INTO public.profiles (id, email, full_name)
SELECT id, email, coalesce(raw_user_meta_data->>'full_name', split_part(email, '@', 1))
FROM auth.users
ON CONFLICT (id) DO NOTHING;

-- 4. Scans Table (Stores ICDR DR Grades, Microvascular Biomarkers, and Overlays)
CREATE TABLE IF NOT EXISTS public.scans (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  eye_side text DEFAULT 'OD' CHECK (eye_side IN ('OD', 'OS')),
  predicted_grade int NOT NULL CHECK (predicted_grade BETWEEN 0 AND 4),
  grade_label text NOT NULL,
  confidence numeric(4,2) NOT NULL,
  dark_spots_total int DEFAULT 0,
  microaneurysms_count int DEFAULT 0,
  hemorrhages_count int DEFAULT 0,
  exudates_count int DEFAULT 0,
  macular_threat text DEFAULT 'Preserved Foveal Zone',
  next_organ_at_risk text,
  original_image_url text,
  heatmap_image_url text,
  lesion_overlay_url text,
  clinical_explanation text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.scans ENABLE ROW LEVEL SECURITY;

-- Reset Scans RLS Policies
DROP POLICY IF EXISTS "Users can view their own scans" ON public.scans;
DROP POLICY IF EXISTS "Users can insert their own scans" ON public.scans;
DROP POLICY IF EXISTS "Users can update their own scans" ON public.scans;
DROP POLICY IF EXISTS "Users can delete their own scans" ON public.scans;
DROP POLICY IF EXISTS "Service role can manage all scans" ON public.scans;

CREATE POLICY "Users can view their own scans"
  ON public.scans FOR SELECT
  USING ( auth.uid() = user_id );

CREATE POLICY "Users can insert their own scans"
  ON public.scans FOR INSERT
  WITH CHECK ( auth.uid() = user_id );

CREATE POLICY "Users can update their own scans"
  ON public.scans FOR UPDATE
  USING ( auth.uid() = user_id );

CREATE POLICY "Users can delete their own scans"
  ON public.scans FOR DELETE
  USING ( auth.uid() = user_id );

CREATE POLICY "Service role can manage all scans"
  ON public.scans FOR ALL
  TO service_role
  USING ( true )
  WITH CHECK ( true );

-- 5. Storage Policies for `retina-scans` bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('retina-scans', 'retina-scans', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public Access to Retina Scans" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload retina scans" ON storage.objects;
DROP POLICY IF EXISTS "Users can update own retina scans" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own retina scans" ON storage.objects;

CREATE POLICY "Public Access to Retina Scans"
  ON storage.objects FOR SELECT
  USING ( bucket_id = 'retina-scans' );

CREATE POLICY "Authenticated users can upload retina scans"
  ON storage.objects FOR INSERT
  WITH CHECK ( bucket_id = 'retina-scans' AND auth.role() = 'authenticated' );

CREATE POLICY "Users can update own retina scans"
  ON storage.objects FOR UPDATE
  USING ( bucket_id = 'retina-scans' AND auth.uid()::text = (storage.foldername(name))[1] );

CREATE POLICY "Users can delete own retina scans"
  ON storage.objects FOR DELETE
  USING ( bucket_id = 'retina-scans' AND auth.uid()::text = (storage.foldername(name))[1] );

-- 6. Final Grant Affirmation
GRANT ALL ON TABLE public.profiles TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.scans TO anon, authenticated, service_role;

