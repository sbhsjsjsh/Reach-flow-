import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'WhatsApp Message Templates & Sales Scripts',
  description:
    'Create reusable WhatsApp outreach templates with dynamic lead placeholders and set your default one-click WhatsApp script in ReachFlow CRM.',
  alternates: {
    canonical: '/templates',
  },
};

export default function TemplatesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
