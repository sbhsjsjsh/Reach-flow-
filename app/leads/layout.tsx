import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Leads Pipeline & One-Click Outreach',
  description:
    'Search, filter, and manage every sales lead by stage and priority. Launch phone calls or WhatsApp messages in one click inside ReachFlow CRM.',
  alternates: {
    canonical: '/leads',
  },
};

export default function LeadsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
