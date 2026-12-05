'use client';

import React, { useMemo, useState } from 'react';
import { Check, Edit3, Plus, Star, Trash2, X } from 'lucide-react';
import { useCrm } from '@/components/CrmProvider';
import {
  FIELD_LIMITS,
  MessageTemplate,
  TEMPLATE_CATEGORIES,
  TemplateCategory,
} from '@/lib/types';
import { interpolateTemplate } from '@/lib/contact-actions';

const PLACEHOLDERS = [
  { token: '{{firstName}}', label: 'First Name' },
  { token: '{{name}}', label: 'Full Name' },
  { token: '{{company}}', label: 'Company' },
  { token: '{{dealValue}}', label: 'Deal Value' },
] as const;

export default function TemplatesPage() {
  const {
    leads,
    templates,
    dataLoading,
    addTemplate,
    editTemplate,
    makeDefaultTemplate,
    removeTemplate,
    showToast,
  } = useCrm();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MessageTemplate | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TemplateCategory>('Follow-Up');
  const [body, setBody] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [saving, setSaving] = useState(false);

  const sampleLead = useMemo(() => {
    return (
      leads[0] || {
        name: 'Maya Patel',
        company: 'Verve Interiors',
        dealValue: 4800,
      }
    );
  }, [leads]);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setCategory('Follow-Up');
    setBody('Hi {{firstName}}, following up regarding {{company}}. Let me know if you have a few minutes to connect today!');
    setIsDefault(templates.length === 0);
    setFormOpen(true);
  };

  const openEdit = (tpl: MessageTemplate) => {
    setEditing(tpl);
    setTitle(tpl.title);
    setCategory(tpl.category);
    setBody(tpl.body);
    setIsDefault(tpl.isDefault);
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim() || saving) return;
    setSaving(true);
    try {
      if (editing) {
        const ok = await editTemplate(editing.id, {
          title: title.trim(),
          category,
          body: body.trim(),
          isDefault,
        });
        if (!ok) return;
        showToast(`Updated template "${title.trim()}"`, 'success');
      } else {
        const id = await addTemplate({
          title: title.trim(),
          category,
          body: body.trim(),
          isDefault,
        });
        if (!id) return;
        showToast(`Saved template "${title.trim()}"`, 'success');
      }
      setFormOpen(false);
    } catch {
      showToast('Could not save template', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleMakeDefault = async (tpl: MessageTemplate) => {
    if (tpl.isDefault) return;
    try {
      const ok = await makeDefaultTemplate(tpl.id);
      if (ok) {
        showToast(`"${tpl.title}" is now your one-click WhatsApp default`, 'success');
      }
    } catch {
      showToast('Could not update default template', 'error');
    }
  };

  const handleDelete = async (tpl: MessageTemplate) => {
    try {
      const ok = await removeTemplate(tpl.id);
      if (ok) {
        showToast(`Deleted "${tpl.title}"`);
      }
    } catch {
      showToast('Could not delete template', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            WhatsApp Templates
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Your default script auto-fills every one-click WhatsApp button across the CRM.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>New Template</span>
        </button>
      </div>

      {/* Inline Editor Card */}
      {formOpen && (
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              {editing ? 'Edit Template' : 'Create WhatsApp Template'}
            </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label="Close editor"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="tpl-title" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Template Name *
                </label>
                <input
                  id="tpl-title"
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.TEMPLATE_TITLE_MAX}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Proposal Follow-Up"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div>
                <label htmlFor="tpl-cat" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Category
                </label>
                <select
                  id="tpl-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as TemplateCategory)}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                >
                  {TEMPLATE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label htmlFor="tpl-body" className="text-xs font-medium text-slate-700">
                  Message Body *
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  {PLACEHOLDERS.map((p) => (
                    <button
                      key={p.token}
                      type="button"
                      onClick={() => setBody((prev) => `${prev}${prev.endsWith(' ') || !prev ? '' : ' '}${p.token}`)}
                      className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-mono text-slate-700 transition-colors cursor-pointer"
                    >
                      +{p.label}
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                id="tpl-body"
                rows={4}
                required
                maxLength={FIELD_LIMITS.TEMPLATE_BODY_MAX}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-teal-600 resize-none"
              />
            </div>

            {/* Live Preview */}
            <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 space-y-1">
              <p className="text-xs font-medium text-emerald-900">
                Live preview for {sampleLead.name}
              </p>
              <p className="text-sm text-emerald-950 leading-relaxed whitespace-pre-wrap">
                {interpolateTemplate(body, sampleLead) || 'Type a message above to preview.'}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer min-h-[40px]">
                <input
                  type="checkbox"
                  checked={isDefault}
                  onChange={(e) => setIsDefault(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                />
                <span>Use as default for one-click WhatsApp</span>
              </label>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  {saving ? 'Saving...' : 'Save Template'}
                </button>
              </div>
            </div>
          </form>
        </section>
      )}

      {/* Template List */}
      {dataLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-44 bg-white border border-slate-200 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : templates.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900">No WhatsApp templates yet</p>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Save your most frequent intro, proposal, or follow-up scripts once — ReachFlow fills in
            each lead&apos;s name automatically when you tap WhatsApp.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 cursor-pointer"
          >
            Create First Template
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {templates.map((tpl) => (
            <article
              key={tpl.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold text-slate-900 truncate">
                      {tpl.title}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {tpl.category}
                      {tpl.isDefault && (
                        <>
                          {' · '}
                          <span className="text-emerald-700 font-semibold">
                            Default One-Click Script
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {tpl.body}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                {tpl.isDefault ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                    <Check className="w-3.5 h-3.5" />
                    Active Default
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleMakeDefault(tpl)}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Star className="w-3.5 h-3.5 text-amber-600" />
                    <span>Set as Default</span>
                  </button>
                )}

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(tpl)}
                    aria-label={`Edit ${tpl.title}`}
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(tpl)}
                    aria-label={`Delete ${tpl.title}`}
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-500 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
