-- "Notify me" at scale: claim leases, retry bookkeeping, and a safe claim function.
-- The notify-course-launch edge function claims a batch of rows with
-- claim_course_waitlist(), sends one email per row, then either stamps notified_at
-- (success) or bumps email_attempts + last_error (failure, retried up to 5 times).
-- FOR UPDATE SKIP LOCKED + the claimed_at lease mean two runs never send the same row.
-- NOT APPLIED automatically. The owner applies it.

alter table public.course_waitlist
  add column if not exists email_attempts integer not null default 0,
  add column if not exists last_error text,
  add column if not exists claimed_at timestamptz;

-- Speeds up the claim scan and the "remaining" count for a course.
create index if not exists course_waitlist_course_claimable_idx
  on public.course_waitlist (course_id, created_at)
  where notified_at is null;

create or replace function public.claim_course_waitlist(
  p_course_id uuid,
  p_limit int,
  p_lease_seconds int
)
returns setof public.course_waitlist
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  with claimed as (
  update public.course_waitlist w
     set claimed_at = now()
    from (
      select c.id
        from public.course_waitlist c
       where c.course_id = p_course_id
         and c.notified_at is null
         and c.email_attempts < 5
         and (c.claimed_at is null
              or c.claimed_at < now() - make_interval(secs => greatest(p_lease_seconds, 30)))
       order by c.created_at
       limit greatest(least(p_limit, 500), 1)
       for update skip locked
    ) picked
   where w.id = picked.id
  returning w.*
  )
  select * from claimed;
end;
$$;

revoke all on function public.claim_course_waitlist(uuid, int, int) from public;
revoke all on function public.claim_course_waitlist(uuid, int, int) from anon, authenticated;
grant execute on function public.claim_course_waitlist(uuid, int, int) to service_role;
