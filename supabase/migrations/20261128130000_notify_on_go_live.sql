-- Automatic "course is live" emails.
-- When an admin changes a course from Coming Soon to live (is_coming_soon true -> false),
-- this trigger calls the notify-course-launch function, which emails everyone on that
-- course's waitlist. The shared secret lives in notify_trigger_config (service role only).
-- NOT APPLIED automatically. Owner runs it, then inserts the secret row (see the report).

create table if not exists public.notify_trigger_config (
  key   text primary key,
  value text not null
);

alter table public.notify_trigger_config enable row level security;
revoke all on public.notify_trigger_config from anon, authenticated;

create or replace function public.notify_course_go_live()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_secret text;
begin
  if OLD.is_coming_soon is true and NEW.is_coming_soon is distinct from true then
    select value into v_secret from public.notify_trigger_config where key = 'course_launch_secret';
    if v_secret is null then
      return NEW; -- not configured yet: nothing is sent
    end if;
    perform net.http_post(
      url     := 'https://oxwhqvsoelqqsblmqkxx.supabase.co/functions/v1/notify-course-launch',
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-notify-secret', v_secret),
      body    := jsonb_build_object('course_id', NEW.id)
    );
  end if;
  return NEW;
end;
$$;

drop trigger if exists courses_notify_go_live on public.courses;
create trigger courses_notify_go_live
  after update of is_coming_soon on public.courses
  for each row
  when (OLD.is_coming_soon is distinct from NEW.is_coming_soon)
  execute function public.notify_course_go_live();
