import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { CrmProvider } from '@/components/CrmProvider';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { AppShell } from '@/components/AppShell';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'ReachFlow CRM — Mobile Leads, Follow-Ups & One-Click WhatsApp',
  description:
    'Mobile-friendly CRM to manage leads, track follow-ups, and launch calls or WhatsApp messages in one click.',
  openGraph: {
    title: 'ReachFlow CRM',
    description:
      'Mobile-friendly CRM to manage leads, track follow-ups, and launch calls or WhatsApp messages in one click.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ReachFlow CRM',
    description:
      'Mobile-friendly CRM to manage leads, track follow-ups, and launch calls or WhatsApp messages in one click.',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
  themeColor: '#F8FAFC',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body
        className="font-sans bg-slate-50 text-slate-900 antialiased selection:bg-teal-100 selection:text-teal-900"
        suppressHydrationWarning
      >
        <ErrorBoundary>
          <CrmProvider>
            <AppShell>{children}</AppShell>
          </CrmProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
