'use client';

import React, { useState } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { FIELD_LIMITS, FOLLOWUP_CHANNELS, FollowUpChannel, Lead } from '@/lib/types';
import { createFollowUp } from '@/lib/crm-service';
import { toLocalDateTimeInputValue } from '@/lib/contact-actions';
import { useCrm } from './CrmProvider';

function defaultTomorrowInput(): string {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(10, 0, 0, 0);
  return toLocalDateTimeInputValue(tomorrow);
}

export function FollowUpSheet() {
  const { followUpSheetOpen, followUpPresetLead } = useCrm();

  return (
    <AnimatePresence>
      {followUpSheetOpen && (
        <FollowUpDialog
          key={followUpPresetLead?.id ?? 'default-fup'}
          presetLead={followUpPresetLead}
        />
      )}
    </AnimatePresence>
  );
}

function FollowUpDialog({ presetLead }: { presetLead: Lead | null }) {
  const { user, leads, closeFollowUpSheet, showToast } = useCrm();

  const initialLead = presetLead || leads[0] || null;
  const [selectedLeadId, setSelectedLeadId] = useState(initialLead?.id ?? '');
  const [title, setTitle] = useState(initialLead ? `Follow up with ${initialLead.name}` : '');
  const [channel, setChannel] = useState<FollowUpChannel>('WhatsApp');
  const [dueLocal, setDueLocal] = useState(defaultTomorrowInput);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const applyQuickTime = (mode: '2h' | 'tomorrow' | '3d' | 'week') => {
    const d = new Date();
    if (mode === '2h') {
      d.setHours(d.getHours() + 2);
    } else if (mode === 'tomorrow') {
      d.setDate(d.getDate() + 1);
      d.setHours(10, 0, 0, 0);
    } else if (mode === '3d') {
      d.setDate(d.getDate() + 3);
      d.setHours(10, 0, 0, 0);
    } else {
      d.setDate(d.getDate() + 7);
      d.setHours(10, 0, 0, 0);
    }
    setDueLocal(toLocalDateTimeInputValue(d));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setErrorMsg('');

    const lead = leads.find((l) => l.id === selectedLeadId);
    if (!lead) {
      setErrorMsg('Please choose a lead first.');
      return;
    }
    if (!title.trim()) {
      setErrorMsg('Please enter a follow-up title.');
      return;
    }
    const parsedDate = new Date(dueLocal);
    if (Number.isNaN(parsedDate.getTime())) {
      setErrorMsg('Please choose a valid follow-up date and time.');
      return;
    }

    setSubmitting(true);
    try {
      await createFollowUp(user.uid, {
        leadId: lead.id,
        leadName: lead.name,
        leadPhone: lead.phone,
        title: title.trim(),
        channel,
        dueAt: parsedDate.toISOString(),
        notes: notes.trim(),
      });
      showToast(`Follow-up scheduled for ${lead.name}`, 'success');
      closeFollowUpSheet();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not schedule follow-up.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={closeFollowUpSheet}
            className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="followup-sheet-title"
            className="relative z-10 w-full sm:max-w-lg max-h-[90dvh] flex flex-col bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl overflow-hidden"
          >
            <div className="sm:hidden pt-3 pb-1 flex justify-center">
              <div className="w-10 h-1.5 rounded-full bg-slate-300" />
            </div>

            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <h2 id="followup-sheet-title" className="text-lg font-semibold text-slate-900">
                Schedule Follow-Up
              </h2>
              <button
                type="button"
                onClick={closeFollowUpSheet}
                aria-label="Close"
                className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
                {errorMsg && (
                  <div className="px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
                    {errorMsg}
                  </div>
                )}

                {leads.length === 0 ? (
                  <p className="text-sm text-slate-600">
                    Add a lead first before scheduling a follow-up reminder.
                  </p>
                ) : (
                  <>
                    <div>
                      <label htmlFor="fup-lead" className="block text-xs font-medium text-slate-700 mb-1.5">
                        Lead *
                      </label>
                      <select
                        id="fup-lead"
                        value={selectedLeadId}
                        onChange={(e) => {
                          setSelectedLeadId(e.target.value);
                          const chosen = leads.find((l) => l.id === e.target.value);
                          if (chosen && (!title || title.startsWith('Follow up with '))) {
                            setTitle(`Follow up with ${chosen.name}`);
                          }
                        }}
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                      >
                        {leads.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.name} {l.company ? `— ${l.company}` : ''} ({l.phone})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="fup-title" className="block text-xs font-medium text-slate-700 mb-1.5">
                        Task / Reminder *
                      </label>
                      <input
                        id="fup-title"
                        type="text"
                        required
                        maxLength={FIELD_LIMITS.FOLLOWUP_TITLE_MAX}
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g. Send revised proposal on WhatsApp"
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
                      />
                    </div>

                    <div>
                      <span className="block text-xs font-medium text-slate-700 mb-1.5">
                        Preferred Channel
                      </span>
                      <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-100 rounded-xl">
                        {FOLLOWUP_CHANNELS.map((ch) => (
                          <button
                            key={ch}
                            type="button"
                            onClick={() => setChannel(ch)}
                            className={`min-h-[40px] px-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                              channel === ch
                                ? 'bg-white text-slate-900 shadow-sm'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {ch}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label htmlFor="fup-due" className="text-xs font-medium text-slate-700">
                          When *
                        </label>
                        <div className="flex items-center gap-2 text-xs">
                          <button
                            type="button"
                            onClick={() => applyQuickTime('2h')}
                            className="text-teal-700 hover:underline font-medium cursor-pointer"
                          >
                            +2h
                          </button>
                          <span className="text-slate-300" aria-hidden="true">/</span>
                          <button
                            type="button"
                            onClick={() => applyQuickTime('tomorrow')}
                            className="text-teal-700 hover:underline font-medium cursor-pointer"
                          >
                            Tomorrow
                          </button>
                          <span className="text-slate-300" aria-hidden="true">/</span>
                          <button
                            type="button"
                            onClick={() => applyQuickTime('3d')}
                            className="text-teal-700 hover:underline font-medium cursor-pointer"
                          >
                            +3d
                          </button>
                          <span className="text-slate-300" aria-hidden="true">/</span>
                          <button
                            type="button"
                            onClick={() => applyQuickTime('week')}
                            className="text-teal-700 hover:underline font-medium cursor-pointer"
                          >
                            +1w
                          </button>
                        </div>
                      </div>
                      <input
                        id="fup-due"
                        type="datetime-local"
                        required
                        value={dueLocal}
                        onChange={(e) => setDueLocal(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                      />
                    </div>

                    <div>
                      <label htmlFor="fup-notes" className="block text-xs font-medium text-slate-700 mb-1.5">
                        Notes (optional)
                      </label>
                      <textarea
                        id="fup-notes"
                        rows={2}
                        maxLength={FIELD_LIMITS.FOLLOWUP_NOTES_MAX}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Talking points or reminder context..."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 resize-none"
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="px-5 py-4 border-t border-slate-200 bg-white flex items-center justify-end gap-3 pb-safe">
                <button
                  type="button"
                  onClick={closeFollowUpSheet}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || leads.length === 0}
                  className="flex-1 sm:flex-none min-h-[44px] px-6 py-2 rounded-xl bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 disabled:opacity-60 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                >
                  {submitting ? 'Scheduling...' : 'Save Follow-Up'}
                </button>
              </div>
            </form>
      </motion.div>
    </div>
  );
}
