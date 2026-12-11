-- 009_achievements.sql
-- Tabel prestasi UKM Teater 28 untuk halaman publik /prestasi & panel admin

CREATE TABLE IF NOT EXISTS public.achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(btrim(title)) >= 2),
  event_name text NOT NULL CHECK (char_length(btrim(event_name)) >= 2),
  year integer NOT NULL CHECK (year >= 1990 AND year <= 2100),
  level text NOT NULL CHECK (
    level IN ('kampus', 'kota', 'provinsi', 'nasional', 'internasional')
  ),
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_achievements_timeline
  ON public.achievements (year DESC, display_order ASC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_achievements_level_year
  ON public.achievements (level, year DESC);

ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "achievements_public_read" ON public.achievements;
CREATE POLICY "achievements_public_read"
  ON public.achievements FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "achievements_admin_write" ON public.achievements;
CREATE POLICY "achievements_admin_write"
  ON public.achievements FOR ALL
  TO authenticated
  USING ((select public.is_admin()))
  WITH CHECK ((select public.is_admin()));
