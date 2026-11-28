-- Restrict PYQ reads to staff, enrolled students, and free-preview chapters.
-- Previously any authenticated user could SELECT every row of pyq_questions
-- (policy "Authenticated users can read pyq_questions" with qual = true), so a
-- free-preview visitor could pull locked PYQs straight from the REST API.
-- NOT APPLIED: review, then run via the normal migration flow.

DROP POLICY IF EXISTS "Authenticated users can read pyq_questions" ON public.pyq_questions;

CREATE POLICY "Staff, enrolled students and free-preview chapters can read pyq_questions"
ON public.pyq_questions
FOR SELECT
TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::app_role)
  OR public.has_role(auth.uid(), 'teacher'::app_role)
  -- Free-preview chapters only (chapter-linked PYQs)
  OR EXISTS (
    SELECT 1
    FROM public.course_free_access_chapters f
    WHERE f.chapter_id = pyq_questions.chapter_id
  )
  -- Active enrollment in any course that contains this subject
  OR EXISTS (
    SELECT 1
    FROM public.enrollments e
    JOIN public.course_subjects cs ON cs.course_id = e.course_id
    WHERE e.student_id = auth.uid()
      AND e.is_active = true
      AND (e.expires_at IS NULL OR e.expires_at > now())
      AND cs.subject_id = pyq_questions.subject_id
  )
);
