import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { SEO_PAGES } from '@/lib/seo-pages';
import { SITE_NAME, SITE_URL } from '@/lib/site-config';

export const metadata: Metadata = {
  title: 'CRM Guides, WhatsApp Playbooks & Industry Solutions',
  description:
    'Explore mobile CRM workflows, WhatsApp outreach playbooks, and lead follow-up guides designed to help small teams close deals faster with ReachFlow.',
  alternates: {
    canonical: '/crm',
  },
  openGraph: {
    title: 'CRM Guides & WhatsApp Playbooks | ReachFlow CRM',
    description:
      'Explore mobile CRM workflows, WhatsApp outreach playbooks, and lead follow-up guides designed for fast-moving teams.',
    url: `${SITE_URL}/crm`,
    type: 'website',
  },
};

export default function CrmDirectoryPage() {
  const collectionJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `${SITE_NAME} Guides & Solutions`,
    url: `${SITE_URL}/crm`,
    description:
      'Mobile CRM workflows, WhatsApp follow-up guides, and industry solutions powered by ReachFlow CRM.',
    hasPart: SEO_PAGES.map((p) => ({
      '@type': 'WebPage',
      name: p.metaTitle,
      url: `${SITE_URL}/crm/${p.slug}`,
      description: p.metaDescription,
    })),
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}
      />

      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <Link
            href="/"
            className="text-lg font-display font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            ReachFlow
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <Link href="/crm" className="text-slate-900 whitespace-nowrap shrink-0">
              Guides
            </Link>
            <Link href="/leads" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Leads
            </Link>
            <Link href="/followups" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Follow-Ups
            </Link>
            <Link href="/templates" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Templates
            </Link>
          </nav>

          <Link
            href="/"
            className="min-h-[40px] px-4 py-2 rounded-xl bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 transition-colors inline-flex items-center whitespace-nowrap shrink-0"
          >
            Open CRM
          </Link>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-14 space-y-10">
        <section className="max-w-2xl space-y-3">
          <p className="text-xs font-medium text-teal-700">ReachFlow Resource Hub</p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-[1.15]">
            Mobile CRM & One-Click WhatsApp Guides
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            Practical playbooks, follow-up frameworks, and ready-to-use WhatsApp scripts built for
            sales reps, freelancers, and growing businesses.
          </p>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-5" aria-label="CRM Solutions">
          {SEO_PAGES.map((page) => (
            <article
              key={page.slug}
              className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-5 hover:border-slate-300 transition-colors"
            >
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-medium text-teal-700">{page.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>Updated {page.updatedAt}</span>
                </div>
                <h2 className="text-lg font-bold text-slate-900 leading-snug">
                  <Link href={`/crm/${page.slug}`} className="hover:text-teal-700 transition-colors">
                    {page.h1}
                  </Link>
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">{page.metaDescription}</p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500 truncate max-w-[220px]">
                  {page.targetAudience}
                </span>
                <Link
                  href={`/crm/${page.slug}`}
                  className="text-sm font-semibold text-teal-700 hover:text-teal-800 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <span>Read guide</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </article>
          ))}
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} {SITE_NAME}</span>
          <div className="flex items-center gap-5">
            <Link href="/" className="hover:text-slate-900">
              Sign In / Create Account
            </Link>
            <Link href="/sitemap.xml" className="hover:text-slate-900">
              Sitemap
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
