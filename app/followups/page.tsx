'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { CalendarPlus, Check, CheckCircle2, Clock, Trash2 } from 'lucide-react';
import { useCrm } from '@/components/CrmProvider';
import { QuickOutreachButtons } from '@/components/QuickOutreachButtons';
import { formatDueLabel, getDueBucket } from '@/lib/contact-actions';
import { FollowUp } from '@/lib/types';

type FilterTab = 'open' | 'overdue' | 'today' | 'upcoming' | 'completed';

export default function FollowUpsPage() {
  const {
    leads,
    followUps,
    dataLoading,
    markFollowUpComplete,
    snoozeFollowUp,
    removeFollowUp,
    openScheduleFollowUp,
    showToast,
  } = useCrm();
  const [activeTab, setActiveTab] = useState<FilterTab>('open');
  const [busyId, setBusyId] = useState<string | null>(null);

  const leadsById = useMemo(() => {
    const map = new Map<string, (typeof leads)[number]>();
    for (const l of leads) map.set(l.id, l);
    return map;
  }, [leads]);

  const counts = useMemo(() => {
    let open = 0;
    let overdue = 0;
    let today = 0;
    let upcoming = 0;
    let completed = 0;
    for (const f of followUps) {
      if (f.status === 'completed') {
        completed += 1;
      } else {
        open += 1;
        const b = getDueBucket(f.dueAt);
        if (b === 'overdue') overdue += 1;
        else if (b === 'today') today += 1;
        else upcoming += 1;
      }
    }
    return { open, overdue, today, upcoming, completed };
  }, [followUps]);

  const visibleFollowUps = useMemo(() => {
    return followUps.filter((f) => {
      if (activeTab === 'completed') return f.status === 'completed';
      if (f.status !== 'pending') return false;
      if (activeTab === 'open') return true;
      const b = getDueBucket(f.dueAt);
      if (activeTab === 'overdue') return b === 'overdue';
      if (activeTab === 'today') return b === 'today';
      return b === 'upcoming';
    });
  }, [followUps, activeTab]);

  const handleComplete = async (fup: FollowUp) => {
    if (busyId) return;
    setBusyId(fup.id);
    try {
      const ok = await markFollowUpComplete(fup);
      if (ok) {
        showToast(`Completed "${fup.title}"`, 'success');
      }
    } catch {
      showToast('Could not complete follow-up', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleReschedule = async (fup: FollowUp, daysToAdd: number) => {
    if (busyId) return;
    setBusyId(fup.id);
    try {
      const next = new Date();
      next.setDate(next.getDate() + daysToAdd);
      next.setHours(10, 0, 0, 0);
      const ok = await snoozeFollowUp(fup.id, fup.leadId, next.toISOString());
      if (ok) {
        showToast(
          daysToAdd === 1 ? 'Rescheduled to tomorrow 10:00 AM' : `Rescheduled +${daysToAdd} days`
        );
      }
    } catch {
      showToast('Could not reschedule follow-up', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (fup: FollowUp) => {
    if (busyId) return;
    setBusyId(fup.id);
    try {
      const ok = await removeFollowUp(fup.id);
      if (ok) {
        showToast('Follow-up deleted');
      }
    } catch {
      showToast('Could not delete follow-up', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Follow-Ups
          </h1>
          <p className="text-sm text-slate-500 mt-1 tabular-nums">
            {counts.overdue > 0
              ? `${counts.overdue} overdue · ${counts.today} due today · ${counts.upcoming} upcoming`
              : `${counts.today} due today · ${counts.upcoming} upcoming`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => openScheduleFollowUp(null)}
          disabled={leads.length === 0}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-50 inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <CalendarPlus className="w-4 h-4 shrink-0" />
          <span>New Follow-Up</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0 pb-1">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl min-w-max">
          {(
            [
              { key: 'open', label: 'All Open', count: counts.open },
              { key: 'overdue', label: 'Overdue', count: counts.overdue },
              { key: 'today', label: 'Today', count: counts.today },
              { key: 'upcoming', label: 'Upcoming', count: counts.upcoming },
              { key: 'completed', label: 'Completed', count: counts.completed },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 ${
                activeTab === tab.key
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`font-mono tabular-nums text-[11px] ${
                  tab.key === 'overdue' && tab.count > 0 ? 'text-red-700 font-semibold' : 'text-slate-400'
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Follow-Up List */}
      {dataLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-white border border-slate-200 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : visibleFollowUps.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-10 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900">
            {activeTab === 'completed'
              ? 'No completed follow-ups yet'
              : activeTab === 'overdue'
                ? 'Zero overdue follow-ups'
                : 'No follow-ups in this view'}
          </p>
          <p className="text-sm text-slate-500 max-w-sm mx-auto">
            {leads.length === 0
              ? 'Add a lead first, then schedule calls or WhatsApp check-ins.'
              : 'Schedule your next call or WhatsApp follow-up to stay ahead.'}
          </p>
          {leads.length > 0 && activeTab !== 'completed' && (
            <button
              type="button"
              onClick={() => openScheduleFollowUp(null)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              Schedule Follow-Up
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100 overflow-hidden">
          {visibleFollowUps.map((fup) => {
            const done = fup.status === 'completed';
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
              <div
                key={fup.id}
                className="p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  {done ? (
                    <div className="mt-0.5 min-h-[44px] min-w-[44px] -ml-2 -my-2 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={busyId === fup.id}
                      onClick={() => handleComplete(fup)}
                      aria-label={`Mark "${fup.title}" complete`}
                      className="mt-0.5 min-h-[44px] min-w-[44px] -ml-2 -my-2 flex items-center justify-center group cursor-pointer shrink-0"
                    >
                      <span className="w-5 h-5 rounded-md border-2 border-slate-300 group-hover:border-teal-600 group-hover:bg-teal-50 flex items-center justify-center transition-colors">
                        <Check className="w-3 h-3 text-transparent group-hover:text-teal-700" />
                      </span>
                    </button>
                  )}

                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-semibold ${
                        done ? 'line-through text-slate-400' : 'text-slate-900'
                      }`}
                    >
                      {fup.title}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs mt-1">
                      <Link
                        href={`/leads/${fup.leadId}`}
                        className="font-medium text-teal-800 hover:underline"
                      >
                        {fup.leadName}
                      </Link>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="font-mono text-slate-500">{fup.leadPhone}</span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="text-slate-500">{fup.channel}</span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span
                        className={`font-mono tabular-nums ${
                          done
                            ? 'text-slate-400'
                            : bucket === 'overdue'
                              ? 'text-red-700 font-semibold'
                              : bucket === 'today'
                                ? 'text-amber-700 font-medium'
                                : 'text-slate-500'
                        }`}
                      >
                        {done
                          ? 'Completed'
                          : `${bucket === 'overdue' ? 'Overdue · ' : ''}${formatDueLabel(fup.dueAt)}`}
                      </span>
                    </div>
                    {fup.notes && (
                      <p className="text-xs text-slate-500 mt-1.5 line-clamp-2">{fup.notes}</p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2 shrink-0">
                  {!done && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={busyId === fup.id}
                        onClick={() => handleReschedule(fup, 1)}
                        className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        <Clock className="w-3 h-3" />
                        <span>+1d</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === fup.id}
                        onClick={() => handleReschedule(fup, 3)}
                        className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                      >
                        +3d
                      </button>
                    </div>
                  )}

                  {!done && (
                    <QuickOutreachButtons
                      lead={outreachLead}
                      fullLead={matchedLead}
                      compact
                      showComposerTrigger={Boolean(matchedLead)}
                    />
                  )}

                  <button
                    type="button"
                    disabled={busyId === fup.id}
                    onClick={() => handleDelete(fup)}
                    aria-label={`Delete follow-up "${fup.title}"`}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-slate-400 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
