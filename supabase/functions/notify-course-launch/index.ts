// Tells everyone on a course's "Notify me" waitlist that the course is now live
// (one email each). Email only: no SMS.
//
// POST { course_id: string, dry_run?: boolean, batch_size?: number, hop?: number }
// Auth: either header x-notify-secret (database trigger / self-continuation)
//       or Authorization: Bearer <admin user JWT>.
//
// Scale design (needs migration 20261129100000_course_waitlist_claims.sql):
// - Each invocation claims ONE batch via claim_course_waitlist() (FOR UPDATE SKIP LOCKED
//   + a claimed_at lease), so concurrent runs never pick the same row.
// - Sends with limited concurrency, a short pause per slot, and a time budget.
// - Success: notified_at set, claimed_at cleared. Failure: email_attempts + 1, last_error
//   stored, claimed_at cleared, so a later run retries (rows stop after MAX_ATTEMPTS).
// - If claimable rows remain, the function calls itself (fire-and-forget) to drain the list.
// Idempotent: a row with notified_at set, or claimed by a live lease, is never sent again.

import { corsHeaders } from '../_shared/cors.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { sendEmail } from '../_shared/notifySenders.ts';

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const SITE_URL = (Deno.env.get('PUBLIC_SITE_URL') || 'https://simplelecture.com').replace(/\/+$/, '');
const SELF_URL = `${supabaseUrl}/functions/v1/notify-course-launch`;

const DEFAULT_BATCH = 100;
const MAX_BATCH = 500;
const CONCURRENCY = 5;
const PAUSE_MS = 100; // per concurrency slot, between sends
const TIME_BUDGET_MS = 90_000;
const LEASE_SECONDS = 300; // must exceed the time budget plus one slow SMTP send
const MAX_ATTEMPTS = 5; // keep in sync with the claim function
const MAX_HOPS = 500; // safety cap on self-continuation chain length
const SELF_CALL_TIMEOUT_MS = 3_000;

type WaitlistRow = {
  id: string;
  user_id: string;
  email: string | null;
  email_attempts: number;
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const emailHtml = (courseName: string, name: string, courseUrl: string) => `
  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
    <h1 style="color: #333; text-align: center;">${escapeHtml(courseName)} is live!</h1>
    <p style="color: #666; font-size: 16px;">Hi ${escapeHtml(name)},</p>
    <p style="color: #666; font-size: 16px;">You asked us to let you know when <strong>${escapeHtml(courseName)}</strong> opens. It's now available for enrollment.</p>
    <div style="text-align: center; margin: 28px 0;">
      <a href="${courseUrl}" style="background-color: #4f46e5; color: #fff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold;">View the course</a>
    </div>
    <p style="color: #999; font-size: 14px;">You're receiving this because you clicked "Notify me" on this course.</p>
    <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
    <p style="color: #999; font-size: 12px; text-align: center;">SimpleLecture - AI-Powered Education Platform</p>
  </div>
`;

// Fire-and-forget: start the next invocation and stop waiting after a short timeout.
// The callee keeps running after we abort; we only need the request to be accepted.
function continueInBackground(courseId: string, secret: string, hop: number, batchSize: number) {
  const p = fetch(SELF_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-notify-secret': secret },
    body: JSON.stringify({ course_id: courseId, hop, batch_size: batchSize }),
    signal: AbortSignal.timeout(SELF_CALL_TIMEOUT_MS),
  })
    .then((r) => r.body?.cancel())
    .catch(() => {
      /* timeout is expected: the next run is processing */
    });
  // deno-lint-ignore no-explicit-any
  const rt = (globalThis as any).EdgeRuntime;
  if (rt?.waitUntil) rt.waitUntil(p);
}

// Debug logs: search the Supabase function logs for "[notify]".
const nlog = (step: string, data?: unknown) =>
  console.log(`[notify] ${step}`, data === undefined ? '' : JSON.stringify(data));
