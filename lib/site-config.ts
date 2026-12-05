const DEFAULT_SITE_URL = 'https://reach-flow-nine.vercel.app';

function resolveSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return DEFAULT_SITE_URL;

  const candidate = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const parsed = new URL(candidate);
    if (
      (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') ||
      (!parsed.hostname.includes('.') && parsed.hostname !== 'localhost')
    ) {
      return DEFAULT_SITE_URL;
    }
    return parsed.origin;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

export const SITE_URL = resolveSiteUrl();
export const SITE_URL_OBJECT = new URL(SITE_URL);

export const SITE_NAME = 'ReachFlow CRM';
export const SITE_TAGLINE = 'Mobile Lead & One-Click WhatsApp Follow-Up CRM';
export const SITE_DESCRIPTION =
  'Manage leads, schedule follow-up reminders, and launch phone calls or WhatsApp chats in one click with ReachFlow CRM on mobile and desktop.';
