import { SEO_PAGES } from './seo-pages';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from './site-config';

export interface InventoryPageRow {
  index: number;
  path: string;
  fullUrl: string;
  section: 'Core App' | 'SEO Hub' | 'SEO Landing' | 'System';
  category: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  updatedAt: string;
  inSitemap: boolean;
}

export interface SiteInventoryResponse {
  projectName: string;
  siteUrl: string;
  totalPages: number;
  seoPagesCount: number;
  corePagesCount: number;
  systemRoutesCount: number;
  categories: string[];
  pages: InventoryPageRow[];
}

export function buildSiteInventory(): SiteInventoryResponse {
  const today = new Date().toISOString().slice(0, 10);

  const staticPages: Omit<InventoryPageRow, 'index'>[] = [
    {
      path: '/',
      fullUrl: `${SITE_URL}/`,
      section: 'Core App',
      category: 'Core App',
      metaTitle: 'ReachFlow CRM – Mobile Lead & WhatsApp Follow-Up CRM',
      metaDescription: SITE_DESCRIPTION,
      keywords: ['mobile CRM', 'WhatsApp CRM', 'lead follow-up tracker', 'one-click call CRM'],
      updatedAt: today,
      inSitemap: true,
    },
    {
      path: '/leads',
      fullUrl: `${SITE_URL}/leads`,
      section: 'Core App',
      category: 'Core App',
      metaTitle: 'Leads Pipeline & One-Click Outreach | ReachFlow CRM',
      metaDescription:
        'Search, filter, and manage every sales lead by stage and priority. Launch phone calls or WhatsApp messages in one click inside ReachFlow CRM.',
      keywords: ['leads pipeline', 'sales lead tracker', 'one-click whatsapp outreach'],
      updatedAt: today,
      inSitemap: true,
    },
    {
      path: '/leads/[id]',
      fullUrl: `${SITE_URL}/leads/[id]`,
      section: 'Core App',
      category: 'Core App',
      metaTitle: 'Lead Detail & Activity Timeline | ReachFlow CRM',
      metaDescription:
        'Dynamic lead profile view with contact details, stage switcher, custom WhatsApp script launcher, follow-ups, and chronological activity timeline.',
      keywords: ['lead detail', 'call log timeline', 'whatsapp activity log'],
      updatedAt: today,
      inSitemap: false,
    },
    {
      path: '/followups',
      fullUrl: `${SITE_URL}/followups`,
      section: 'Core App',
      category: 'Core App',
      metaTitle: 'Follow-Up Reminders & Daily Call Schedule | ReachFlow CRM',
      metaDescription:
        'Stay on top of overdue, today, and upcoming lead follow-ups. Reschedule in one tap and launch calls or WhatsApp directly from every task.',
      keywords: ['follow-up reminders', 'daily call schedule', 'overdue follow-ups'],
      updatedAt: today,
      inSitemap: true,
    },
    {
      path: '/templates',
      fullUrl: `${SITE_URL}/templates`,
      section: 'Core App',
      category: 'Core App',
      metaTitle: 'WhatsApp Message Templates & Sales Scripts | ReachFlow CRM',
      metaDescription:
        'Create reusable WhatsApp outreach templates with dynamic lead placeholders and set your default one-click WhatsApp script in ReachFlow CRM.',
      keywords: ['whatsapp templates', 'sales scripts', 'one-click whatsapp message'],
      updatedAt: today,
      inSitemap: true,
    },
    {
      path: '/crm',
      fullUrl: `${SITE_URL}/crm`,
      section: 'SEO Hub',
      category: 'SEO Hub',
      metaTitle: 'CRM Guides, WhatsApp Playbooks & Industry Solutions | ReachFlow CRM',
      metaDescription:
        'Explore mobile CRM workflows, WhatsApp outreach playbooks, and lead follow-up guides designed to help small teams close deals faster with ReachFlow.',
      keywords: ['crm guides', 'whatsapp playbooks', 'industry crm solutions'],
      updatedAt: today,
      inSitemap: true,
    },
    {
      path: '/sitemap.xml',
      fullUrl: `${SITE_URL}/sitemap.xml`,
      section: 'System',
      category: 'System',
      metaTitle: 'Dynamic XML Sitemap',
      metaDescription:
        'Auto-generated XML sitemap listing core routes and every programmatic /crm/[slug] SEO landing page for Google Search Console.',
      keywords: ['sitemap.xml', 'seo indexing'],
      updatedAt: today,
      inSitemap: false,
    },
    {
      path: '/robots.txt',
      fullUrl: `${SITE_URL}/robots.txt`,
      section: 'System',
      category: 'System',
      metaTitle: 'Robots Crawl Directives',
      metaDescription:
        'Search engine crawl policy allowing indexing across the site and declaring the dynamic XML sitemap URL.',
      keywords: ['robots.txt', 'search engine crawler'],
      updatedAt: today,
      inSitemap: false,
    },
  ];

  const dynamicSeoRows: Omit<InventoryPageRow, 'index'>[] = SEO_PAGES.map((page) => ({
    path: `/crm/${page.slug}`,
    fullUrl: `${SITE_URL}/crm/${page.slug}`,
    section: 'SEO Landing',
    category: page.category,
    metaTitle: `${page.metaTitle} | ${SITE_NAME}`,
    metaDescription: page.metaDescription,
    keywords: page.keywords,
    updatedAt: page.updatedAt,
    inSitemap: true,
  }));

  const combined = [...staticPages, ...dynamicSeoRows].map((row, i) => ({
    index: i + 1,
    ...row,
  }));

  const categories = Array.from(new Set(combined.map((p) => p.category)));

  return {
    projectName: SITE_NAME,
    siteUrl: SITE_URL,
    totalPages: combined.length,
    seoPagesCount: dynamicSeoRows.length,
    corePagesCount: staticPages.filter((p) => p.section === 'Core App' || p.section === 'SEO Hub')
      .length,
    systemRoutesCount: staticPages.filter((p) => p.section === 'System').length,
    categories,
    pages: combined,
  };
}
