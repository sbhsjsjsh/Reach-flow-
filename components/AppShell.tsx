'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  CalendarClock,
  FileText,
  Home,
  LogOut,
  Plus,
  Users,
} from 'lucide-react';
import { useCrm } from './CrmProvider';
import { AuthScreen } from './AuthScreen';
import { LeadFormSheet } from './LeadFormSheet';
import { FollowUpSheet } from './FollowUpSheet';
import { WhatsAppComposerSheet } from './WhatsAppComposerSheet';
import { getDueBucket } from '@/lib/contact-actions';

const NAV_ITEMS = [
  { href: '/', label: 'Today', icon: Home },
  { href: '/leads', label: 'Leads', icon: Users },
  { href: '/followups', label: 'Follow-Ups', icon: CalendarClock },
  { href: '/templates', label: 'Templates', icon: FileText },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, usernameLabel, authLoading, signOut, openAddLead, followUps } = useCrm();

  const dueCount = useMemo(() => {
    return followUps.filter((f) => {
      if (f.status !== 'pending') return false;
      const bucket = getDueBucket(f.dueAt);
      return bucket === 'overdue' || bucket === 'today';
    }).length;
  }, [followUps]);

  const pageTitle = useMemo(() => {
    if (pathname === '/') return 'Today';
    if (pathname === '/leads') return 'Leads';
    if (pathname.startsWith('/leads/')) return 'Lead Details';
    if (pathname === '/followups') return 'Follow-Ups';
    if (pathname === '/templates') return 'WhatsApp Templates';
    return 'ReachFlow';
  }, [pathname]);

  const isStandaloneRoute =
    pathname === '/crm' ||
    pathname.startsWith('/crm/') ||
    pathname === '/admin' ||
    pathname.startsWith('/admin/');

  if (isStandaloneRoute) {
    return <>{children}</>;
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="w-full max-w-sm space-y-3">
          <div className="h-6 w-32 bg-slate-200 rounded-md animate-pulse mx-auto" />
          <div className="h-4 w-52 bg-slate-200/80 rounded-md animate-pulse mx-auto" />
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        <div className="h-16 px-6 flex items-center border-b border-slate-200">
          <Link
            href="/"
            className="text-lg font-display font-bold tracking-tight text-slate-900 whitespace-nowrap"
          >
            ReachFlow
          </Link>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-teal-50 text-teal-800'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.href === '/followups' && dueCount > 0 && (
                  <span className="font-mono tabular-nums text-xs font-semibold text-amber-700">
                    {dueCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="min-w-0 px-2">
            <p className="text-xs font-semibold text-slate-900 truncate">
              @{usernameLabel}
            </p>
            <p className="text-xs text-slate-500 truncate">Signed in</p>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 flex items-center gap-2 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col lg:pl-60 min-w-0">
        {/* Top Header Bar (56px mobile, 64px desktop) */}
        <header className="sticky top-0 z-30 h-14 lg:h-16 bg-white/95 backdrop-blur-md border-b border-slate-200">
          <div className="h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <Link
                href="/"
                className="lg:hidden text-base font-display font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
              >
                ReachFlow
              </Link>
              <span className="hidden lg:inline text-base font-display font-semibold text-slate-900 truncate">
                {pageTitle}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={signOut}
                aria-label="Sign out"
                title="Sign out"
                className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={openAddLead}
                className="min-h-[40px] lg:min-h-[40px] px-3.5 sm:px-4 py-2 rounded-xl bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 active:scale-[0.98] transition-all inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>Add Lead</span>
              </button>
            </div>
          </div>
        </header>

        {/* Scrollable Workspace Content */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Tab Bar (64px) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-4 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-teal-700' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <span className="relative">
                  <Icon className="w-5 h-5" strokeWidth={active ? 2.25 : 1.75} />
                  {item.href === '/followups' && dueCount > 0 && (
                    <span className="absolute -top-1.5 -right-3 font-mono tabular-nums text-[10px] font-bold text-amber-700">
                      {dueCount > 9 ? '9+' : dueCount}
                    </span>
                  )}
                </span>
                <span className="text-[11px] font-medium tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Global Interactive Sheets */}
      <LeadFormSheet />
      <FollowUpSheet />
      <WhatsAppComposerSheet />
    </div>
  );
}
