import { SEO_PAGES_BATCH_1 } from './seo-pages-batch-1';
import { SEO_PAGES_BATCH_2 } from './seo-pages-batch-2';
import { SEO_PAGES_BATCH_3 } from './seo-pages-batch-3';

export interface SeoFaqItem {
  question: string;
  answer: string;
}

export interface SeoPageEntry {
  slug: string;
  metaTitle: string;
  metaDescription: string;
  h1: string;
  heroSummary: string;
  category: string;
  targetAudience: string;
  keywords: string[];
  updatedAt: string;
  painPoints: string[];
  benefits: Array<{ title: string; detail: string }>;
  workflowSteps: Array<{ step: string; detail: string }>;
  sampleWhatsAppScript: string;
  faqs: SeoFaqItem[];
}

/**
 * Central programmatic SEO registry.
 * Adding any new entry here automatically generates:
 *  - Public SSR page at /crm/[slug]
 *  - Dynamic meta title, meta description, canonical URL, OpenGraph & JSON-LD
 *  - Entry in /sitemap.xml
 *  - Internal link in the /crm directory hub
 */
const CORE_SEO_PAGES: SeoPageEntry[] = [
  {
    slug: 'mobile-crm-with-one-click-whatsapp',
    metaTitle: 'Mobile CRM with One-Click WhatsApp Calling & Follow-Ups',
    metaDescription:
      'Close leads faster from your phone with ReachFlow CRM. Launch one-click WhatsApp chats, direct calls, and follow-up reminders in seconds.',
    h1: 'Mobile CRM Built for One-Click WhatsApp and Phone Follow-Ups',
    heroSummary:
      'Stop copying phone numbers between spreadsheets and chat apps. ReachFlow keeps your leads, reminders, and pre-filled WhatsApp scripts inside one thumb-friendly mobile workspace.',
    category: 'Mobile CRM',
    targetAudience: 'Field sales reps, founders, and WhatsApp-first teams',
    keywords: [
      'mobile crm with whatsapp',
      'one click whatsapp crm',
      'whatsapp lead management app',
      'mobile lead tracker',
    ],
    updatedAt: '2026-12-04',
    painPoints: [
      'Copying and saving every new inquiry into phone contacts just to send one WhatsApp message.',
      'Forgetting warm leads because follow-up dates live inside scattered notes or chat threads.',
      'Heavy desktop CRM dashboards that feel slow and cramped on a 6-inch phone screen.',
    ],
    benefits: [
      {
        title: 'Instant WhatsApp Without Saving Contacts',
        detail:
          'Tap the WhatsApp button on any lead card or follow-up reminder to open a direct chat with your personalized message pre-filled automatically.',
      },
      {
        title: 'Direct One-Tap Calling & Auto-Logging',
        detail:
          'Start native mobile phone calls in a single tap while ReachFlow timestamps your last outreach and logs the interaction in the lead timeline.',
      },
      {
        title: 'Thumb-Zone Daily Queue',
        detail:
          'See overdue and due-today reminders first every morning so every hot prospect gets a timely response before deals go cold.',
      },
    ],
    workflowSteps: [
      {
        step: 'Capture the lead in 10 seconds',
        detail:
          'Save name, phone number, deal value, and pick a quick follow-up preset like In 2 hours or Tomorrow.',
      },
      {
        step: 'Set your default WhatsApp script once',
        detail:
          'Create reusable templates with {{firstName}} and {{company}} placeholders inside ReachFlow Templates.',
      },
      {
        step: 'Follow up in one tap from Today',
        detail:
          'Open the Today queue, tap Call or WhatsApp, mark the reminder complete, and advance the lead stage.',
      },
    ],
    sampleWhatsAppScript:
      'Hi {{firstName}}, thanks for getting in touch regarding {{company}}. Do you have 5 minutes today for a quick call so I can share the best options?',
    faqs: [
      {
        question: 'Does one-click WhatsApp work without saving the number to my phonebook?',
        answer:
          'Yes. ReachFlow launches the official WhatsApp chat link directly using the lead phone number, so you never clutter your personal contacts list.',
      },
      {
        question: 'Can I use ReachFlow CRM on both Android/iPhone and desktop?',
        answer:
          'Yes. Your leads, follow-ups, and templates sync in real time across mobile browsers and desktop screens under your private account.',
      },
      {
        question: 'Does it log when I call or message a lead?',
        answer:
          'Every time you tap Call or WhatsApp inside ReachFlow, the outreach timestamp updates automatically and an entry is saved to that lead timeline.',
      },
    ],
  },
  {
    slug: 'lead-follow-up-tracker-for-small-business',
    metaTitle: 'Simple Lead Follow-Up Tracker for Small Businesses',
    metaDescription:
      'Never lose a warm inquiry again. Track every lead stage, schedule overdue and daily follow-ups, and reach customers in one click with ReachFlow.',
    h1: 'A Simple Lead Follow-Up Tracker Designed for Small Businesses',
    heroSummary:
      'Most small businesses lose revenue not from a lack of inquiries, but from missed second and third follow-ups. ReachFlow turns messy inquiry lists into a clear daily call and WhatsApp schedule.',
    category: 'Lead Management',
    targetAudience: 'Small business owners, local agencies, and service providers',
    keywords: [
      'lead follow up tracker',
      'small business crm app',
      'simple lead management software',
      'daily follow up reminder app',
    ],
    updatedAt: '2026-12-04',
    painPoints: [
      'Inquiries arrive from WhatsApp, phone calls, and website forms with no single place to track who was answered.',
      'Missed follow-ups after sending a quote cause ready-to-buy customers to pick a faster competitor.',
      'Complex enterprise CRMs require hours of setup and paid seats you do not need.',
    ],
    benefits: [
      {
        title: 'Clear Overdue, Today & Upcoming Buckets',
        detail:
          'Open the Follow-Ups view to immediately separate overdue callbacks from today and upcoming reminders—with one-tap +1d and +3d rescheduling.',
      },
      {
        title: 'Clean 6-Stage Pipeline Visibility',
        detail:
          'Move leads cleanly from New to Contacted, Qualified, Proposal, Won, or Lost while tracking total open pipeline and won revenue.',
      },
      {
        title: 'Zero-Training Setup',
        detail:
          'Create an account with just a password in seconds and start adding leads immediately—no email or complex configuration required.',
      },
    ],
    workflowSteps: [
      {
        step: 'Log every new inquiry immediately',
        detail:
          'Record the customer source (WhatsApp, Website, Referral, Walk-In) and estimated deal value.',
      },
      {
        step: 'Attach a dated follow-up to every open deal',
        detail:
          'Pick Call, WhatsApp, Email, or Meeting and set a due time with quick presets.',
      },
      {
        step: 'Clear your daily queue every morning',
        detail:
          'Call or WhatsApp straight from each reminder row and check it off as soon as the touchpoint is complete.',
      },
    ],
    sampleWhatsAppScript:
      'Hi {{firstName}}, checking in on the {{dealValue}} estimate we shared for {{company}}. Let me know if you have any questions or would like to confirm next steps.',
    faqs: [
      {
        question: 'How does ReachFlow help prevent missed follow-ups?',
        answer:
          'Every pending reminder is sorted by due time with clear Overdue and Due Today indicators right on the Today dashboard and Follow-Ups tab.',
      },
      {
        question: 'Can I reschedule a follow-up quickly if a client asks to call tomorrow?',
        answer:
          'Yes. Tap +1d or +3d directly on any pending follow-up row to push the reminder forward in one click.',
      },
      {
        question: 'Is my customer list private to my account?',
        answer:
          'Yes. Every user unlocks their workspace with their private password, and database security rules strictly isolate each workspace to its owner.',
      },
    ],
  },
  {
    slug: 'whatsapp-crm-for-real-estate-agents',
    metaTitle: 'WhatsApp CRM for Real Estate Agents & Property Brokers',
    metaDescription:
      'Manage property buyers, site visit follow-ups, and one-click WhatsApp updates on the go with ReachFlow CRM for real estate agents.',
    h1: 'WhatsApp CRM for Real Estate Agents Who Sell From Their Phone',
    heroSummary:
      'Real estate brokers work in the field between site visits and client calls. ReachFlow lets you capture buyer leads in seconds, send instant WhatsApp updates, and follow up on every property inquiry.',
    category: 'Industry Solutions',
    targetAudience: 'Real estate agents, property consultants, and leasing brokers',
    keywords: [
      'whatsapp crm for real estate',
      'real estate lead follow up app',
      'mobile crm for property brokers',
      'real estate client tracker',
    ],
    updatedAt: '2026-12-04',
    painPoints: [
      'Portal and WhatsApp buyer inquiries pile up while you are out showing properties.',
      'Forgetting to follow up after a site visit costs high-commission closings.',
      'Typing the same property availability and site-visit confirmation messages over and over.',
    ],
    benefits: [
      {
        title: 'Site-Visit Follow-Up Reminders',
        detail:
          'Schedule post-visit callbacks or WhatsApp check-ins right after leaving a showing so high-intent buyers stay engaged.',
      },
      {
        title: 'Priority & Budget Tracking',
        detail:
          'Filter hot buyers by High priority, deal value, and stage (Qualified, Proposal, Won) right from your phone.',
      },
      {
        title: 'Reusable Property Outreach Scripts',
        detail:
          'Keep ready-to-send WhatsApp templates for first inquiry response, site visit confirmation, and offer follow-up.',
      },
    ],
    workflowSteps: [
      {
        step: 'Save buyer requirements on the spot',
        detail:
          'Enter buyer name, phone, preferred budget in Deal Value, and property notes.',
      },
      {
        step: 'Send instant WhatsApp introduction',
        detail:
          'Use your saved First Touch script to confirm requirements and propose viewing slots.',
      },
      {
        step: 'Log viewing feedback and next callback',
        detail:
          'Add a quick timeline note after each showing and schedule the follow-up decision call.',
      },
    ],
    sampleWhatsAppScript:
      'Hi {{firstName}}, great speaking with you today! I have shortlisted matching property options and would love to share details or lock in a viewing time that works for you.',
    faqs: [
      {
        question: 'Can real estate agents store separate calling and WhatsApp numbers?',
        answer:
          'Yes. Each lead supports both a primary phone number for one-click calling and an optional dedicated WhatsApp number.',
      },
      {
        question: 'Can I track buyer notes and viewing history per lead?',
        answer:
          'Yes. Every lead has a dedicated detail page with full contact notes and a chronological activity timeline for calls, WhatsApp messages, and custom notes.',
      },
    ],
  },
  {
    slug: 'simple-sales-crm-for-freelancers',
    metaTitle: 'Simple Sales CRM for Freelancers & Independent Consultants',
    metaDescription:
      'Track client inquiries, project proposals, and follow-up calls without complex spreadsheets using ReachFlow mobile CRM for freelancers.',
    h1: 'Simple Sales CRM for Freelancers, Consultants, and Solo Studios',
    heroSummary:
      'When you wear every hat, your CRM should take seconds—not hours. Track every client inquiry, proposal value, and WhatsApp check-in from one clean mobile-friendly workspace.',
    category: 'Freelancers & Solo',
    targetAudience: 'Freelancers, designers, developers, coaches, and solo consultants',
    keywords: [
      'simple crm for freelancers',
      'freelance client follow up tracker',
      'solo consultant crm',
      'proposal follow up crm',
    ],
    updatedAt: '2026-12-04',
    painPoints: [
      'Losing track of warm client inquiries while focused on active delivery work.',
      'Forgetting to follow up 3 days after sending a project proposal.',
      'Paying for bloated enterprise sales software built for 50-person call centers.',
    ],
    benefits: [
      {
        title: 'Proposal Value & Won Revenue Clarity',
        detail:
          'See active open pipeline and closed-won revenue at a glance on your Today overview.',
      },
      {
        title: 'Polite One-Click Proposal Follow-Ups',
        detail:
          'Save a friendly proposal check-in script that automatically fills in the client first name and quote amount.',
      },
      {
        title: 'Lightweight & Mobile Ready',
        detail:
          'Add a referral lead after a coffee chat or send a quick WhatsApp nudge right from your phone.',
      },
    ],
    workflowSteps: [
      {
        step: 'Capture referrals and inbound leads',
        detail:
          'Tag the lead source as Referral, Website, or Social Media and record the estimated project fee.',
      },
      {
        step: 'Move to Proposal and set a 3-day check-in',
        detail:
          'Update the stage to Proposal and schedule a WhatsApp follow-up so you never leave a quote hanging.',
      },
      {
        step: 'Close and review won revenue',
        detail:
          'Mark the project Won to keep your pipeline clean and see your closed revenue grow.',
      },
    ],
    sampleWhatsAppScript:
      'Hi {{firstName}}, hope your week is going smoothly! Just following up on the {{dealValue}} proposal for {{company}}—happy to hop on a quick call if you want to adjust scope or timeline.',
    faqs: [
      {
        question: 'Is ReachFlow suitable for solo freelancers with 20 to 500 leads?',
        answer:
          'Yes. ReachFlow is built specifically to stay fast, uncluttered, and easy to manage for solo founders, freelancers, and lean sales teams.',
      },
      {
        question: 'Can I customize multiple WhatsApp templates for different stages?',
        answer:
          'Yes. Create unlimited templates for First Touch, Follow-Up, Proposal, Check-In, and Closing, and pick any script before launching WhatsApp.',
      },
    ],
  },
];

export const SEO_PAGES: SeoPageEntry[] = [
  ...CORE_SEO_PAGES,
  ...SEO_PAGES_BATCH_1,
  ...SEO_PAGES_BATCH_2,
  ...SEO_PAGES_BATCH_3,
];

export function getSeoPageBySlug(slug: string): SeoPageEntry | undefined {
  return SEO_PAGES.find((page) => page.slug === slug);
}

export function getRelatedSeoPages(currentSlug: string, limit = 3): SeoPageEntry[] {
  const currentIndex = SEO_PAGES.findIndex((page) => page.slug === currentSlug);
  const others = SEO_PAGES.filter((page) => page.slug !== currentSlug);
  if (currentIndex <= 0 || others.length <= limit) {
    return others.slice(0, limit);
  }
  const rotated = [...others.slice(currentIndex % others.length), ...others.slice(0, currentIndex % others.length)];
  return rotated.slice(0, limit);
}
