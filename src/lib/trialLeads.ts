import { supabase } from "@/integrations/supabase/client";

/**
 * Free-trial lead helpers.
 *
 * Flow: a visitor taps a "free lesson / free trial" entry point -> /auth?tab=signup&source=free_trial&redirect=...
 * -> the signup page stores a pending marker (with the WhatsApp/SMS consent tick) -> once the new account is signed in,
 * <TrialLeadRegistrar /> calls the `register_trial_lead` function, which copies name/email/phone from the profile into
 * `trial_leads`. From then on video views and AI questions are logged with `logTrialActivity`.
 */

/** The free course shown to trial visitors. */
export const FREE_TRIAL_COURSE_PATH = "/course/class-10-sslc-karnataka/learn/";
export const TRIAL_SOURCE = "free_trial";

const PENDING_KEY = "sl_trial_pending";

export interface PendingTrial {
  source: string;
  consent: boolean;
}

/** URL of the signup page for the free trial; `redirect` is where the new user lands afterwards. */
export const buildTrialSignupUrl = (redirect: string = FREE_TRIAL_COURSE_PATH): string => {
  const params = new URLSearchParams({ tab: "signup", source: TRIAL_SOURCE });
  if (redirect && redirect.startsWith("/") && !redirect.startsWith("//")) params.set("redirect", redirect);
  return `/auth?${params.toString()}`;
};

export const writePendingTrial = (pending: PendingTrial) => {
  try {
    localStorage.setItem(PENDING_KEY, JSON.stringify(pending));
  } catch {
    /* storage unavailable */
  }
};

export const readPendingTrial = (): PendingTrial | null => {
  try {
    const raw = localStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return { source: String(parsed.source || TRIAL_SOURCE), consent: !!parsed.consent };
  } catch {
    return null;
  }
};

export const clearPendingTrial = () => {
  try {
    localStorage.removeItem(PENDING_KEY);
  } catch {
    /* ignore */
  }
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

export const registerTrialLead = async (pending: PendingTrial): Promise<boolean> => {
  const { data, error } = await db.rpc("register_trial_lead", {
    p_source: pending.source,
    p_consent: pending.consent,
  });
  if (error) {
    console.warn("[trial] register failed", error.message);
    return false;
  }
  trialUserCache = { userId: null, value: null }; // force a re-check
  return !!data;
};

// ---- activity logging ----

let trialUserCache: { userId: string | null; value: boolean | null } = { userId: null, value: null };

const isTrialUser = async (): Promise<boolean> => {
  const { data: { session } } = await supabase.auth.getSession();
  const uid = session?.user?.id ?? null;
  if (!uid) return false;
  if (trialUserCache.userId === uid && trialUserCache.value !== null) return trialUserCache.value;
  const { data } = await db.from("trial_leads").select("user_id").eq("user_id", uid).maybeSingle();
  trialUserCache = { userId: uid, value: !!data };
  return !!data;
};

/** Fire-and-forget. Does nothing for anyone who is not a trial lead; never throws. */
export const logTrialActivity = (eventType: "video_view" | "ai_question", refId?: string | null, title?: string | null) => {
  void (async () => {
    try {
      if (!(await isTrialUser())) return;
      await db.rpc("log_trial_activity", {
        p_event_type: eventType,
        p_ref_id: refId ?? null,
        p_title: title ?? null,
      });
    } catch (e) {
      console.warn("[trial] activity log failed", e);
    }
  })();
};
