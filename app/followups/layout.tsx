import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Follow-Up Reminders & Daily Call Schedule',
  description:
    'Stay on top of overdue, today, and upcoming lead follow-ups. Reschedule in one tap and launch calls or WhatsApp directly from every task.',
  alternates: {
    canonical: '/followups',
  },
};

export default function FollowUpsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
