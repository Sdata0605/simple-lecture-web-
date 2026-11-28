-- "Notify me" waitlist for Coming Soon courses.
-- Students insert/select their own rows; the notify-course-launch edge function
-- (service role) reads rows for a course and stamps notified_at.

CREATE TABLE IF NOT EXISTS public.course_waitlist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  email text,
  phone text,
  created_at timestamptz NOT NULL DEFAULT now(),
  notified_at timestamptz,
  CONSTRAINT course_waitlist_user_course_key UNIQUE (user_id, course_id)
);

CREATE INDEX IF NOT EXISTS course_waitlist_course_pending_idx
  ON public.course_waitlist (course_id)
  WHERE notified_at IS NULL;

ALTER TABLE public.course_waitlist ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own waitlist rows" ON public.course_waitlist;
CREATE POLICY "Users can view their own waitlist rows"
  ON public.course_waitlist
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can join waitlist for themselves" ON public.course_waitlist;
CREATE POLICY "Users can join waitlist for themselves"
  ON public.course_waitlist
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id AND notified_at IS NULL);

DROP POLICY IF EXISTS "Admins can view all waitlist rows" ON public.course_waitlist;
CREATE POLICY "Admins can view all waitlist rows"
  ON public.course_waitlist
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

GRANT SELECT, INSERT ON public.course_waitlist TO authenticated;