// Hide most of an address in logs: "pbaap09@gmail.com" -> "pb***@gmail.com".
const maskEmail = (e: string) => {
  const [local = '', domain = ''] = e.split('@');
  return `${local.slice(0, 2)}***@${domain}`;
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  nlog('0 request', { method: req.method, hasSecretHeader: req.headers.has('x-notify-secret') });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const startedAt = Date.now();
  const sb = createClient(supabaseUrl, supabaseServiceKey);

  // Two ways in: the database trigger / self-continuation (shared secret header),
  // or an admin signed in (same check as ai-teacher / ai-teacher-index).
  const triggerSecret = Deno.env.get('NOTIFY_TRIGGER_SECRET') || '';
  const fromTrigger = triggerSecret.length > 0 && req.headers.get('x-notify-secret') === triggerSecret;
  nlog('1 auth path', { fromTrigger, triggerSecretConfigured: triggerSecret.length > 0 });
  if (!fromTrigger) {
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const { data: u } = await sb.auth.getUser(token);
    if (!u?.user) {
      nlog('1x rejected: no valid admin login');
      return json({ error: 'Sign in as an admin.' }, 401);
    }
    const { data: isAdmin } = await sb.rpc('has_role', { _user_id: u.user.id, _role: 'admin' });
    if (!isAdmin) {
      nlog('1x rejected: not admin', { userId: u.user.id });
      return json({ error: 'Admins only' }, 403);
    }
    nlog('1 admin ok', { userId: u.user.id });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const courseId: string | undefined = body?.course_id;
    const dryRun = body?.dry_run === true;
    // `limit` kept as an alias for older admin callers.
    const batchSize = Math.min(Math.max(Number(body?.batch_size ?? body?.limit) || DEFAULT_BATCH, 1), MAX_BATCH);
    const hop = Math.max(Number(body?.hop) || 0, 0);
    nlog('2 request body', { courseId, dryRun, batchSize, hop });
    if (!courseId) return json({ error: 'course_id is required' }, 400);

    const { data: course, error: courseErr } = await sb
      .from('courses')
      .select('id, name, slug, is_active, is_coming_soon')
      .eq('id', courseId)
      .maybeSingle();
    nlog('3 course lookup', {
      found: !!course,
      slug: course?.slug ?? null,
      isComingSoon: course?.is_coming_soon ?? null,
      isActive: course?.is_active ?? null,
      error: courseErr?.message ?? null,
    });
    if (courseErr) return json({ error: courseErr.message }, 500);
    if (!course) return json({ error: 'Course not found' }, 404);
    if (course.is_coming_soon || course.is_active === false) {
      nlog('3x course not live: stop', { isComingSoon: course.is_coming_soon, isActive: course.is_active });
      return json({ error: 'Course is not live yet (still Coming Soon or inactive). Launch it first.' }, 409);
    }

    const leaseCutoff = new Date(Date.now() - LEASE_SECONDS * 1000).toISOString();

    // Rows a run could claim right now (pending, under the attempt cap, not under a live lease).
    const countClaimable = async () => {
      const { count, error } = await sb
        .from('course_waitlist')
        .select('id', { count: 'exact', head: true })
        .eq('course_id', courseId)
        .is('notified_at', null)
        .lt('email_attempts', MAX_ATTEMPTS)
        .or(`claimed_at.is.null,claimed_at.lt.${leaseCutoff}`);
      return { count: count ?? 0, error };
    };

    if (dryRun) {
      const { count: pending, error: pendErr } = await sb
        .from('course_waitlist')
        .select('id', { count: 'exact', head: true })
        .eq('course_id', courseId)
        .is('notified_at', null);
      if (pendErr) return json({ error: pendErr.message }, 500);

      const claimable = await countClaimable();
      if (claimable.error) {
        // Columns from the claims migration are missing: report what we can.
        return json({
          success: true,
          dry_run: true,
          course_id: courseId,
          migration_applied: false,
          pending: pending ?? 0,
          note: 'Apply migration 20261129100000_course_waitlist_claims.sql before a real run.',
        });
      }
      const { count: exhausted } = await sb
        .from('course_waitlist')
        .select('id', { count: 'exact', head: true })
        .eq('course_id', courseId)
        .is('notified_at', null)
        .gte('email_attempts', MAX_ATTEMPTS);
      const { count: notified } = await sb
        .from('course_waitlist')
        .select('id', { count: 'exact', head: true })
        .eq('course_id', courseId)
        .not('notified_at', 'is', null);
      const batches = Math.ceil(claimable.count / batchSize);
      return json({
        success: true,
        dry_run: true,
        course_id: courseId,
        migration_applied: true,
        pending: pending ?? 0,
        claimable: claimable.count,
        in_flight: Math.max((pending ?? 0) - claimable.count - (exhausted ?? 0), 0),
        exhausted: exhausted ?? 0,
        already_notified: notified ?? 0,
        batch_size: batchSize,
        planned_invocations: batches,
        concurrency: CONCURRENCY,
        self_continuation: triggerSecret.length > 0,
      });
    }

    // 1) Claim one batch.
    const { data: claimed, error: claimErr } = await sb.rpc('claim_course_waitlist', {
      p_course_id: courseId,
      p_limit: batchSize,
      p_lease_seconds: LEASE_SECONDS,
    });
    nlog('4 claim batch', { claimed: claimed?.length ?? 0, error: claimErr?.message ?? null });
    if (claimErr) {
      return json(
        { error: `claim failed: ${claimErr.message}. Is migration 20261129100000_course_waitlist_claims.sql applied?` },
        500,
      );
    }
    const rows = (claimed ?? []) as WaitlistRow[];
    if (rows.length === 0) {
      nlog('4x nothing to send: no pending waitlist rows for this course');
      return json({ success: true, course_id: courseId, hop, claimed: 0, notified: 0, remaining: 0 });
    }

    const userIds = [...new Set(rows.map((r) => r.user_id))];
    const { data: profiles } = await sb.from('profiles').select('id, full_name, email').in('id', userIds);
    const profileById = new Map((profiles ?? []).map((p) => [p.id, p]));

    const courseName = course.name as string;
    const courseUrl = `${SITE_URL}/course/${course.slug}/`;
    const subject = `${courseName} is now live on SimpleLecture`;

    let notified = 0;
    let failed = 0;
    const unstarted: string[] = [];
    const queue = [...rows];

    const processRow = async (row: WaitlistRow) => {
      const profile = profileById.get(row.user_id);
      const name = (profile?.full_name || 'Student').trim();
      const email = (row.email || profile?.email || '').trim();

      let res: { ok: boolean; error?: string };
      let attempts = row.email_attempts + 1;
      nlog('5 row', {
        rowId: row.id,
        email: email ? maskEmail(email) : null,
        emailSource: row.email ? 'waitlist' : profile?.email ? 'profile' : 'none',
        attempt: attempts,
      });
      if (!email) {
        res = { ok: false, error: 'No email on file' };
        attempts = MAX_ATTEMPTS; // retrying cannot help
      } else {
        try {
          res = await sendEmail(email, subject, emailHtml(courseName, name, courseUrl));
        } catch (e) {
          res = { ok: false, error: e instanceof Error ? e.message : String(e) };
        }
      }
      nlog('6 send result', { rowId: row.id, ok: res.ok, error: res.error ?? null });

      if (res.ok) {
        const { error } = await sb
          .from('course_waitlist')
          .update({ notified_at: new Date().toISOString(), claimed_at: null, last_error: null })
          .eq('id', row.id);
        nlog('7 marked notified', { rowId: row.id, error: error?.message ?? null });
        if (error) console.error('notified_at update failed', row.id, error.message);
        notified++;
      } else {
        failed++;
        const { error } = await sb
          .from('course_waitlist')
          .update({
            email_attempts: attempts,
            last_error: (res.error || 'unknown error').slice(0, 500),
            claimed_at: null,
          })
          .eq('id', row.id);
        nlog('7x marked failed (will retry)', { rowId: row.id, attempts, error: error?.message ?? null });
        if (error) console.error('failure update failed', row.id, error.message);
      }
    };

    // 2) Send with limited concurrency, a pause per slot, and a time budget.
    const worker = async () => {
      while (queue.length > 0) {
        if (Date.now() - startedAt > TIME_BUDGET_MS) {
          unstarted.push(...queue.splice(0).map((r) => r.id));
          return;
        }
        const row = queue.shift()!;
        await processRow(row);
        await sleep(PAUSE_MS);
      }
    };
    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, rows.length) }, worker));

    // Release claims we never started so the next run picks them up immediately.
    if (unstarted.length > 0) {
      const { error } = await sb.from('course_waitlist').update({ claimed_at: null }).in('id', unstarted);
      if (error) console.error('release unstarted failed', error.message);
    }

    // 3) Continue if anything is still claimable.
    const { count: remaining } = await countClaimable();
    let continued = false;
    if (remaining > 0 && triggerSecret && hop + 1 < MAX_HOPS) {
      continueInBackground(courseId, triggerSecret, hop + 1, batchSize);
      continued = true;
    }

    nlog('8 done', {
      claimed: rows.length,
      notified,
      failed,
      unstarted: unstarted.length,
      remaining,
      continued,
      elapsedMs: Date.now() - startedAt,
    });
    console.log(
      `notify-course-launch course=${courseId} hop=${hop} claimed=${rows.length} notified=${notified} failed=${failed} unstarted=${unstarted.length} remaining=${remaining} continued=${continued}`,
    );
    return json({
      success: true,
      course_id: courseId,
      hop,
      claimed: rows.length,
      notified,
      failed,
      unstarted: unstarted.length,
      remaining,
      continued,
      elapsed_ms: Date.now() - startedAt,
    });
  } catch (error) {
    nlog('9 UNHANDLED ERROR', { message: error instanceof Error ? error.message : String(error) });
    console.error('notify-course-launch error:', error);
    return json({ error: 'Internal server error' }, 500);
  }
});
