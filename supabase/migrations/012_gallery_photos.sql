-- 012_gallery_photos.sql
-- Tabel galeri foto bebas UKM Teater 28 untuk halaman /galeri, cuplikan Beranda & panel admin

CREATE TABLE IF NOT EXISTS public.gallery_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  image_url text NOT NULL CHECK (char_length(btrim(image_url)) >= 1),
  caption text NOT NULL DEFAULT '',
  width integer CHECK (width IS NULL OR (width > 0 AND width <= 16000)),
  height integer CHECK (height IS NULL OR (height > 0 AND height <= 16000)),
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gallery_photos_order
  ON public.gallery_photos (display_order ASC, created_at DESC);

ALTER TABLE public.gallery_photos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "gallery_photos_public_read" ON public.gallery_photos;
CREATE POLICY "gallery_photos_public_read"
  ON public.gallery_photos FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "gallery_photos_admin_write" ON public.gallery_photos;
CREATE POLICY "gallery_photos_admin_write"
  ON public.gallery_photos FOR ALL
  TO authenticated
  USING ((select public.is_admin()))
  WITH CHECK ((select public.is_admin()));
