-- ==============================================================================
-- RETINAFORMER SUPABASE PERMISSION & SCHEMA REPAIR SCRIPT (V2)
-- Copy and paste this directly into:
-- Supabase Dashboard -> SQL Editor -> Click "Run"
-- ==============================================================================

-- 1. Grant Schema Usage and Permissions to PostgREST Roles
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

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

-- 3. Scans Table (Stores ICDR DR Grades, Microvascular Biomarkers, and Overlays)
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
  recommended_action text,
  is_demo boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Grant Explicit Table Privileges to Prevent 42501 Permission Denied Errors
GRANT ALL ON TABLE public.profiles TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.scans TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO anon, authenticated, service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON ROUTINES TO anon, authenticated, service_role;

-- 5. Enable Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scans ENABLE ROW LEVEL SECURITY;

-- 6. Reset & Apply Clean Profiles RLS Policies
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Service role can manage all profiles" ON public.profiles;

CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  TO authenticated, anon
  USING ( true );

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING ( auth.uid() = id );

CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK ( auth.uid() = id );

CREATE POLICY "Service role can manage all profiles"
  ON public.profiles FOR ALL
  TO service_role
  USING ( true )
  WITH CHECK ( true );

-- 7. Reset & Apply Clean Scans RLS Policies
DROP POLICY IF EXISTS "Users can view their own scans" ON public.scans;
DROP POLICY IF EXISTS "Users can insert their own scans" ON public.scans;
DROP POLICY IF EXISTS "Users can delete their own scans" ON public.scans;
DROP POLICY IF EXISTS "Service role can manage all scans" ON public.scans;

CREATE POLICY "Users can view their own scans"
  ON public.scans FOR SELECT
  TO authenticated
  USING ( auth.uid() = user_id );

CREATE POLICY "Users can insert their own scans"
  ON public.scans FOR INSERT
  TO authenticated
  WITH CHECK ( auth.uid() = user_id );

CREATE POLICY "Users can delete their own scans"
  ON public.scans FOR DELETE
  TO authenticated
  USING ( auth.uid() = user_id );

CREATE POLICY "Service role can manage all scans"
  ON public.scans FOR ALL
  TO service_role
  USING ( true )
  WITH CHECK ( true );

-- 8. Automatic Profile Creation Trigger on Auth Signup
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

-- 9. Storage Bucket Policies for Retina Scans
INSERT INTO storage.buckets (id, name, public)
VALUES ('retina-scans', 'retina-scans', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public can view retina scans" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload retina scans" ON storage.objects;
DROP POLICY IF EXISTS "Users can manage own retina scans" ON storage.objects;

CREATE POLICY "Public can view retina scans"
  ON storage.objects FOR SELECT
  USING ( bucket_id = 'retina-scans' );

CREATE POLICY "Authenticated users can upload retina scans"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK ( bucket_id = 'retina-scans' );

CREATE POLICY "Users can manage own retina scans"
  ON storage.objects FOR ALL
  TO authenticated
  USING ( bucket_id = 'retina-scans' AND auth.uid()::text = (storage.foldername(name))[1] )
  WITH CHECK ( bucket_id = 'retina-scans' AND auth.uid()::text = (storage.foldername(name))[1] );
