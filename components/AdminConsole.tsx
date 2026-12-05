'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileCode2,
  Globe,
  KeyRound,
  Lock,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { InventoryPageRow, SiteInventoryResponse } from '@/lib/site-inventory';

type AdminGateState = 'loading' | 'setup' | 'locked' | 'unlocked';

function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value);
  if (str.includes('"') || str.includes(',') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function getCharHealthColor(length: number, min: number, max: number): string {
  if (length >= min && length <= max) return 'text-teal-700';
  if (length > max) return 'text-amber-700';
  return 'text-slate-500';
}

export function AdminConsole() {
  const [gateState, setGateState] = useState<AdminGateState>('loading');
  const [authSource, setAuthSource] = useState<'env' | 'bootstrap' | 'unconfigured'>('unconfigured');
  const [token, setToken] = useState<string | null>(null);
  const [inventory, setInventory] = useState<SiteInventoryResponse | null>(null);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const fetchInventory = useCallback(async (authToken: string) => {
    const res = await fetch('/api/admin/inventory', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
      cache: 'no-store',
    });

    if (res.status === 401) {
      setToken(null);
      setInventory(null);
      setGateState('locked');
      setErrorMessage('Session expired. Please enter the admin password again.');
      return false;
    }

    if (!res.ok) {
      throw new Error('Could not load page inventory.');
    }

    const data = (await res.json()) as SiteInventoryResponse;
    setInventory(data);
    setGateState('unlocked');
    return true;
  }, []);

  useEffect(() => {
    let active = true;

    async function checkStatus() {
      try {
        const res = await fetch('/api/admin/status', { cache: 'no-store' });
        if (!res.ok) {
          throw new Error('Unable to check admin status.');
        }
        const data = (await res.json()) as {
          configured: boolean;
          source: 'env' | 'bootstrap' | 'unconfigured';
        };
        if (!active) return;
        setAuthSource(data.source);
        setGateState(data.configured ? 'locked' : 'setup');
      } catch {
        if (!active) return;
        setErrorMessage('Unable to connect to the server. Please reload the page.');
        setGateState('locked');
      }
    }

    checkStatus();
    return () => {
      active = false;
    };
  }, []);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!password.trim()) {
      setErrorMessage('Enter the admin password to continue.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      const payload = (await res.json()) as { token?: string; error?: string };

      if (!res.ok || !payload.token) {
        if (res.status === 409) {
          setGateState('setup');
        }
        setErrorMessage(payload.error || 'Incorrect admin password.');
        return;
      }

      setToken(payload.token);
      setPassword('');
      await fetchInventory(payload.token);
    } catch {
      setErrorMessage('Unable to verify password right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleInitialSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (password.trim().length < 6) {
      setErrorMessage('Choose an admin password with at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      const payload = (await res.json()) as { token?: string; error?: string };

      if (!res.ok || !payload.token) {
        if (res.status === 403) {
          setGateState('locked');
        }
        setErrorMessage(payload.error || 'Could not configure admin password.');
        return;
      }

      setAuthSource('bootstrap');
      setToken(payload.token);
      setPassword('');
      setConfirmPassword('');
      await fetchInventory(payload.token);
    } catch {
      setErrorMessage('Unable to complete setup right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRefresh = async () => {
    if (!token || refreshing) return;
    setRefreshing(true);
    setErrorMessage(null);
    try {
      await fetchInventory(token);
    } catch {
      setErrorMessage('Failed to refresh page inventory.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleLock = () => {
    setToken(null);
    setInventory(null);
    setPassword('');
    setConfirmPassword('');
    setErrorMessage(null);
    setSearchQuery('');
    setSelectedCategory('All');
    setGateState('locked');
  };

  const handleCopyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1800);
    } catch {
      setErrorMessage('Clipboard access was blocked by the browser.');
    }
  };

  const filteredPages = useMemo<InventoryPageRow[]>(() => {
    if (!inventory) return [];
    const q = searchQuery.trim().toLowerCase();

    return inventory.pages.filter((page) => {
      if (selectedCategory !== 'All' && page.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        page.path.toLowerCase().includes(q) ||
        page.fullUrl.toLowerCase().includes(q) ||
        page.metaTitle.toLowerCase().includes(q) ||
        page.metaDescription.toLowerCase().includes(q) ||
        page.category.toLowerCase().includes(q) ||
        page.section.toLowerCase().includes(q) ||
        page.keywords.some((kw) => kw.toLowerCase().includes(q))
      );
    });
  }, [inventory, searchQuery, selectedCategory]);

  const handleCopyFilteredUrls = async () => {
    if (filteredPages.length === 0) return;
    const allUrls = filteredPages.map((p) => p.fullUrl).join('\n');
    await handleCopyText(allUrls, 'all-urls');
  };

  const handleExportCsv = () => {
    if (filteredPages.length === 0) return;

    const headers = [
      '#',
      'Path',
      'Full URL',
      'Section',
      'Category',
      'In Sitemap',
      'Meta Title',
      'Title Chars',
      'Meta Description',
      'Description Chars',
      'Updated At',
    ];

    const rows = filteredPages.map((page) => [
      page.index,
      page.path,
      page.fullUrl,
      page.section,
      page.category,
      page.inSitemap ? 'Yes' : 'No',
      page.metaTitle,
      page.metaTitle.length,
      page.metaDescription,
      page.metaDescription.length,
      page.updatedAt,
    ]);

    const csvContent = [headers, ...rows]
      .map((line) => line.map(escapeCsvCell).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `reachflow-pages-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Loading state
  if (gateState === 'loading') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="w-full max-w-sm space-y-3 text-center">
          <div className="h-6 w-40 bg-slate-200 rounded-md animate-pulse mx-auto" />
          <div className="h-4 w-56 bg-slate-200/80 rounded-md animate-pulse mx-auto" />
        </div>
      </div>
    );
  }

  // Password Gate (Initial Setup or Locked)
  if (gateState === 'setup' || gateState === 'locked') {
    const isSetup = gateState === 'setup';

    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-between px-4 py-8 sm:px-6">
        <div className="max-w-md w-full mx-auto">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors min-h-[44px]"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Back to ReachFlow</span>
          </Link>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="w-full max-w-md mx-auto my-auto bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm"
        >
          <div className="flex items-center gap-3 mb-5">
            <div className="w-11 h-11 rounded-xl bg-teal-50 border border-teal-200/80 flex items-center justify-center text-teal-700 shrink-0">
              {isSetup ? <KeyRound className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </div>
            <div>
              <h1 className="text-xl font-display font-bold tracking-tight text-slate-900">
                {isSetup ? 'Set Admin Password' : 'Admin Access'}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                ReachFlow Project &amp; SEO Page Inventory
              </p>
            </div>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed mb-6">
            {isSetup
              ? 'Enter the password you want to use to lock /admin in this preview session. For permanent production use, also save it as ADMIN_PASSCODE in your environment secrets.'
              : 'Enter the admin password to view all live project routes, page links, meta titles, and meta descriptions in full view.'}
          </p>

          <form onSubmit={isSetup ? handleInitialSetup : handleUnlock} className="space-y-4">
            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5"
              >
                {isSetup ? 'New Admin Password' : 'Admin Password'}
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={isSetup ? 'new-password' : 'current-password'}
                  placeholder="Enter admin password"
                  required
                  className="w-full min-h-[44px] pl-3.5 pr-11 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-500 hover:text-slate-800 rounded-lg cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {isSetup && (
              <div>
                <label
                  htmlFor="admin-password-confirm"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5"
                >
                  Confirm Password
                </label>
                <input
                  id="admin-password-confirm"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  placeholder="Re-enter admin password"
                  required
                  className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700 transition-colors"
                />
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5"
              >
                {errorMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 active:scale-[0.99] disabled:opacity-60 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>
                {submitting
                  ? 'Verifying...'
                  : isSetup
                  ? 'Set Password & Open Admin'
                  : 'Unlock Admin Panel'}
              </span>
            </button>
          </form>
        </motion.div>

        <div className="max-w-md w-full mx-auto text-center pt-6">
          <p className="text-xs text-slate-400">
            Protected administrative view · Hidden from search engine indexing
          </p>
        </div>
      </div>
    );
  }

  // Unlocked Admin Console
  const categories = ['All', ...(inventory?.categories ?? [])];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Sticky Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors shrink-0"
              aria-label="Back to ReachFlow CRM"
              title="Back to ReachFlow CRM"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-display font-bold tracking-tight text-slate-900 truncate">
                {inventory?.projectName ?? 'ReachFlow CRM'} — Admin Directory
              </h1>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                <a
                  href={inventory?.siteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-teal-700 hover:underline font-medium"
                >
                  <Globe className="w-3.5 h-3.5 shrink-0" />
                  <span>{inventory?.siteUrl}</span>
                </a>
                <span aria-hidden="true">·</span>
                <span>Auto-synced with live sitemap &amp; slug registry</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors inline-flex items-center gap-1.5"
            >
              <FileCode2 className="w-4 h-4 text-slate-500 shrink-0" />
              <span>sitemap.xml</span>
            </a>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 text-slate-500 shrink-0 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={handleLock}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-medium hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>Lock</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {errorMessage && (
          <div
            role="alert"
            className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3"
          >
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="text-rose-600 hover:text-rose-900 p-1 cursor-pointer"
              aria-label="Dismiss error"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Project Details & KPI Summary Strip */}
        <section
          aria-label="Project summary"
          className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
        >
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-slate-200">
            <div className="p-4 sm:p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Total Website Routes
              </p>
              <p className="mt-1.5 text-2xl sm:text-3xl font-display font-bold font-mono tabular-nums text-slate-900">
                {inventory?.totalPages ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-500">All live routes tracked automatically</p>
            </div>

            <div className="p-4 sm:p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                SEO Slug Pages
              </p>
              <p className="mt-1.5 text-2xl sm:text-3xl font-display font-bold font-mono tabular-nums text-teal-700">
                {inventory?.seoPagesCount ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-500">Programmatic /crm/[slug] pages</p>
            </div>

            <div className="p-4 sm:p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Core App &amp; Hub
              </p>
              <p className="mt-1.5 text-2xl sm:text-3xl font-display font-bold font-mono tabular-nums text-slate-900">
                {inventory?.corePagesCount ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-500">CRM workspace &amp; /crm hub</p>
            </div>

            <div className="p-4 sm:p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                SEO System Files
              </p>
              <p className="mt-1.5 text-2xl sm:text-3xl font-display font-bold font-mono tabular-nums text-slate-900">
                {inventory?.systemRoutesCount ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-500">sitemap.xml &amp; robots.txt</p>
            </div>
          </div>

          <div className="border-t border-slate-200 bg-slate-50/70 px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>
                <strong className="font-semibold text-slate-900">Project:</strong>{' '}
                {inventory?.projectName}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <strong className="font-semibold text-slate-900">Stack:</strong> Next.js App Router
                + Firebase Firestore
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <strong className="font-semibold text-slate-900">Auth Mode:</strong>{' '}
                {authSource === 'env' ? 'Environment Secret' : 'Session Password'}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Link href="/crm" className="text-teal-700 font-medium hover:underline">
                Open /crm Hub
              </Link>
              <span aria-hidden="true">·</span>
              <a
                href="/robots.txt"
                target="_blank"
                rel="noopener noreferrer"
                className="text-teal-700 font-medium hover:underline"
              >
                Open robots.txt
              </a>
            </div>
          </div>
        </section>

        {/* Search, Category Filter & Actions */}
        <section className="space-y-3" aria-label="Filter and export controls">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-xl">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by page link, slug, meta title, description, or keyword..."
                aria-label="Search pages"
                className="w-full min-h-[44px] pl-10 pr-10 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyFilteredUrls}
                disabled={filteredPages.length === 0}
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {copiedKey === 'all-urls' ? (
                  <>
                    <Check className="w-4 h-4 text-teal-700 shrink-0" />
                    <span className="text-teal-700">Copied {filteredPages.length} URLs</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-slate-500 shrink-0" />
                    <span>Copy All URLs ({filteredPages.length})</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                disabled={filteredPages.length === 0}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          {/* Scrollable Category Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat;
              const count =
                cat === 'All'
                  ? inventory?.pages.length ?? 0
                  : inventory?.pages.filter((p) => p.category === cat).length ?? 0;

              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                    isSelected
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span>{cat}</span>
                  <span
                    className={`ml-1.5 font-mono tabular-nums text-xs ${
                      isSelected ? 'text-slate-300' : 'text-slate-400'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Results Count Line */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <p>
            Showing{' '}
            <strong className="font-mono tabular-nums font-semibold text-slate-900">
              {filteredPages.length}
            </strong>{' '}
            of{' '}
            <strong className="font-mono tabular-nums font-semibold text-slate-900">
              {inventory?.totalPages ?? 0}
            </strong>{' '}
            pages in full view
          </p>
          <p>Meta title target: 45–65 chars · Meta description target: 120–160 chars</p>
        </div>

        {/* Full-View Desktop Table (md+) */}
        <section
          aria-label="Website pages inventory table"
          className="hidden md:block bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs"
        >
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left align-top">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 divide-x divide-slate-200">
                  <th
                    scope="col"
                    className="w-14 px-3.5 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-600 text-center"
                  >
                    #
                  </th>
                  <th
                    scope="col"
                    className="w-[26%] px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-600"
                  >
                    Page Link &amp; Route
                  </th>
                  <th
                    scope="col"
                    className="w-[14%] px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-600"
                  >
                    Category &amp; Status
                  </th>
                  <th
                    scope="col"
                    className="w-[24%] px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-600"
                  >
                    Meta Title (Full View)
                  </th>
                  <th
                    scope="col"
                    className="w-[32%] px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-600"
                  >
                    Meta Description (Full View)
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200">
                {filteredPages.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-sm text-slate-500">
                      No pages matched your search or selected category.
                    </td>
                  </tr>
                ) : (
                  filteredPages.map((page) => {
                    const isDynamicPlaceholder = page.path.includes('[');
                    const rowCopyKey = `url-${page.index}`;

                    return (
                      <tr
                        key={page.path}
                        className="divide-x divide-slate-200/80 hover:bg-slate-50/70 transition-colors"
                      >
                        {/* Row Number */}
                        <td className="px-3.5 py-4 text-center font-mono tabular-nums text-xs font-semibold text-slate-500">
                          {page.index}
                        </td>

                        {/* Page Link & Full URL */}
                        <td className="px-4 py-4 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            {isDynamicPlaceholder ? (
                              <span className="font-mono text-sm font-semibold text-slate-900 break-all">
                                {page.path}
                              </span>
                            ) : (
                              <Link
                                href={page.path}
                                className="font-mono text-sm font-semibold text-teal-800 hover:text-teal-600 hover:underline break-all"
                              >
                                {page.path}
                              </Link>
                            )}
                          </div>

                          <p className="text-xs font-mono text-slate-500 break-all leading-relaxed">
                            {page.fullUrl}
                          </p>

                          <div className="flex flex-wrap items-center gap-3 pt-0.5 text-xs">
                            <button
                              type="button"
                              onClick={() => handleCopyText(page.fullUrl, rowCopyKey)}
                              className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-teal-700 transition-colors cursor-pointer"
                            >
                              {copiedKey === rowCopyKey ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-teal-700" />
                                  <span className="text-teal-700">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>Copy URL</span>
                                </>
                              )}
                            </button>

                            {!isDynamicPlaceholder && (
                              <>
                                <span className="text-slate-300" aria-hidden="true">
                                  ·
                                </span>
                                <a
                                  href={page.path}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-medium text-teal-700 hover:underline"
                                >
                                  <span>Open Page</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              </>
                            )}
                          </div>
                        </td>

                        {/* Category & Sitemap */}
                        <td className="px-4 py-4 space-y-1.5 text-xs">
                          <p className="font-semibold text-slate-900">{page.category}</p>
                          <p className="text-slate-500">{page.section}</p>
                          <p className="text-slate-500">
                            <span
                              className={
                                page.inSitemap ? 'text-teal-700 font-medium' : 'text-slate-500'
                              }
                            >
                              {page.inSitemap ? 'In Sitemap' : 'Not in Sitemap'}
                            </span>
                            <span className="mx-1.5" aria-hidden="true">
                              ·
                            </span>
                            <span className="font-mono tabular-nums">{page.updatedAt}</span>
                          </p>
                        </td>

                        {/* Meta Title (Full View) */}
                        <td className="px-4 py-4 space-y-1.5">
                          <p className="text-sm font-medium text-slate-900 leading-relaxed whitespace-normal break-words">
                            {page.metaTitle}
                          </p>
                          <p
                            className={`text-xs font-mono tabular-nums ${getCharHealthColor(
                              page.metaTitle.length,
                              45,
                              65
                            )}`}
                          >
                            {page.metaTitle.length} chars
                          </p>
                        </td>

                        {/* Meta Description (Full View) */}
                        <td className="px-4 py-4 space-y-1.5">
                          <p className="text-sm text-slate-700 leading-relaxed whitespace-normal break-words">
                            {page.metaDescription}
                          </p>
                          <p
                            className={`text-xs font-mono tabular-nums ${getCharHealthColor(
                              page.metaDescription.length,
                              120,
                              160
                            )}`}
                          >
                            {page.metaDescription.length} chars
                          </p>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Full-View Mobile Ledger (< md) */}
        <section
          aria-label="Website pages inventory mobile list"
          className="md:hidden bg-white border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-200"
        >
          {filteredPages.length === 0 ? (
            <div className="px-5 py-12 text-center text-sm text-slate-500">
              No pages matched your search or selected category.
            </div>
          ) : (
            filteredPages.map((page) => {
              const isDynamicPlaceholder = page.path.includes('[');
              const rowCopyKey = `mobile-url-${page.index}`;

              return (
                <article key={page.path} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                        <span className="font-mono tabular-nums font-bold text-slate-900">
                          #{page.index}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-slate-700">{page.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className={page.inSitemap ? 'text-teal-700 font-medium' : ''}>
                          {page.inSitemap ? 'In Sitemap' : 'System'}
                        </span>
                      </div>

                      {isDynamicPlaceholder ? (
                        <p className="font-mono text-sm font-semibold text-slate-900 break-all">
                          {page.path}
                        </p>
                      ) : (
                        <Link
                          href={page.path}
                          className="block font-mono text-sm font-semibold text-teal-800 hover:underline break-all"
                        >
                          {page.path}
                        </Link>
                      )}
                      <p className="text-xs font-mono text-slate-500 break-all">{page.fullUrl}</p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 space-y-2.5">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <span>Meta Title</span>
                        <span
                          className={`font-mono tabular-nums normal-case ${getCharHealthColor(
                            page.metaTitle.length,
                            45,
                            65
                          )}`}
                        >
                          {page.metaTitle.length} chars
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-medium text-slate-900 leading-relaxed break-words">
                        {page.metaTitle}
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <span>Meta Description</span>
                        <span
                          className={`font-mono tabular-nums normal-case ${getCharHealthColor(
                            page.metaDescription.length,
                            120,
                            160
                          )}`}
                        >
                          {page.metaDescription.length} chars
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-700 leading-relaxed break-words">
                        {page.metaDescription}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyText(page.fullUrl, rowCopyKey)}
                      className="flex-1 min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:bg-slate-100 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {copiedKey === rowCopyKey ? (
                        <>
                          <Check className="w-4 h-4 text-teal-700" />
                          <span className="text-teal-700">Copied URL</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4 text-slate-500" />
                          <span>Copy URL</span>
                        </>
                      )}
                    </button>

                    {!isDynamicPlaceholder && (
                      <a
                        href={page.path}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 inline-flex items-center justify-center gap-1.5"
                      >
                        <span>Open Page</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </section>
      </main>
    </div>
  );
}
