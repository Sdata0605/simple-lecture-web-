// Shared email + SMS senders for non-OTP notifications.
//
// These use exactly the same providers and settings as the OTP functions:
//   - Email: nodemailer over SMTP (SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS),
//     from "SimpleLecture" <notifications@simplelecture.com>  (see send-email-otp)
//   - SMS:   Nettyfish retail SMS gateway (NETTYFISH_USER / NETTYFISH_PASSWORD /
//     NETTYFISH_SENDER_ID, PEID 1701176984341440636, route 4, Trans)  (see send-phone-otp)
// No new provider is introduced. Indian DLT rules require every SMS body to match
// a registered template, so callers pass the template id for their message.

import nodemailer from 'npm:nodemailer@6.9.10';

export type SendResult = { ok: true } | { ok: false; error: string };

const NETTYFISH_PEID = '1701176984341440636';

let cachedTransport: ReturnType<typeof nodemailer.createTransport> | null = null;

function getTransport() {
  if (cachedTransport) return cachedTransport;
  const smtpHost = Deno.env.get('SMTP_HOST');
  const smtpPort = parseInt(Deno.env.get('SMTP_PORT') || '465');
  const smtpUser = Deno.env.get('SMTP_USER');
  const smtpPass = Deno.env.get('SMTP_PASS');
  if (!smtpHost || !smtpUser || !smtpPass) return null;
  cachedTransport = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    auth: { user: smtpUser, pass: smtpPass },
  });
  return cachedTransport;
}

export async function sendEmail(to: string, subject: string, html: string): Promise<SendResult> {
  const transporter = getTransport();
  if (!transporter) return { ok: false, error: 'SMTP credentials not configured' };
  try {
    await transporter.sendMail({
      from: '"SimpleLecture" <notifications@simplelecture.com>',
      to,
      subject,
      html,
    });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

/** Returns the 10-digit Indian mobile number, or null if it isn't one. */
export function cleanIndianPhone(phone: string | null | undefined): string | null {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits.length === 10 ? digits : null;
}

export async function sendSms(phone: string, text: string, dltTemplateId: string): Promise<SendResult> {
  const cleanPhone = cleanIndianPhone(phone);
  if (!cleanPhone) return { ok: false, error: 'Invalid phone number' };

  const nfUser = Deno.env.get('NETTYFISH_USER');
  const nfPassword = Deno.env.get('NETTYFISH_PASSWORD');
  const nfSenderId = Deno.env.get('NETTYFISH_SENDER_ID');
  if (!nfUser || !nfPassword || !nfSenderId) return { ok: false, error: 'SMS gateway not configured' };
  if (!dltTemplateId) return { ok: false, error: 'SMS DLT template id not configured' };

  const smsUrl = new URL('http://retailsms.nettyfish.com/api/mt/SendSMS');
  smsUrl.searchParams.set('user', nfUser);
  smsUrl.searchParams.set('password', nfPassword);
  smsUrl.searchParams.set('senderid', nfSenderId);
  smsUrl.searchParams.set('channel', 'Trans');
  smsUrl.searchParams.set('DCS', '0');
  smsUrl.searchParams.set('flashsms', '0');
  smsUrl.searchParams.set('number', `91${cleanPhone}`);
  smsUrl.searchParams.set('text', text);
  smsUrl.searchParams.set('route', '4');
  smsUrl.searchParams.set('peid', NETTYFISH_PEID);
  smsUrl.searchParams.set('DLT_TE_ID', dltTemplateId);

  try {
    const res = await fetch(smsUrl.toString());
    const body = await res.text();
    // Same success rules as send-phone-otp.
    try {
      const parsed = JSON.parse(body);
      if (parsed.ErrorCode && parsed.ErrorCode !== '0' && parsed.ErrorCode !== '000') {
        return { ok: false, error: `SMS gateway error: ${parsed.ErrorMessage} (code: ${parsed.ErrorCode})` };
      }
    } catch {
      if (!body.toLowerCase().includes('success')) {
        return { ok: false, error: `Unexpected SMS gateway response: ${body.slice(0, 200)}` };
      }
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}
