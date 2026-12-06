-- Admins manage published mobile app releases from the admin Settings page.
-- The table itself and the public read policy come from the mobile repo's
-- supabase-migrations/app_releases.sql. This adds admin-only write access.

CREATE POLICY "app_releases_admin_manage"
  ON public.app_releases
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );
