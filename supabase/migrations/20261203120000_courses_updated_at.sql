-- Real change date for courses (used by the sitemap lastmod).
-- Existing rows are backfilled from created_at, not stamped with today's date.
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS updated_at timestamptz;

UPDATE public.courses SET updated_at = created_at WHERE updated_at IS NULL;

CREATE OR REPLACE FUNCTION public.touch_courses_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS touch_courses_updated_at ON public.courses;
CREATE TRIGGER touch_courses_updated_at
  BEFORE UPDATE ON public.courses
  FOR EACH ROW EXECUTE FUNCTION public.touch_courses_updated_at();
