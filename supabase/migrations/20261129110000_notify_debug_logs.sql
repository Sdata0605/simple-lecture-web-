-- Debug log for "Notify me" and the go-live email, so each step can be read from the database:
--   select * from notify_event_log order by id desc limit 50;
-- Written by: the waitlist insert trigger (source 'db') and the go-live trigger (source 'trigger').
-- Service role only (RLS on, no policies, no grants to anon/authenticated).

create table if not exists public.notify_event_log (
  id         bigserial primary key,
  created_at timestamptz not null default now(),
  source     text not null,
  step       text not null,
  course_id  uuid,
  details    jsonb not null default '{}'::jsonb
);

alter table public.notify_event_log enable row level security;
revoke all on public.notify_event_log from anon, authenticated;

create or replace function public.notify_log(p_source text, p_step text, p_course uuid, p_details jsonb)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.notify_event_log (source, step, course_id, details)
  values (p_source, p_step, p_course, coalesce(p_details, '{}'::jsonb));
$$;

revoke all on function public.notify_log(text, text, uuid, jsonb) from public, anon, authenticated;

-- 1) Every waitlist row that reaches the database.
create or replace function public.notify_log_waitlist_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.notify_log('db', 'waitlist row inserted', NEW.course_id,
    jsonb_build_object('user_id', NEW.user_id, 'email', NEW.email, 'notified_at', NEW.notified_at));
  return NEW;
end;
$$;

drop trigger if exists course_waitlist_log_insert on public.course_waitlist;
create trigger course_waitlist_log_insert
  after insert on public.course_waitlist
  for each row execute function public.notify_log_waitlist_insert();

-- 2) The go-live trigger: logs every step it takes.
create or replace function public.notify_course_go_live()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_secret text;
  v_req    bigint;
begin
  perform public.notify_log('trigger', 'course is_coming_soon changed', NEW.id,
    jsonb_build_object('slug', NEW.slug, 'old', OLD.is_coming_soon, 'new', NEW.is_coming_soon));

  if OLD.is_coming_soon is true and NEW.is_coming_soon is distinct from true then
    select value into v_secret from public.notify_trigger_config where key = 'course_launch_secret';
    if v_secret is null then
      perform public.notify_log('trigger', 'stopped: no secret in notify_trigger_config', NEW.id, '{}'::jsonb);
      return NEW;
    end if;
    select net.http_post(
      url     := 'https://oxwhqvsoelqqsblmqkxx.supabase.co/functions/v1/notify-course-launch',
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-notify-secret', v_secret),
      body    := jsonb_build_object('course_id', NEW.id)
    ) into v_req;
    perform public.notify_log('trigger', 'http request sent to notify-course-launch', NEW.id,
      jsonb_build_object('request_id', v_req));
  else
    perform public.notify_log('trigger', 'not a go-live change: nothing sent', NEW.id,
      jsonb_build_object('old', OLD.is_coming_soon, 'new', NEW.is_coming_soon));
  end if;
  return NEW;
end;
$$;
