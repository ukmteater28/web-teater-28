-- 011_remove_internasional_level.sql
-- Menghapus tingkat 'internasional' dari constraint level pada public.achievements

UPDATE public.achievements
SET level = 'nasional'
WHERE level = 'internasional';

ALTER TABLE public.achievements
  DROP CONSTRAINT IF EXISTS achievements_level_check;

ALTER TABLE public.achievements
  ADD CONSTRAINT achievements_level_check
  CHECK (level IN ('kampus', 'kota', 'provinsi', 'nasional'));
