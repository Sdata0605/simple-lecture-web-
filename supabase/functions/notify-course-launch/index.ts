// Admin-triggered: tells everyone on a course's "Notify me" waitlist that the
// course is now live (one email + one SMS each), then stamps notified_at.
//
// POST { course_id: string, dry_run?: boolean, limit?: number }
// Authorization: Bearer <admin user JWT>
//
// Re-runnable: only rows with notified_at IS NULL are processed, so calling it
// again resumes where a previous (partial or limited) run stopped.

import { corsHeaders } from '../_shared/cors.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { sendEmail, sendSms, cleanIndianPhone } from '../_shared/notifySenders.ts';

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const SITE_URL = (Deno.env.get('PUBLIC_SITE_URL') || 'https://simplelecture.com').replace(/\/+$/, '');

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const sb = createClient(supabaseUrl, supabaseServiceKey);

  // Admin check, same as ai-teacher / ai-teacher-index.
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const { data: u } = await sb.auth.getUser(token);
  if (!u?.user) return json({ error: 'Sign in as an admin.' }, 401);
  const { data: isAdmin } = await sb.rpc('has_role', { _user_id: u.user.id, _role: 'admin' });
  if (!isAdmin) return json({ error: 'Admins only' }, 403);

  try {
    const body = await req.json().catch(() => ({}));
    const courseId: string | undefined = body?.course_id;
    const dryRun = body?.dry_run === true;
    const limit = Math.min(Math.max(Number(body?.limit) || 500, 1), 1000);
    if (!courseId) return json({ error: 'course_id is required' }, 400);

    const { data: course, error: courseErr } = await sb
      .from('courses')
      .select('id, name, slug, is_active, is_coming_soon')
      .eq('id', courseId)
      .maybeSingle();
    if (courseErr) return json({ error: courseErr.message }, 500);
    if (!course) return json({ error: 'Course not found' }, 404);
    if (course.is_coming_soon || course.is_active === false) {
      return json({ error: 'Course is not live yet (still Coming Soon or inactive). Launch it first.' }, 409);
    }

    const { data: rows, error: rowsErr } = await sb
      .from('course_waitlist')
      .select('id, user_id, email, phone')
      .eq('course_id', courseId)
      .is('notified_at', null)
      .order('created_at', { ascending: true })
      .limit(limit);
    if (rowsErr) return json({ error: rowsErr.message }, 500);
    if (!rows || rows.length === 0) return json({ success: true, course_id: courseId, pending: 0, notified: 0 });

    const userIds = [...new Set(rows.map((r) => r.user_id))];
    const { data: profiles } = await sb
      .from('profiles')
      .select('id, full_name, email, phone_number')
      .in('id', userIds);
    const profileById = new Map((profiles ?? []).map((p) => [p.id, p]));

    if (dryRun) {
      return json({ success: true, dry_run: true, course_id: courseId, pending: rows.length });
    }

    const courseName = course.name as string;
    const courseUrl = `${SITE_URL}/course/${course.slug}/`;
    const smsTemplateId = Deno.env.get('NETTYFISH_COURSE_LAUNCH_TEMPLATE_ID') || '';

    let notified = 0;
    const failures: Array<{ id: string; email?: string; sms?: string }> = [];

    for (const row of rows) {
      const profile = profileById.get(row.user_id);
      const name = (profile?.full_name || 'Student').trim();
      const email = (row.email || profile?.email || '').trim();
      const phone = cleanIndianPhone(row.phone || profile?.phone_number);

      let emailRes: { ok: boolean; error?: string } = { ok: false, error: 'No email on file' };
      if (email) {
        emailRes = await sendEmail(
          email,
          `${courseName} is now live on SimpleLecture`,
          `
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
          `,
        );
      }

      let smsRes: { ok: boolean; error?: string } = { ok: false, error: 'No phone on file' };
      if (phone) {
        // Must match the DLT template registered as NETTYFISH_COURSE_LAUNCH_TEMPLATE_ID.
        const smsText = `Hello ${name}, ${courseName} is now live on Simple Lecture. Enroll here: ${courseUrl}`;
        smsRes = await sendSms(phone, smsText, smsTemplateId);
      }

      if (emailRes.ok || smsRes.ok) {
        const { error: updErr } = await sb
          .from('course_waitlist')
          .update({ notified_at: new Date().toISOString() })
          .eq('id', row.id);
        if (updErr) console.error('notified_at update failed', row.id, updErr.message);
        else notified++;
      }
      if (!emailRes.ok || !smsRes.ok) {
        failures.push({
          id: row.id,
          ...(emailRes.ok ? {} : { email: emailRes.error }),
          ...(smsRes.ok ? {} : { sms: smsRes.error }),
        });
      }
    }

    console.log(`notify-course-launch course=${courseId} processed=${rows.length} notified=${notified}`);
    return json({
      success: true,
      course_id: courseId,
      processed: rows.length,
      notified,
      // Rows where neither channel worked keep notified_at NULL and are retried next run.
      partial_or_failed: failures,
    });
  } catch (error) {
    console.error('notify-course-launch error:', error);
    return json({ error: 'Internal server error' }, 500);
  }
});
