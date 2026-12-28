import crypto from 'node:crypto';
import type { Booking, CustomerInquiry, NotificationLog } from '../src/shared/types.ts';
import type { DatabaseState } from './store.ts';

function cleanPhone(raw: string): string {
  return raw.replace(/[^\d]/g, '');
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function isWhatsAppConfigured(): boolean {
  return Boolean(
    process.env.WHATSAPP_ACCESS_TOKEN?.trim() &&
      process.env.WHATSAPP_PHONE_NUMBER_ID?.trim()
  );
}

export function isEmailConfigured(): boolean {
  return Boolean(
    process.env.RESEND_API_KEY?.trim() &&
      process.env.RESEND_FROM_EMAIL?.trim()
  );
}

async function sendWhatsAppMessage(
  toNumber: string,
  textBody: string
): Promise<{ status: NotificationLog['status']; errorMessage: string | null }> {
  const token = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();

  if (!token || !phoneId) {
    return {
      status: 'awaiting_config',
      errorMessage:
        'WhatsApp Cloud API credentials are not configured (WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID).',
    };
  }

  const digits = cleanPhone(toNumber);
  if (digits.length < 8) {
    return {
      status: 'failed',
      errorMessage: 'Recipient WhatsApp phone number is missing or invalid.',
    };
  }

  try {
    const res = await fetch(`https://graph.facebook.com/v20.0/${encodeURIComponent(phoneId)}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: digits,
        type: 'text',
        text: { body: textBody },
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return {
        status: 'failed',
        errorMessage: `WhatsApp API returned HTTP ${res.status}: ${errText.slice(0, 200)}`,
      };
    }

    return { status: 'sent', errorMessage: null };
  } catch (err) {
    return {
      status: 'failed',
      errorMessage: err instanceof Error ? err.message : 'Network error sending WhatsApp message.',
    };
  }
}

async function sendEmailMessage(
  toEmail: string,
  subject: string,
  htmlBody: string
): Promise<{ status: NotificationLog['status']; errorMessage: string | null }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM_EMAIL?.trim();

  if (!apiKey || !from) {
    return {
      status: 'awaiting_config',
      errorMessage: 'Resend email credentials are not configured (RESEND_API_KEY, RESEND_FROM_EMAIL).',
    };
  }

  if (!toEmail || !toEmail.includes('@')) {
    return {
      status: 'failed',
      errorMessage: 'Recipient email address is missing or invalid.',
    };
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [toEmail],
        subject,
        html: htmlBody,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return {
        status: 'failed',
        errorMessage: `Resend API returned HTTP ${res.status}: ${errText.slice(0, 200)}`,
      };
    }

    return { status: 'sent', errorMessage: null };
  } catch (err) {
    return {
      status: 'failed',
      errorMessage: err instanceof Error ? err.message : 'Network error sending email.',
    };
  }
}

function buildBrandedEmail(businessName: string, title: string, lines: string[], reference?: string): string {
  const listHtml = lines.map((line) => `<p style="margin:6px 0;color:#24344D;font-size:14px;">${escapeHtml(line)}</p>`).join('');
  return `
  <div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;border:1px solid #E2E8F0;border-radius:12px;overflow:hidden;background:#FFFFFF;">
    <div style="background:#081B36;padding:24px 28px;color:#FFFFFF;">
      <div style="font-size:18px;font-weight:700;letter-spacing:-0.01em;">${escapeHtml(businessName)}</div>
      <div style="font-size:13px;color:#F2B94B;margin-top:4px;">${escapeHtml(title)}</div>
    </div>
    <div style="padding:24px 28px;">
      ${listHtml}
      ${
        reference
          ? `<div style="margin-top:18px;padding:12px 16px;background:#F6F8FC;border:1px solid #E2E8F0;border-radius:8px;font-family:monospace;font-size:13px;color:#081B36;">Reference: ${escapeHtml(reference)}</div>`
          : ''
      }
    </div>
    <div style="padding:14px 28px;background:#F8FAFC;border-top:1px solid #E2E8F0;font-size:12px;color:#64748B;">
      Sent automatically by ${escapeHtml(businessName)}.
    </div>
  </div>`;
}

function pushLog(
  state: DatabaseState,
  entry: Omit<NotificationLog, 'id' | 'createdAt'>
): NotificationLog {
  const log: NotificationLog = {
    ...entry,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  state.notificationLogs.unshift(log);
  if (state.notificationLogs.length > 300) {
    state.notificationLogs = state.notificationLogs.slice(0, 300);
  }
  return log;
}

function getOwnerNotificationEmail(state: DatabaseState): string {
  const fromEnv = process.env.OWNER_NOTIFICATION_EMAIL?.trim();
  if (fromEnv) return fromEnv;
  if (state.adminEmail && state.adminEmail.includes('@')) return state.adminEmail.trim();
  if (state.owner?.email && state.owner.email.includes('@')) return state.owner.email.trim();
  const bizEmail = state.published.business.email?.trim();
  if (bizEmail && !state.published.business.emailIsPlaceholder && bizEmail.includes('@')) return bizEmail;
  return '';
}

export async function dispatchNewBookingNotifications(
  state: DatabaseState,
  booking: Booking
): Promise<void> {
  const businessName = state.published.business.name;
  const ownerWa = process.env.OWNER_WHATSAPP_NUMBER?.trim() || state.published.business.whatsapp;
  const ownerEmail = getOwnerNotificationEmail(state);

  const ownerWaText = [
    `New Booking — ${businessName}`,
    `Reference: ${booking.reference}`,
    `Client: ${booking.customerName}`,
    `Phone: ${booking.phone}`,
    `Service: ${booking.serviceName}`,
    booking.propertyTitle ? `Property: ${booking.propertyTitle}` : null,
    `Date: ${booking.date} at ${booking.time}`,
  ]
    .filter(Boolean)
    .join('\n');

  const waResult = await sendWhatsAppMessage(ownerWa, ownerWaText);
  pushLog(state, {
    channel: 'whatsapp',
    recipient: ownerWa || 'Owner WhatsApp (not set)',
    eventType: 'booking_created_owner',
    subject: `New booking ${booking.reference}`,
    bodyPreview: ownerWaText,
    relatedReference: booking.reference,
    status: waResult.status,
    errorMessage: waResult.errorMessage,
  });

  const ownerEmailRes = await sendEmailMessage(
    ownerEmail,
    `New Booking Request: ${booking.reference} — ${booking.customerName}`,
    buildBrandedEmail(
      businessName,
      'New Appointment Request',
      [
        `Client: ${booking.customerName}`,
        `Phone: ${booking.phone}`,
        `Email: ${booking.email}`,
        `Service: ${booking.serviceName}`,
        booking.propertyTitle ? `Property: ${booking.propertyTitle}` : '',
        `Preferred Slot: ${booking.date} at ${booking.time}`,
        booking.message ? `Message: ${booking.message}` : '',
      ].filter(Boolean),
      booking.reference
    )
  );
  pushLog(state, {
    channel: 'email',
    recipient: ownerEmail || 'Owner Email (not set)',
    eventType: 'booking_created_owner',
    subject: `New Booking Request: ${booking.reference}`,
    bodyPreview: `${booking.customerName} requested ${booking.serviceName} on ${booking.date} at ${booking.time}.`,
    relatedReference: booking.reference,
    status: ownerEmailRes.status,
    errorMessage: ownerEmailRes.errorMessage,
  });

  const custEmailRes = await sendEmailMessage(
    booking.email,
    `Booking Request Received — ${businessName} (${booking.reference})`,
    buildBrandedEmail(
      businessName,
      'We Received Your Appointment Request',
      [
        `Dear ${booking.customerName},`,
        `Thank you for scheduling with ${businessName}. Your request is currently pending confirmation.`,
        `Service: ${booking.serviceName}`,
        booking.propertyTitle ? `Property: ${booking.propertyTitle}` : '',
        `Date & Time: ${booking.date} at ${booking.time}`,
      ].filter(Boolean),
      booking.reference
    )
  );
  pushLog(state, {
    channel: 'email',
    recipient: booking.email,
    eventType: 'booking_received_customer',
    subject: `Booking Request Received (${booking.reference})`,
    bodyPreview: `Confirmation email for ${booking.customerName} (${booking.date} ${booking.time}).`,
    relatedReference: booking.reference,
    status: custEmailRes.status,
    errorMessage: custEmailRes.errorMessage,
  });
}

export async function dispatchBookingStatusNotifications(
  state: DatabaseState,
  booking: Booking
): Promise<void> {
  const businessName = state.published.business.name;
  const labelMap: Record<Booking['status'], string> = {
    pending: 'Pending Review',
    approved: 'Approved & Confirmed',
    rejected: 'Unavailable / Declined',
    cancelled: 'Cancelled',
    completed: 'Completed',
  };
  const label = labelMap[booking.status];

  const emailRes = await sendEmailMessage(
    booking.email,
    `Booking Update: ${label} — ${booking.reference}`,
    buildBrandedEmail(
      businessName,
      `Appointment Status: ${label}`,
      [
        `Dear ${booking.customerName},`,
        `Your booking for ${booking.serviceName} on ${booking.date} at ${booking.time} has been updated to: ${label}.`,
        booking.ownerNotes ? `Note from our team: ${booking.ownerNotes}` : '',
      ].filter(Boolean),
      booking.reference
    )
  );
  pushLog(state, {
    channel: 'email',
    recipient: booking.email,
    eventType: `booking_${booking.status}_customer`,
    subject: `Booking Update: ${label} (${booking.reference})`,
    bodyPreview: `Status updated to ${label} for ${booking.customerName}.`,
    relatedReference: booking.reference,
    status: emailRes.status,
    errorMessage: emailRes.errorMessage,
  });

  if (booking.status === 'approved' || booking.status === 'rejected' || booking.status === 'cancelled') {
    const waText = `${businessName} — Your appointment (${booking.reference}) on ${booking.date} at ${booking.time} is now: ${label}.`;
    const waRes = await sendWhatsAppMessage(booking.phone, waText);
    pushLog(state, {
      channel: 'whatsapp',
      recipient: booking.phone,
      eventType: `booking_${booking.status}_customer`,
      subject: `WhatsApp ${label} (${booking.reference})`,
      bodyPreview: waText,
      relatedReference: booking.reference,
      status: waRes.status,
      errorMessage: waRes.errorMessage,
    });
  }
}

export async function dispatchNewInquiryNotification(
  state: DatabaseState,
  inquiry: CustomerInquiry
): Promise<void> {
  const businessName = state.published.business.name;
  const ownerEmail = getOwnerNotificationEmail(state);

  const res = await sendEmailMessage(
    ownerEmail,
    `New Website Inquiry: ${inquiry.subject}`,
    buildBrandedEmail(businessName, 'New Customer Inquiry', [
      `From: ${inquiry.name}`,
      `Email: ${inquiry.email}`,
      inquiry.phone ? `Phone: ${inquiry.phone}` : '',
      `Subject: ${inquiry.subject}`,
      `Message: ${inquiry.message}`,
    ].filter(Boolean))
  );
  pushLog(state, {
    channel: 'email',
    recipient: ownerEmail || 'Owner Email (not set)',
    eventType: 'inquiry_created_owner',
    subject: `New Website Inquiry: ${inquiry.subject}`,
    bodyPreview: `${inquiry.name}: ${inquiry.message.slice(0, 140)}`,
    relatedReference: null,
    status: res.status,
    errorMessage: res.errorMessage,
  });
}

export async function retryNotification(log: NotificationLog): Promise<{ status: NotificationLog['status']; errorMessage: string | null }> {
  if (log.channel === 'whatsapp') {
    return sendWhatsAppMessage(log.recipient, log.bodyPreview);
  }
  return sendEmailMessage(log.recipient, log.subject, `<p>${escapeHtml(log.bodyPreview)}</p>`);
}
