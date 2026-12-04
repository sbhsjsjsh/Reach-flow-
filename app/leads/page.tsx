'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { CalendarPlus, ChevronRight, Plus, Search, Sparkles } from 'lucide-react';
import { useCrm } from '@/components/CrmProvider';
import { QuickOutreachButtons } from '@/components/QuickOutreachButtons';
import {
  LEAD_PRIORITIES,
  LEAD_STAGES,
  LeadPriority,
  LeadStage,
} from '@/lib/types';
import {
  formatCurrency,
  formatDueLabel,
  getDueBucket,
} from '@/lib/contact-actions';
import { updateLeadStage } from '@/lib/crm-service';

export default function LeadsPage() {
  const {
    user,
    leads,
    dataLoading,
    openAddLead,
    openScheduleFollowUp,
    loadStarterData,
    seeding,
    showToast,
  } = useCrm();

  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<'All' | LeadStage>('All');
  const [priorityFilter, setPriorityFilter] = useState<'All' | LeadPriority>('All');

  const stageCounts = useMemo(() => {
    const counts: Record<string, number> = { All: leads.length };
    for (const s of LEAD_STAGES) counts[s] = 0;
    for (const l of leads) counts[l.stage] = (counts[l.stage] || 0) + 1;
    return counts;
  }, [leads]);

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return leads.filter((lead) => {
      if (stageFilter !== 'All' && lead.stage !== stageFilter) return false;
      if (priorityFilter !== 'All' && lead.priority !== priorityFilter) return false;
      if (!q) return true;
      return (
        lead.name.toLowerCase().includes(q) ||
        lead.company.toLowerCase().includes(q) ||
        lead.phone.toLowerCase().includes(q) ||
        lead.email.toLowerCase().includes(q) ||
        lead.notes.toLowerCase().includes(q)
      );
    });
  }, [leads, searchQuery, stageFilter, priorityFilter]);

  const handleQuickStageChange = async (
    leadId: string,
    previousStage: LeadStage,
    nextStage: LeadStage
  ) => {
    if (!user || previousStage === nextStage) return;
    try {
      await updateLeadStage(user.uid, leadId, previousStage, nextStage);
      showToast(`Moved lead to ${nextStage}`, 'success');
    } catch {
      showToast('Could not update stage', 'error');
    }
  };

  const stageTextColor = (stage: LeadStage): string => {
    if (stage === 'Won') return 'text-emerald-700';
    if (stage === 'Lost') return 'text-slate-400';
    if (stage === 'Proposal') return 'text-teal-700';
    if (stage === 'Qualified') return 'text-amber-700';
    return 'text-slate-700';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Leads Pipeline
          </h1>
          <p className="text-sm text-slate-500 mt-1 tabular-nums">
            {filteredLeads.length} of {leads.length} contacts shown
          </p>
        </div>
      </div>

      {/* Search & Filters Toolbar */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, company, phone, or notes..."
              aria-label="Search leads"
              className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
            />
          </div>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'All' | LeadPriority)}
            className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-teal-600 sm:w-44"
          >
            <option value="All">All Priorities</option>
            {LEAD_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p} Priority
              </option>
            ))}
          </select>
        </div>

        {/* Interactive Stage Filter Segmented Control */}
        <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0 pb-1">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl min-w-max">
            {(['All', ...LEAD_STAGES] as const).map((st) => {
              const active = stageFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStageFilter(st)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>{st}</span>
                  <span className="font-mono tabular-nums text-[11px] text-slate-400">
                    {stageCounts[st] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Loading State */}
      {dataLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-white border border-slate-200 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : leads.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-10 text-center space-y-4">
          <p className="text-base font-semibold text-slate-900">No leads yet</p>
          <p className="text-sm text-slate-500 max-w-sm mx-auto">
            Start by adding your first contact or load sample leads to test one-click calling and
            WhatsApp outreach.
          </p>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={openAddLead}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Add Lead</span>
            </button>
            <button
              type="button"
              onClick={loadStarterData}
              disabled={seeding}
              className="min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50 inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4 text-teal-700" />
              <span>{seeding ? 'Loading...' : 'Load Sample Leads'}</span>
            </button>
          </div>
        </div>
      ) : filteredLeads.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-900">No matching leads</p>
          <p className="text-xs text-slate-500">Try clearing your search or switching stage filters.</p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setStageFilter('All');
              setPriorityFilter('All');
            }}
            className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          {/* Mobile Card Feed (< lg) */}
          <div className="lg:hidden space-y-3">
            {filteredLeads.map((lead) => {
              const dueBucket = getDueBucket(lead.nextFollowUpAt);
              return (
                <article
                  key={lead.id}
                  className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <Link href={`/leads/${lead.id}`} className="flex-1 min-w-0 group">
                      <div className="flex items-center gap-1.5">
                        <h2 className="text-base font-semibold text-slate-900 group-hover:text-teal-700 truncate">
                          {lead.name}
                        </h2>
                        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 mt-1">
                        {lead.company && <span className="truncate max-w-[180px]">{lead.company}</span>}
                        {lead.company && <span aria-hidden="true">·</span>}
                        <span className={`font-medium ${stageTextColor(lead.stage)}`}>
                          {lead.stage}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            lead.priority === 'High'
                              ? 'text-red-700 font-medium'
                              : 'text-slate-500'
                          }
                        >
                          {lead.priority}
                        </span>
                        {lead.dealValue > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums text-slate-800 font-medium">
                              {formatCurrency(lead.dealValue)}
                            </span>
                          </>
                        )}
                      </div>
                    </Link>

                    <button
                      type="button"
                      onClick={() => openScheduleFollowUp(lead)}
                      aria-label={`Schedule follow-up for ${lead.name}`}
                      title="Schedule follow-up"
                      className="min-h-[44px] min-w-[44px] -mr-2 -mt-1 flex items-center justify-center rounded-xl text-slate-500 hover:text-teal-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                    >
                      <CalendarPlus className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-500 border-t border-slate-100 pt-2.5">
                    <span className="font-mono">{lead.phone}</span>
                    <span
                      className={`font-mono tabular-nums ${
                        dueBucket === 'overdue'
                          ? 'text-red-700 font-semibold'
                          : dueBucket === 'today'
                            ? 'text-amber-700 font-medium'
                            : 'text-slate-500'
                      }`}
                    >
                      {lead.nextFollowUpAt ? formatDueLabel(lead.nextFollowUpAt) : 'No follow-up'}
                    </span>
                  </div>

                  <QuickOutreachButtons lead={lead} fullLead={lead} showComposerTrigger />
                </article>
              );
            })}
          </div>

          {/* Desktop High-Density Table (lg+) */}
          <div className="hidden lg:block bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                    <th className="py-3.5 pl-5 pr-4">Lead & Company</th>
                    <th className="py-3.5 px-4">Phone</th>
                    <th className="py-3.5 px-4">Stage</th>
                    <th className="py-3.5 px-4 text-right">Value</th>
                    <th className="py-3.5 px-4">Next Follow-Up</th>
                    <th className="py-3.5 pl-4 pr-5 text-right">One-Click Outreach</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredLeads.map((lead) => {
                    const dueBucket = getDueBucket(lead.nextFollowUpAt);
                    return (
                      <tr key={lead.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 pl-5 pr-4 max-w-[260px]">
                          <Link
                            href={`/leads/${lead.id}`}
                            className="block group"
                          >
                            <p className="font-semibold text-slate-900 group-hover:text-teal-700 transition-colors truncate">
                              {lead.name}
                            </p>
                            <p className="text-xs text-slate-500 truncate mt-0.5">
                              {lead.company || lead.source}
                              {' · '}
                              <span
                                className={
                                  lead.priority === 'High'
                                    ? 'text-red-700 font-medium'
                                    : 'text-slate-500'
                                }
                              >
                                {lead.priority}
                              </span>
                            </p>
                          </Link>
                        </td>

                        <td className="py-3.5 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                          {lead.phone}
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <select
                            aria-label={`Change stage for ${lead.name}`}
                            value={lead.stage}
                            onChange={(e) =>
                              handleQuickStageChange(
                                lead.id,
                                lead.stage,
                                e.target.value as LeadStage
                              )
                            }
                            className={`text-xs font-semibold bg-transparent border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-teal-600 cursor-pointer ${stageTextColor(
                              lead.stage
                            )}`}
                          >
                            {LEAD_STAGES.map((st) => (
                              <option key={st} value={st} className="text-slate-900">
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs font-medium text-slate-800 whitespace-nowrap">
                          {lead.dealValue > 0 ? formatCurrency(lead.dealValue) : '—'}
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openScheduleFollowUp(lead)}
                            className={`text-xs font-mono tabular-nums hover:underline cursor-pointer ${
                              dueBucket === 'overdue'
                                ? 'text-red-700 font-semibold'
                                : dueBucket === 'today'
                                  ? 'text-amber-700 font-medium'
                                  : 'text-slate-500'
                            }`}
                          >
                            {lead.nextFollowUpAt
                              ? `${dueBucket === 'overdue' ? 'Overdue · ' : ''}${formatDueLabel(
                                  lead.nextFollowUpAt
                                )}`
                              : '+ Schedule'}
                          </button>
                        </td>

                        <td className="py-3.5 pl-4 pr-5">
                          <div className="flex items-center justify-end gap-2">
                            <QuickOutreachButtons
                              lead={lead}
                              fullLead={lead}
                              compact
                              showComposerTrigger
                            />
                            <button
                              type="button"
                              onClick={() => openScheduleFollowUp(lead)}
                              aria-label={`Schedule follow-up for ${lead.name}`}
                              title="Schedule follow-up"
                              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:text-teal-700 hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
                            >
                              <CalendarPlus className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
