'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarClock,
  Check,
  Clock,
  ExternalLink,
  FileSpreadsheet,
  Plus,
  RefreshCw,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { useCrm } from '@/components/CrmProvider';
import { QuickOutreachButtons } from '@/components/QuickOutreachButtons';
import { GoogleSignInButton } from '@/components/GoogleSheetsModal';
import {
  formatCurrency,
  formatDueLabel,
  formatRelativeTime,
  getDueBucket,
} from '@/lib/contact-actions';
import { FollowUp } from '@/lib/types';

export default function TodayPage() {
  const {
    leads,
    followUps,
    dataLoading,
    googleConnected,
    sheetInfo,
    sheetSyncing,
    connectGoogle,
    openSheetModal,
    refreshFromSheet,
    markFollowUpComplete,
    snoozeFollowUp,
    openAddLead,
    openScheduleFollowUp,
    loadStarterData,
    seeding,
    showToast,
  } = useCrm();

  const [busyFollowUpId, setBusyFollowUpId] = useState<string | null>(null);
  const [connectingGoogle, setConnectingGoogle] = useState(false);

  const leadsById = useMemo(() => {
    const map = new Map<string, (typeof leads)[number]>();
    for (const l of leads) map.set(l.id, l);
    return map;
  }, [leads]);

  const metrics = useMemo(() => {
    const activeLeads = leads.filter((l) => l.stage !== 'Won' && l.stage !== 'Lost');
    const wonLeads = leads.filter((l) => l.stage === 'Won');
    const pipelineValue = activeLeads.reduce((sum, l) => sum + (l.dealValue || 0), 0);
    const wonValue = wonLeads.reduce((sum, l) => sum + (l.dealValue || 0), 0);

    const openFollowUps = followUps.filter((f) => f.status === 'pending');
    const dueNow = openFollowUps.filter((f) => {
      const b = getDueBucket(f.dueAt);
      return b === 'overdue' || b === 'today';
    });
    const overdueCount = openFollowUps.filter((f) => getDueBucket(f.dueAt) === 'overdue').length;

    return {
      activeCount: activeLeads.length,
      totalCount: leads.length,
      dueNowCount: dueNow.length,
      overdueCount,
      pipelineValue,
      wonCount: wonLeads.length,
      wonValue,
    };
  }, [leads, followUps]);

  const priorityQueue = useMemo(() => {
    return followUps
      .filter((f) => f.status === 'pending')
      .slice(0, 8);
  }, [followUps]);

  const recentLeads = useMemo(() => {
    return leads
      .filter((l) => l.stage !== 'Lost')
      .slice(0, 6);
  }, [leads]);

  const handleMarkDone = async (fup: FollowUp) => {
    if (busyFollowUpId) return;
    setBusyFollowUpId(fup.id);
    try {
      const done = await markFollowUpComplete(fup);
      if (done) {
        showToast(`Completed follow-up for ${fup.leadName}`, 'success');
      }
    } catch {
      showToast('Could not complete follow-up', 'error');
    } finally {
      setBusyFollowUpId(null);
    }
  };

  const handleSnoozeOneDay = async (fup: FollowUp) => {
    if (busyFollowUpId) return;
    setBusyFollowUpId(fup.id);
    try {
      const next = new Date();
      next.setDate(next.getDate() + 1);
      next.setHours(10, 0, 0, 0);
      const updated = await snoozeFollowUp(fup.id, fup.leadId, next.toISOString());
      if (updated) {
        showToast(`Moved "${fup.title}" to tomorrow 10:00 AM`);
      }
    } catch {
      showToast('Could not reschedule follow-up', 'error');
    } finally {
      setBusyFollowUpId(null);
    }
  };

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  if (dataLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-56 bg-slate-200 rounded-lg animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-white border border-slate-200 rounded-2xl animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-72 bg-white border border-slate-200 rounded-2xl animate-pulse" />
          <div className="lg:col-span-5 h-72 bg-white border border-slate-200 rounded-2xl animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Hero Strip */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">{todayFormatted}</p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1">
            Daily Outreach Focus
          </h1>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => openScheduleFollowUp(null)}
            disabled={leads.length === 0}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 disabled:opacity-50 transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <CalendarClock className="w-4 h-4 text-teal-700 shrink-0" />
            <span>Schedule Follow-Up</span>
          </button>
        </div>
      </div>

      {/* Google Sheets Live Storage Strip */}
      <section
        aria-label="Google Sheets connection"
        className="bg-white border border-slate-200 rounded-2xl p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 truncate">
              {googleConnected && sheetInfo
                ? `Synced with "${sheetInfo.name}"`
                : 'Store all leads directly in Google Sheets'}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {googleConnected && sheetInfo
                ? 'Every lead, follow-up, template, and timeline note syncs to your spreadsheet tabs.'
                : 'Connect Google Sheets to auto-create or pick a spreadsheet for live CRM storage.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!googleConnected ? (
            <GoogleSignInButton
              loading={connectingGoogle}
              onClick={async () => {
                setConnectingGoogle(true);
                try {
                  const ok = await connectGoogle();
                  if (ok && !sheetInfo) openSheetModal();
                } finally {
                  setConnectingGoogle(false);
                }
              }}
            />
          ) : !sheetInfo ? (
            <button
              type="button"
              onClick={openSheetModal}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              Choose / Create Sheet
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={sheetSyncing}
                onClick={refreshFromSheet}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${sheetSyncing ? 'animate-spin' : ''}`} />
                <span>Refresh Sheet</span>
              </button>
              <a
                href={sheetInfo.url}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs sm:text-sm font-medium hover:bg-emerald-800 inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <span>Open Sheet</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </>
          )}
        </div>
      </section>

      {/* Empty Workspace Onboarding */}
      {leads.length === 0 ? (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 text-center max-w-2xl mx-auto space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center mx-auto">
            <UserPlus className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-slate-900">Your CRM workspace is ready</h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
              Add your first lead to start tracking follow-ups and launching calls or WhatsApp
              chats in one click, or load a sample pipeline to explore right away.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={openAddLead}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Add First Lead</span>
            </button>
            <button
              type="button"
              onClick={loadStarterData}
              disabled={seeding}
              className="min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4 text-teal-700" />
              <span>{seeding ? 'Loading Sample Data...' : 'Load Sample Leads'}</span>
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* 4-Column KPI Summary Strip */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4" aria-label="Pipeline metrics">
            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
              <p className="text-xs font-medium text-slate-500">Due & Overdue</p>
              <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
                {metrics.dueNowCount}
              </p>
              <p className="text-xs mt-1 text-slate-500">
                {metrics.overdueCount > 0 ? (
                  <span className="text-red-700 font-medium">{metrics.overdueCount} overdue</span>
                ) : (
                  'All caught up'
                )}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
              <p className="text-xs font-medium text-slate-500">Active Leads</p>
              <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
                {metrics.activeCount}
              </p>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">
                {metrics.totalCount} total contacts
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
              <p className="text-xs font-medium text-slate-500">Open Pipeline</p>
              <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900 mt-1.5 truncate">
                {formatCurrency(metrics.pipelineValue)}
              </p>
              <p className="text-xs text-slate-500 mt-1">In active stages</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
              <p className="text-xs font-medium text-slate-500">Won Revenue</p>
              <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-emerald-700 mt-1.5 truncate">
                {formatCurrency(metrics.wonValue)}
              </p>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">
                {metrics.wonCount} closed won
              </p>
            </div>
          </section>

          {/* 2-Column Main Workspace */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Follow-Up Queue */}
            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Next Follow-Ups</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Tap Call or WhatsApp directly, then check off when done.
                  </p>
                </div>
                <Link
                  href="/followups"
                  className="text-xs font-medium text-teal-700 hover:text-teal-800 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <span>View all</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {priorityQueue.length === 0 ? (
                <div className="p-8 text-center space-y-3">
                  <p className="text-sm font-medium text-slate-900">No pending follow-ups</p>
                  <p className="text-xs text-slate-500">
                    Schedule a reminder to keep every warm conversation moving.
                  </p>
                  <button
                    type="button"
                    onClick={() => openScheduleFollowUp(null)}
                    className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    Schedule Follow-Up
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {priorityQueue.map((fup) => {
                    const bucket = getDueBucket(fup.dueAt);
                    const matchedLead = leadsById.get(fup.leadId);
                    const outreachLead = matchedLead || {
                      id: fup.leadId,
                      name: fup.leadName,
                      phone: fup.leadPhone,
                      whatsappPhone: '',
                      company: '',
                      dealValue: 0,
                      stage: 'Contacted' as const,
                    };

                    return (
                      <div key={fup.id} className="p-4 sm:px-5 space-y-3 hover:bg-slate-50/70 transition-colors">
                        <div className="flex items-start gap-3">
                          <button
                            type="button"
                            disabled={busyFollowUpId === fup.id}
                            onClick={() => handleMarkDone(fup)}
                            aria-label={`Mark "${fup.title}" complete`}
                            className="mt-0.5 min-h-[44px] min-w-[44px] -ml-2 -my-2 flex items-center justify-center group cursor-pointer shrink-0"
                          >
                            <span className="w-5 h-5 rounded-md border-2 border-slate-300 group-hover:border-teal-600 group-hover:bg-teal-50 flex items-center justify-center transition-colors">
                              <Check className="w-3 h-3 text-transparent group-hover:text-teal-700" />
                            </span>
                          </button>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-baseline justify-between gap-2">
                              <p className="text-sm font-semibold text-slate-900 truncate">
                                {fup.title}
                              </p>
                              <button
                                type="button"
                                disabled={busyFollowUpId === fup.id}
                                onClick={() => handleSnoozeOneDay(fup)}
                                title="Reschedule to tomorrow 10:00 AM"
                                className="text-xs font-medium text-slate-500 hover:text-slate-900 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <Clock className="w-3 h-3" />
                                <span>+1d</span>
                              </button>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs mt-1">
                              <Link
                                href={`/leads/${fup.leadId}`}
                                className="font-medium text-teal-800 hover:underline"
                              >
                                {fup.leadName}
                              </Link>
                              <span className="text-slate-300" aria-hidden="true">·</span>
                              <span className="text-slate-500">{fup.channel}</span>
                              <span className="text-slate-300" aria-hidden="true">·</span>
                              <span
                                className={`font-mono tabular-nums ${
                                  bucket === 'overdue'
                                    ? 'text-red-700 font-semibold'
                                    : bucket === 'today'
                                      ? 'text-amber-700 font-medium'
                                      : 'text-slate-500'
                                }`}
                              >
                                {bucket === 'overdue' ? 'Overdue · ' : ''}
                                {formatDueLabel(fup.dueAt)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="pl-0 sm:pl-8 flex items-center justify-between gap-3">
                          <span className="hidden sm:inline text-xs font-mono text-slate-500 truncate">
                            {fup.leadPhone}
                          </span>
                          <QuickOutreachButtons
                            lead={outreachLead}
                            fullLead={matchedLead}
                            showComposerTrigger={Boolean(matchedLead)}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Recent & Active Leads */}
            <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Recent Leads</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    One-click outreach from your active pipeline.
                  </p>
                </div>
                <Link
                  href="/leads"
                  className="text-xs font-medium text-teal-700 hover:text-teal-800 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <span>All leads</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="divide-y divide-slate-100">
                {recentLeads.map((lead) => (
                  <div
                    key={lead.id}
                    className="p-4 sm:px-5 flex flex-col gap-3 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <Link href={`/leads/${lead.id}`} className="min-w-0 flex-1 group">
                        <p className="text-sm font-semibold text-slate-900 group-hover:text-teal-700 transition-colors truncate">
                          {lead.name}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 mt-0.5">
                          {lead.company && <span className="truncate max-w-[160px]">{lead.company}</span>}
                          {lead.company && <span aria-hidden="true">·</span>}
                          <span className="font-medium text-slate-700">{lead.stage}</span>
                          {lead.dealValue > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums text-slate-700">
                                {formatCurrency(lead.dealValue)}
                              </span>
                            </>
                          )}
                        </div>
                      </Link>
                      <span className="text-xs text-slate-400 whitespace-nowrap shrink-0">
                        {lead.lastContactedAt
                          ? `Contacted ${formatRelativeTime(lead.lastContactedAt)}`
                          : 'Not contacted'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono text-slate-500 truncate">{lead.phone}</span>
                      <QuickOutreachButtons
                        lead={lead}
                        fullLead={lead}
                        compact
                        showComposerTrigger
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
