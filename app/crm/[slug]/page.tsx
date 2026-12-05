import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, CheckCircle2, MessageCircle } from 'lucide-react';
import {
  SEO_PAGES,
  getRelatedSeoPages,
  getSeoPageBySlug,
} from '@/lib/seo-pages';
import { SITE_NAME, SITE_URL } from '@/lib/site-config';

export function generateStaticParams() {
  return SEO_PAGES.map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = getSeoPageBySlug(slug);
  if (!page) {
    return {
      title: 'Guide Not Found',
      robots: { index: false, follow: false },
    };
  }

  const canonicalUrl = `${SITE_URL}/crm/${page.slug}`;

  return {
    title: page.metaTitle,
    description: page.metaDescription,
    keywords: page.keywords,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: 'article',
      url: canonicalUrl,
      siteName: SITE_NAME,
      title: page.metaTitle,
      description: page.metaDescription,
      modifiedTime: page.updatedAt,
    },
    twitter: {
      card: 'summary_large_image',
      title: page.metaTitle,
      description: page.metaDescription,
    },
  };
}

export default async function SeoSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = getSeoPageBySlug(slug);

  if (!page) {
    notFound();
  }

  const relatedPages = getRelatedSeoPages(page.slug, 3);
  const canonicalUrl = `${SITE_URL}/crm/${page.slug}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        name: SITE_NAME,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'All',
        url: canonicalUrl,
        description: page.metaDescription,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: SITE_URL,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'CRM Guides',
            item: `${SITE_URL}/crm`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: page.h1,
            item: canonicalUrl,
          },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: page.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      },
    ],
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <Link
            href="/"
            className="text-lg font-display font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            ReachFlow
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <Link href="/crm" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              All Guides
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
            Start Free
          </Link>
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-5 sm:px-8 py-8 sm:py-12 space-y-10">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-500">
          <Link href="/crm" className="inline-flex items-center gap-1 hover:text-slate-900">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>All CRM Guides</span>
          </Link>
          <span aria-hidden="true">/</span>
          <span>{page.category}</span>
        </nav>

        {/* Hero Section */}
        <section className="space-y-5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-medium text-teal-700">{page.category}</span>
            <span aria-hidden="true">·</span>
            <span>For {page.targetAudience}</span>
            <span aria-hidden="true">·</span>
            <span>Updated {page.updatedAt}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12]">
            {page.h1}
          </h1>

          <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
            {page.heroSummary}
          </p>

          <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <Link
              href="/"
              className="min-h-[48px] px-6 py-3 rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <span>Create Your Free ReachFlow Account</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/crm"
              className="min-h-[48px] px-5 py-3 rounded-xl border border-slate-200 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors inline-flex items-center justify-center whitespace-nowrap"
            >
              Browse More Workflows
            </Link>
          </div>
        </section>

        {/* Pain Points & Benefits Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Why leads slip through the cracks</h2>
            <ul className="space-y-3 text-sm text-slate-600 leading-relaxed">
              {page.painPoints.map((point, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-slate-400 mt-0.5 shrink-0">
                    0{idx + 1}.
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">How ReachFlow CRM solves it</h2>
            <div className="divide-y divide-slate-100">
              {page.benefits.map((benefit, idx) => (
                <div key={idx} className={idx === 0 ? 'pb-4' : 'py-4 last:pb-0'}>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-4 h-4 text-teal-700 mt-1 shrink-0" />
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">{benefit.title}</h3>
                      <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                        {benefit.detail}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3-Step Workflow */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-900">
            Simple 3-Step Daily Workflow
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {page.workflowSteps.map((item, idx) => (
              <div
                key={idx}
                className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2"
              >
                <p className="font-mono text-xs font-semibold text-teal-700">
                  0{idx + 1}.
                </p>
                <h3 className="text-base font-semibold text-slate-900">{item.step}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Ready-to-Use WhatsApp Template */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-emerald-800">
            <MessageCircle className="w-4 h-4 shrink-0" />
            <h2 className="text-base font-bold text-slate-900">
              Ready-to-Use One-Click WhatsApp Script
            </h2>
          </div>
          <p className="text-sm text-slate-700 bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-4 leading-relaxed">
            {page.sampleWhatsAppScript}
          </p>
          <p className="text-xs text-slate-500">
            Save this script in ReachFlow Templates to automatically replace{' '}
            <span className="font-mono text-slate-700">{'{{firstName}}'}</span>,{' '}
            <span className="font-mono text-slate-700">{'{{company}}'}</span>, and{' '}
            <span className="font-mono text-slate-700">{'{{dealValue}}'}</span> on every lead.
          </p>
        </section>

        {/* Frequently Asked Questions */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-900">Frequently Asked Questions</h2>
          <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
            {page.faqs.map((faq, idx) => (
              <div key={idx} className="p-5 sm:p-6 space-y-1.5">
                <h3 className="text-base font-semibold text-slate-900">{faq.question}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Related Guides (Internal Linking for SEO) */}
        {relatedPages.length > 0 && (
          <section className="space-y-4 pt-2">
            <h2 className="text-xl font-bold text-slate-900">Related ReachFlow CRM Guides</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {relatedPages.map((rel) => (
                <Link
                  key={rel.slug}
                  href={`/crm/${rel.slug}`}
                  className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2 hover:border-teal-600 transition-colors block"
                >
                  <p className="text-xs font-medium text-teal-700">{rel.category}</p>
                  <p className="text-sm font-semibold text-slate-900 leading-snug">
                    {rel.metaTitle}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} {SITE_NAME}</span>
          <div className="flex items-center gap-5">
            <Link href="/" className="hover:text-slate-900">
              Open ReachFlow CRM
            </Link>
            <Link href="/crm" className="hover:text-slate-900">
              All CRM Guides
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
