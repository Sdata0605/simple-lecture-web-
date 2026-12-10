-- Free-trial leads: people who signed up through a "free lesson / free trial" entry point.
-- Additive only: two new tables + three functions. Nothing existing is altered.

CREATE TABLE IF NOT EXISTS public.trial_leads (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  email text,
  phone text,
  source text NOT NULL DEFAULT 'free_trial',
  whatsapp_consent boolean NOT NULL DEFAULT false,
  consent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_active_at timestamptz
);

CREATE TABLE IF NOT EXISTS public.trial_activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.trial_leads(user_id) ON DELETE CASCADE,
  event_type text NOT NULL CHECK (event_type IN ('video_view', 'ai_question')),
  ref_id text,
  title text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_trial_activity_user ON public.trial_activity (user_id, event_type);

ALTER TABLE public.trial_leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trial_activity ENABLE ROW LEVEL SECURITY;

-- A lead can read only their own row (used by the app to know "am I a trial user?").
DROP POLICY IF EXISTS "Lead reads own row" ON public.trial_leads;
CREATE POLICY "Lead reads own row" ON public.trial_leads
  FOR SELECT TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Admins read trial leads" ON public.trial_leads;
CREATE POLICY "Admins read trial leads" ON public.trial_leads
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins read trial activity" ON public.trial_activity;
CREATE POLICY "Admins read trial activity" ON public.trial_activity
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- No INSERT/UPDATE/DELETE policies: all writes go through the functions below.

-- Called right after signup. Copies name/email/phone from the profile, so the client cannot spoof them.
-- Only accounts created in the last 2 days can become leads, so existing students are never re-labelled.
CREATE OR REPLACE FUNCTION public.register_trial_lead(p_source text DEFAULT 'free_trial', p_consent boolean DEFAULT false)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_created timestamptz;
  v_email text;
  v_name text;
  v_phone text;
BEGIN
  IF v_uid IS NULL THEN
    RETURN false;
  END IF;

  SELECT u.created_at, u.email INTO v_created, v_email FROM auth.users u WHERE u.id = v_uid;
  IF v_created IS NULL OR v_created < now() - interval '2 days' THEN
    RETURN false;
  END IF;

  SELECT p.full_name, p.phone_number, COALESCE(p.email, v_email)
    INTO v_name, v_phone, v_email
    FROM public.profiles p WHERE p.id = v_uid;

  INSERT INTO public.trial_leads (user_id, full_name, email, phone, source, whatsapp_consent, consent_at)
  VALUES (
    v_uid,
    v_name,
    COALESCE(v_email, (SELECT email FROM auth.users WHERE id = v_uid)),
    v_phone,
    COALESCE(NULLIF(left(p_source, 40), ''), 'free_trial'),
    COALESCE(p_consent, false),
    CASE WHEN COALESCE(p_consent, false) THEN now() ELSE NULL END
  )
  ON CONFLICT (user_id) DO NOTHING;

  RETURN true;
END;
$$;

-- Records one trial activity event. Silently ignored for users who are not trial leads.
CREATE OR REPLACE FUNCTION public.log_trial_activity(p_event_type text, p_ref_id text DEFAULT NULL, p_title text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL OR p_event_type NOT IN ('video_view', 'ai_question') THEN
    RETURN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.trial_leads WHERE user_id = v_uid) THEN
    RETURN;
  END IF;

  INSERT INTO public.trial_activity (user_id, event_type, ref_id, title)
  VALUES (v_uid, p_event_type, left(p_ref_id, 200), left(p_title, 300));

  UPDATE public.trial_leads SET last_active_at = now() WHERE user_id = v_uid;
END;
$$;

-- Admin list: every lead with activity counts and (if any) their latest successful purchase.
CREATE OR REPLACE FUNCTION public.get_trial_leads()
RETURNS TABLE (
  user_id uuid,
  full_name text,
  email text,
  phone text,
  source text,
  whatsapp_consent boolean,
  consent_at timestamptz,
  signed_up_at timestamptz,
  last_active_at timestamptz,
  videos_watched bigint,
  ai_questions bigint,
  purchased_at timestamptz,
  purchase_amount numeric,
  purchased_courses text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  RETURN QUERY
  SELECT
    l.user_id,
    l.full_name::text,
    l.email::text,
    l.phone::text,
    l.source::text,
    l.whatsapp_consent,
    l.consent_at,
    l.created_at,
    l.last_active_at,
    (SELECT count(DISTINCT COALESCE(a.ref_id, a.id::text)) FROM public.trial_activity a
       WHERE a.user_id = l.user_id AND a.event_type = 'video_view'),
    (SELECT count(*) FROM public.trial_activity a
       WHERE a.user_id = l.user_id AND a.event_type = 'ai_question'),
    pay.completed_at::timestamptz,
    pay.final_amount::numeric,
    pay.course_names::text
  FROM public.trial_leads l
  LEFT JOIN LATERAL (
    SELECT
      p.completed_at,
      p.final_amount,
      (SELECT string_agg(c.name::text, ', ')
         FROM public.order_items oi JOIN public.courses c ON c.id = oi.course_id
         WHERE oi.payment_id = p.id) AS course_names
    FROM public.payments p
    WHERE p.user_id = l.user_id AND p.status = 'success'
    ORDER BY COALESCE(p.completed_at, p.created_at) DESC
    LIMIT 1
  ) pay ON true
  ORDER BY l.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.register_trial_lead(text, boolean) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.log_trial_activity(text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_trial_leads() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.register_trial_lead(text, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.log_trial_activity(text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_trial_leads() TO authenticated;
