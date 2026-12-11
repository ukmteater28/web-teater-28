-- 010_achievement_photo.sql
-- Menambahkan kolom foto dokumentasi / piala / piagam opsional pada tabel prestasi

ALTER TABLE public.achievements
  ADD COLUMN IF NOT EXISTS photo_url text;
