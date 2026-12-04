'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CalendarPlus,
  Check,
  CheckCircle2,
  Edit3,
  MessageCircle,
  MessageSquarePlus,
  Phone,
  Send,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { useCrm } from '@/components/CrmProvider';
import { QuickOutreachButtons } from '@/components/QuickOutreachButtons';
import {
  addLeadActivity,
  completeFollowUp,
  deleteLead,
  subscribeToLeadActivities,
  updateLeadStage,
} from '@/lib/crm-service';
import { FIELD_LIMITS, LEAD_STAGES, LeadActivity, LeadStage } from '@/lib/types';
import {
  formatCurrency,
  formatDueLabel,
  formatRelativeTime,
  getDueBucket,
} from '@/lib/contact-actions';

export default function LeadDetailPage() {
  const params = useParams();
  const router = useRouter();
  const leadId = typeof params?.id === 'string' ? params.id : '';

  const {
    user,
    leads,
    followUps,
    dataLoading,
    openEditLead,
    openScheduleFollowUp,
    openWhatsAppComposer,
    showToast,
  } = useCrm();

  const lead = useMemo(() => leads.find((l) => l.id === leadId) || null, [leads, leadId]);
  const leadFollowUps = useMemo(
    () => followUps.filter((f) => f.leadId === leadId),
    [followUps, leadId]
  );

  const [activities, setActivities] = useState<LeadActivity[]>([]);
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const uid = user?.uid ?? null;

  useEffect(() => {
    if (!uid || !leadId) return;
    const unsub = subscribeToLeadActivities(uid, leadId, setActivities);
    return () => unsub();
  }, [uid, leadId]);

  const handleStageChange = async (nextStage: LeadStage) => {
    if (!user || !lead || lead.stage === nextStage) return;
    try {
      await updateLeadStage(user.uid, lead.id, lead.stage, nextStage);
      showToast(`Stage updated to ${nextStage}`, 'success');
    } catch {
      showToast('Could not update stage', 'error');
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !lead || !noteText.trim() || savingNote) return;
    setSavingNote(true);
    try {
      await addLeadActivity(user.uid, lead.id, 'note', noteText.trim());
      setNoteText('');
      showToast('Note added to timeline', 'success');
    } catch {
      showToast('Could not save note', 'error');
    } finally {
      setSavingNote(false);
    }
  };

  const handleDelete = async () => {
    if (!lead || deleting) return;
    setDeleting(true);
    try {
      await deleteLead(lead.id);
      showToast(`Deleted ${lead.name}`);
      router.push('/leads');
    } catch {
      showToast('Could not delete lead', 'error');
      setDeleting(false);
    }
  };

  if (dataLoading) {
    return (
      <div className="space-y-4">
        <div className="h-6 w-28 bg-slate-200 rounded animate-pulse" />
        <div className="h-40 bg-white border border-slate-200 rounded-2xl animate-pulse" />
        <div className="h-64 bg-white border border-slate-200 rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4 max-w-lg mx-auto">
        <h1 className="text-lg font-semibold text-slate-900">Lead not found</h1>
        <p className="text-sm text-slate-500">
          This contact may have been removed or belongs to another account.
        </p>
        <Link
          href="/leads"
          className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Leads</span>
        </Link>
      </div>
    );
  }

  const activityIcon = (type: LeadActivity['type']) => {
    if (type === 'call') return <Phone className="w-3.5 h-3.5 text-slate-700" />;
    if (type === 'whatsapp') return <MessageCircle className="w-3.5 h-3.5 text-emerald-700" />;
    if (type === 'followup_done') return <CheckCircle2 className="w-3.5 h-3.5 text-teal-700" />;
    return <StickyNote className="w-3.5 h-3.5 text-slate-500" />;
  };

  return (
    <div className="space-y-6">
      {/* Back navigation */}
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/leads"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 min-h-[40px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>All Leads</span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openEditLead(lead)}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit</span>
          </button>

          {confirmDelete ? (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="min-h-[40px] px-3 py-2 rounded-xl bg-red-600 text-white text-xs font-medium hover:bg-red-700 cursor-pointer whitespace-nowrap"
              >
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              aria-label="Delete lead"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:text-red-700 hover:border-red-200 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Lead Header & One-Click Outreach Card */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div className="space-y-1.5 min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              {lead.name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-slate-600">
              {lead.company && <span className="font-medium text-slate-800">{lead.company}</span>}
              {lead.company && <span className="text-slate-300" aria-hidden="true">·</span>}
              <span>Source: {lead.source}</span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className={lead.priority === 'High' ? 'text-red-700 font-medium' : ''}>
                {lead.priority} Priority
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span>
                Last touched: {lead.lastContactedAt ? formatRelativeTime(lead.lastContactedAt) : 'Never'}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <QuickOutreachButtons lead={lead} fullLead={lead} showComposerTrigger />
            <button
              type="button"
              onClick={() => openWhatsAppComposer(lead)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-emerald-200 bg-emerald-50/70 text-emerald-900 text-sm font-medium hover:bg-emerald-100/70 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <MessageSquarePlus className="w-4 h-4 shrink-0" />
              <span>WhatsApp Script</span>
            </button>
          </div>
        </div>

        {/* Interactive Stage Progression */}
        <div className="pt-4 border-t border-slate-100 space-y-2">
          <span className="text-xs font-medium text-slate-500">Pipeline Stage</span>
          <div className="overflow-x-auto -mx-5 px-5 sm:mx-0 sm:px-0">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl min-w-max">
              {LEAD_STAGES.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => handleStageChange(st)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    lead.stage === st
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2-Column Details + Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Contact Info & Follow-Ups */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Contact Information</h2>
            <dl className="divide-y divide-slate-100 text-sm">
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-slate-500">Phone</dt>
                <dd className="font-mono text-slate-900 font-medium">{lead.phone}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-slate-500">WhatsApp</dt>
                <dd className="font-mono text-slate-900">
                  {lead.whatsappPhone || lead.phone}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-slate-500">Email</dt>
                <dd className="text-slate-900 truncate">{lead.email || '—'}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-slate-500">Deal Value</dt>
                <dd className="font-mono tabular-nums font-semibold text-slate-900">
                  {lead.dealValue > 0 ? formatCurrency(lead.dealValue) : '—'}
                </dd>
              </div>
            </dl>
            {lead.notes && (
              <div className="pt-3 border-t border-slate-100">
                <p className="text-xs font-medium text-slate-500 mb-1">Lead Notes</p>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {lead.notes}
                </p>
              </div>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-slate-900">Follow-Ups</h2>
              <button
                type="button"
                onClick={() => openScheduleFollowUp(lead)}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-teal-50 text-teal-800 text-xs font-medium hover:bg-teal-100 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <CalendarPlus className="w-3.5 h-3.5" />
                <span>Add Reminder</span>
              </button>
            </div>

            {leadFollowUps.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No follow-ups scheduled for {lead.name} yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {leadFollowUps.map((fup) => {
                  const done = fup.status === 'completed';
                  const bucket = getDueBucket(fup.dueAt);
                  return (
                    <div key={fup.id} className="px-5 py-3.5 flex items-start gap-3">
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                      ) : (
                        <button
                          type="button"
                          onClick={async () => {
                            if (!user) return;
                            try {
                              await completeFollowUp(user.uid, fup);
                              showToast('Follow-up marked complete', 'success');
                            } catch {
                              showToast('Could not complete follow-up', 'error');
                            }
                          }}
                          aria-label={`Complete "${fup.title}"`}
                          className="mt-0.5 w-5 h-5 rounded-md border-2 border-slate-300 hover:border-teal-600 flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          <Check className="w-3 h-3 text-transparent hover:text-teal-700" />
                        </button>
                      )}
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm font-medium ${
                            done ? 'line-through text-slate-400' : 'text-slate-900'
                          }`}
                        >
                          {fup.title}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                          {fup.channel} ·{' '}
                          <span
                            className={
                              !done && bucket === 'overdue' ? 'text-red-700 font-semibold' : ''
                            }
                          >
                            {done ? 'Completed' : formatDueLabel(fup.dueAt)}
                          </span>
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right: Activity Log & Quick Note Composer */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">Activity Timeline</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Calls, WhatsApp messages, stage updates, and call notes appear here automatically.
            </p>
          </div>

          <form onSubmit={handleAddNote} className="p-4 sm:px-5 border-b border-slate-100 bg-slate-50/50">
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={FIELD_LIMITS.ACTIVITY_SUMMARY_MAX}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Log a call summary, customer reply, or next step..."
                className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
              <button
                type="submit"
                disabled={savingNote || !noteText.trim()}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Log Note</span>
              </button>
            </div>
          </form>

          {activities.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No interactions logged yet. Tap Call, WhatsApp, or add a note above.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {activities.map((act) => (
                <div key={act.id} className="px-5 py-4 flex items-start gap-3.5">
                  <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center shrink-0 mt-0.5">
                    {activityIcon(act.type)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-slate-800 leading-relaxed break-words">
                      {act.summary}
                    </p>
                    <p className="text-xs text-slate-400 mt-1 font-mono tabular-nums">
                      {act.createdAt?.toDate
                        ? formatRelativeTime(act.createdAt.toDate())
                        : 'Just now'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
