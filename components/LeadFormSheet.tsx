'use client';

import React, { useState } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  FIELD_LIMITS,
  LEAD_PRIORITIES,
  LEAD_SOURCES,
  LEAD_STAGES,
  Lead,
  LeadPriority,
  LeadSource,
  LeadStage,
} from '@/lib/types';
import { createFollowUp, createLead, updateLeadDetails } from '@/lib/crm-service';
import { sanitizePhoneInput } from '@/lib/contact-actions';
import { useCrm } from './CrmProvider';

type QuickFollowUpPreset = 'none' | '2h' | 'tomorrow' | '3d';

export function LeadFormSheet() {
  const { leadSheetOpen, editingLead } = useCrm();

  return (
    <AnimatePresence>
      {leadSheetOpen && (
        <LeadFormDialog key={editingLead?.id ?? 'new-lead'} editingLead={editingLead} />
      )}
    </AnimatePresence>
  );
}

function LeadFormDialog({ editingLead }: { editingLead: Lead | null }) {
  const { user, closeLeadSheet, showToast } = useCrm();

  const [name, setName] = useState(editingLead?.name ?? '');
  const [phone, setPhone] = useState(editingLead?.phone ?? '');
  const [whatsappPhone, setWhatsappPhone] = useState(editingLead?.whatsappPhone ?? '');
  const [company, setCompany] = useState(editingLead?.company ?? '');
  const [email, setEmail] = useState(editingLead?.email ?? '');
  const [source, setSource] = useState<LeadSource>(editingLead?.source ?? 'WhatsApp');
  const [stage, setStage] = useState<LeadStage>(editingLead?.stage ?? 'New');
  const [priority, setPriority] = useState<LeadPriority>(editingLead?.priority ?? 'Medium');
  const [dealValue, setDealValue] = useState(
    editingLead && editingLead.dealValue > 0 ? String(editingLead.dealValue) : ''
  );
  const [notes, setNotes] = useState(editingLead?.notes ?? '');
  const [followUpPreset, setFollowUpPreset] = useState<QuickFollowUpPreset>(
    editingLead ? 'none' : 'tomorrow'
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const computePresetIso = (preset: QuickFollowUpPreset): string => {
    if (preset === 'none') return '';
    const d = new Date();
    if (preset === '2h') {
      d.setHours(d.getHours() + 2);
      return d.toISOString();
    }
    if (preset === 'tomorrow') {
      d.setDate(d.getDate() + 1);
      d.setHours(10, 0, 0, 0);
      return d.toISOString();
    }
    d.setDate(d.getDate() + 3);
    d.setHours(10, 0, 0, 0);
    return d.toISOString();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setErrorMsg('');

    const cleanName = name.trim();
    const cleanPhone = sanitizePhoneInput(phone);
    const cleanWa = whatsappPhone.trim() ? sanitizePhoneInput(whatsappPhone) : '';

    if (!cleanName) {
      setErrorMsg('Please enter the lead name.');
      return;
    }
    if (!FIELD_LIMITS.PHONE_PATTERN.test(cleanPhone)) {
      setErrorMsg('Please enter a valid phone number (include country code for WhatsApp).');
      return;
    }

    const parsedValue = dealValue.trim() ? Number(dealValue.replace(/[^0-9.]/g, '')) : 0;

    setSubmitting(true);
    try {
      if (editingLead) {
        await updateLeadDetails(editingLead.id, {
          name: cleanName,
          phone: cleanPhone,
          whatsappPhone: cleanWa,
          email: email.trim(),
          company: company.trim(),
          source,
          stage,
          priority,
          dealValue: Number.isFinite(parsedValue) ? parsedValue : 0,
          notes: notes.trim(),
          nextFollowUpAt: editingLead.nextFollowUpAt || '',
          lastContactedAt: editingLead.lastContactedAt || '',
        });
        showToast(`Updated ${cleanName}`, 'success');
      } else {
        const nextDue = computePresetIso(followUpPreset);
        const newLeadId = await createLead(user.uid, {
          name: cleanName,
          phone: cleanPhone,
          whatsappPhone: cleanWa,
          email: email.trim(),
          company: company.trim(),
          source,
          stage,
          priority,
          dealValue: Number.isFinite(parsedValue) ? parsedValue : 0,
          notes: notes.trim(),
          nextFollowUpAt: nextDue,
          lastContactedAt: '',
        });

        if (nextDue) {
          await createFollowUp(user.uid, {
            leadId: newLeadId,
            leadName: cleanName,
            leadPhone: cleanPhone,
            title: `Follow up with ${cleanName}`,
            channel: source === 'WhatsApp' ? 'WhatsApp' : 'Call',
            dueAt: nextDue,
            notes: '',
          });
        }
        showToast(`Added ${cleanName} to your pipeline`, 'success');
      }
      closeLeadSheet();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save lead.');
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
            onClick={closeLeadSheet}
            className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="lead-sheet-title"
            className="relative z-10 w-full sm:max-w-lg max-h-[90dvh] flex flex-col bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl overflow-hidden"
          >
            {/* Mobile drag indicator */}
            <div className="sm:hidden pt-3 pb-1 flex justify-center">
              <div className="w-10 h-1.5 rounded-full bg-slate-300" />
            </div>

            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <h2 id="lead-sheet-title" className="text-lg font-semibold text-slate-900">
                {editingLead ? 'Edit Lead' : 'Add New Lead'}
              </h2>
              <button
                type="button"
                onClick={closeLeadSheet}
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

                <div>
                  <label htmlFor="lead-name" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Full Name *
                  </label>
                  <input
                    id="lead-name"
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.NAME_MAX}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Maya Patel"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="lead-phone" className="block text-xs font-medium text-slate-700 mb-1.5">
                      Phone Number * (with country code)
                    </label>
                    <input
                      id="lead-phone"
                      type="tel"
                      required
                      maxLength={FIELD_LIMITS.PHONE_MAX}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 415 555 0192"
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                    />
                  </div>
                  <div>
                    <label htmlFor="lead-wa" className="block text-xs font-medium text-slate-700 mb-1.5">
                      WhatsApp Number (if different)
                    </label>
                    <input
                      id="lead-wa"
                      type="tel"
                      maxLength={FIELD_LIMITS.PHONE_MAX}
                      value={whatsappPhone}
                      onChange={(e) => setWhatsappPhone(e.target.value)}
                      placeholder="Same as phone"
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="lead-company" className="block text-xs font-medium text-slate-700 mb-1.5">
                      Company
                    </label>
                    <input
                      id="lead-company"
                      type="text"
                      maxLength={FIELD_LIMITS.COMPANY_MAX}
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="e.g. Verve Interiors"
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                    />
                  </div>
                  <div>
                    <label htmlFor="lead-email" className="block text-xs font-medium text-slate-700 mb-1.5">
                      Email
                    </label>
                    <input
                      id="lead-email"
                      type="email"
                      maxLength={FIELD_LIMITS.EMAIL_MAX}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@company.com"
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="lead-stage" className="block text-xs font-medium text-slate-700 mb-1.5">
                      Stage
                    </label>
                    <select
                      id="lead-stage"
                      value={stage}
                      onChange={(e) => setStage(e.target.value as LeadStage)}
                      className="w-full min-h-[44px] px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                    >
                      {LEAD_STAGES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="lead-priority" className="block text-xs font-medium text-slate-700 mb-1.5">
                      Priority
                    </label>
                    <select
                      id="lead-priority"
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as LeadPriority)}
                      className="w-full min-h-[44px] px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                    >
                      {LEAD_PRIORITIES.map((pr) => (
                        <option key={pr} value={pr}>
                          {pr}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-span-2 sm:col-span-1">
                    <label htmlFor="lead-value" className="block text-xs font-medium text-slate-700 mb-1.5">
                      Deal Value ($)
                    </label>
                    <input
                      id="lead-value"
                      type="number"
                      min={0}
                      max={FIELD_LIMITS.DEAL_VALUE_MAX}
                      step="1"
                      value={dealValue}
                      onChange={(e) => setDealValue(e.target.value)}
                      placeholder="0"
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono tabular-nums text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="lead-source" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Lead Source
                  </label>
                  <select
                    id="lead-source"
                    value={source}
                    onChange={(e) => setSource(e.target.value as LeadSource)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  >
                    {LEAD_SOURCES.map((src) => (
                      <option key={src} value={src}>
                        {src}
                      </option>
                    ))}
                  </select>
                </div>

                {!editingLead && (
                  <div>
                    <span className="block text-xs font-medium text-slate-700 mb-1.5">
                      First Follow-Up Reminder
                    </span>
                    <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-100 rounded-xl">
                      {(
                        [
                          { key: '2h', label: 'In 2 hrs' },
                          { key: 'tomorrow', label: 'Tomorrow' },
                          { key: '3d', label: 'In 3 days' },
                          { key: 'none', label: 'None' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => setFollowUpPreset(opt.key)}
                          className={`min-h-[40px] px-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                            followUpPreset === opt.key
                              ? 'bg-white text-slate-900 shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="lead-notes" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Notes
                  </label>
                  <textarea
                    id="lead-notes"
                    rows={3}
                    maxLength={FIELD_LIMITS.NOTES_MAX}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Key requirements, budget, or context..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 resize-none"
                  />
                </div>
              </div>

              <div className="px-5 py-4 border-t border-slate-200 bg-white flex items-center justify-end gap-3 pb-safe">
                <button
                  type="button"
                  onClick={closeLeadSheet}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 sm:flex-none min-h-[44px] px-6 py-2 rounded-xl bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 disabled:opacity-60 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                >
                  {submitting ? 'Saving...' : editingLead ? 'Save Changes' : 'Add Lead'}
                </button>
              </div>
            </form>
      </motion.div>
    </div>
  );
}
