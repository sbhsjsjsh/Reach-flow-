import { FIELD_LIMITS, Lead, MessageTemplate } from './types';

/**
 * Sanitizes a user-entered phone string so it strictly matches firestore.rules
 * PHONE_PATTERN: ^[0-9+()\-\s]{3,32}$
 */
export function sanitizePhoneInput(raw: string): string {
  return raw
    .replace(/\./g, '-')
    .replace(/[^0-9+()\-\s]/g, '')
    .trim()
    .slice(0, FIELD_LIMITS.PHONE_MAX);
}

/**
 * Extracts digits only for WhatsApp wa.me links (strips +, spaces, dashes, parens).
 */
export function getWhatsAppDigits(phone: string, whatsappPhone?: string): string {
  const target = (whatsappPhone && whatsappPhone.trim()) || phone;
  return target.replace(/[^0-9]/g, '');
}

/**
 * Builds a one-click tel: URI for direct mobile & desktop calling.
 */
export function buildTelHref(phone: string): string {
  const cleaned = phone.replace(/[^0-9+]/g, '');
  return `tel:${cleaned}`;
}

/**
 * Interpolates {{name}}, {{firstName}}, {{company}}, and {{dealValue}} in a WhatsApp message.
 */
export function interpolateTemplate(
  body: string,
  lead: Pick<Lead, 'name' | 'company' | 'dealValue'> | { name: string; company?: string; dealValue?: number }
): string {
  const firstName = lead.name.trim().split(/\s+/)[0] || lead.name;
  const company = lead.company?.trim() || 'your team';
  const dealVal =
    typeof lead.dealValue === 'number' && lead.dealValue > 0
      ? formatCurrency(lead.dealValue)
      : 'our quote';

  return body
    .replace(/\{\{\s*name\s*\}\}/gi, lead.name.trim())
    .replace(/\{\{\s*firstName\s*\}\}/gi, firstName)
    .replace(/\{\{\s*company\s*\}\}/gi, company)
    .replace(/\{\{\s*dealValue\s*\}\}/gi, dealVal);
}

/**
 * Builds a one-click https://wa.me/{digits}?text={encoded} URI.
 */
export function buildWhatsAppHref(phone: string, message?: string, whatsappPhone?: string): string {
  const digits = getWhatsAppDigits(phone, whatsappPhone);
  const base = `https://wa.me/${digits}`;
  if (message && message.trim().length > 0) {
    return `${base}?text=${encodeURIComponent(message.trim())}`;
  }
  return base;
}

/**
 * Returns the default template body or a polite default greeting for one-click WhatsApp.
 */
export function getDefaultWhatsAppMessage(
  lead: Pick<Lead, 'name' | 'company' | 'dealValue'> | { name: string; company?: string; dealValue?: number },
  templates: MessageTemplate[]
): string {
  const defaultTemplate = templates.find((t) => t.isDefault) || templates[0];
  if (defaultTemplate) {
    return interpolateTemplate(defaultTemplate.body, lead);
  }
  const firstName = lead.name.trim().split(/\s+/)[0] || 'there';
  return `Hi ${firstName}, following up regarding our conversation. Let me know a good time to connect!`;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export type DueBucket = 'overdue' | 'today' | 'upcoming' | 'none';

export function getDueBucket(isoDate: string | undefined | null): DueBucket {
  if (!isoDate) return 'none';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return 'none';

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfTomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

  if (d < startOfToday) return 'overdue';
  if (d < startOfTomorrow) {
    return d < now ? 'overdue' : 'today';
  }
  return 'upcoming';
}

export function formatDueLabel(isoDate: string | undefined | null): string {
  if (!isoDate) return 'No follow-up';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return 'No follow-up';

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfTomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const startOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);

  const timeStr = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  if (d >= startOfToday && d < startOfTomorrow) {
    return `Today, ${timeStr}`;
  }
  if (d >= startOfTomorrow && d < new Date(startOfTomorrow.getTime() + 86400000)) {
    return `Tomorrow, ${timeStr}`;
  }
  if (d >= startOfYesterday && d < startOfToday) {
    return `Yesterday, ${timeStr}`;
  }
  const dateStr = d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  return `${dateStr}, ${timeStr}`;
}

export function formatRelativeTime(isoOrDate: string | Date | undefined | null): string {
  if (!isoOrDate) return 'Never';
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(d.getTime())) return 'Never';

  const diffMs = Date.now() - d.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function toLocalDateTimeInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
