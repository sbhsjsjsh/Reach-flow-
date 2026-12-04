'use client';

import React, { useState } from 'react';
import { MessageCircle, Phone, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  buildTelHref,
  buildWhatsAppHref,
  getDefaultWhatsAppMessage,
  interpolateTemplate,
} from '@/lib/contact-actions';
import { logOutreachTouchpoint } from '@/lib/crm-service';
import { Lead } from '@/lib/types';
import { useCrm } from './CrmProvider';

export function WhatsAppComposerSheet() {
  const { whatsAppLead } = useCrm();

  return (
    <AnimatePresence>
      {whatsAppLead && (
        <WhatsAppComposerDialog key={whatsAppLead.id} whatsAppLead={whatsAppLead} />
      )}
    </AnimatePresence>
  );
}

function WhatsAppComposerDialog({ whatsAppLead }: { whatsAppLead: Lead }) {
  const { user, templates, closeWhatsAppComposer, showToast } = useCrm();

  const defaultTpl = templates.find((t) => t.isDefault) || templates[0];
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    defaultTpl ? defaultTpl.id : 'custom'
  );
  const [message, setMessage] = useState<string>(() =>
    defaultTpl
      ? interpolateTemplate(defaultTpl.body, whatsAppLead)
      : getDefaultWhatsAppMessage(whatsAppLead, [])
  );

  const waHref = buildWhatsAppHref(whatsAppLead.phone, message, whatsAppLead.whatsappPhone);
  const telHref = buildTelHref(whatsAppLead.phone);

  const handleTemplateSelect = (templateId: string) => {
    setSelectedTemplateId(templateId);
    const tpl = templates.find((t) => t.id === templateId);
    if (tpl) {
      setMessage(interpolateTemplate(tpl.body, whatsAppLead));
    }
  };

  const handleSendClick = () => {
    if (user) {
      const preview = message.trim().slice(0, 140);
      void logOutreachTouchpoint(
        user.uid,
        whatsAppLead,
        'whatsapp',
        preview ? `Sent WhatsApp message: "${preview}"` : `Opened WhatsApp chat with ${whatsAppLead.name}`
      ).catch(() => {});
    }
    showToast(`Opening WhatsApp for ${whatsAppLead.name}`, 'success');
    closeWhatsAppComposer();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={closeWhatsAppComposer}
          className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px]"
        />

        <motion.div
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="wa-composer-title"
          className="relative z-10 w-full sm:max-w-lg max-h-[90dvh] flex flex-col bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl overflow-hidden"
        >
          <div className="sm:hidden pt-3 pb-1 flex justify-center">
            <div className="w-10 h-1.5 rounded-full bg-slate-300" />
          </div>

          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
            <div className="min-w-0">
              <h2 id="wa-composer-title" className="text-lg font-semibold text-slate-900 truncate">
                WhatsApp {whatsAppLead.name}
              </h2>
              <p className="text-xs font-mono text-slate-500 mt-0.5">
                {whatsAppLead.whatsappPhone || whatsAppLead.phone}
                {whatsAppLead.company ? ` · ${whatsAppLead.company}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={closeWhatsAppComposer}
              aria-label="Close"
              className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
            {templates.length > 0 && (
              <div>
                <span className="block text-xs font-medium text-slate-700 mb-2">
                  Choose a saved script
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {templates.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleTemplateSelect(tpl.id)}
                      className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        selectedTemplateId === tpl.id
                          ? 'bg-emerald-50 border-emerald-600 text-emerald-900'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {tpl.title}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label htmlFor="wa-message-body" className="block text-xs font-medium text-slate-700 mb-1.5">
                Message Preview
              </label>
              <textarea
                id="wa-message-body"
                rows={5}
                value={message}
                onChange={(e) => {
                  setSelectedTemplateId('custom');
                  setMessage(e.target.value);
                }}
                placeholder="Type your WhatsApp message..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-600 resize-none"
              />
            </div>
          </div>

          <div className="px-5 py-4 border-t border-slate-200 bg-white flex items-center gap-2.5 pb-safe">
            <a
              href={telHref}
              onClick={() => {
                if (user) {
                  void logOutreachTouchpoint(user.uid, whatsAppLead, 'call').catch(() => {});
                }
                closeWhatsAppComposer();
              }}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 text-slate-900 text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Phone className="w-4 h-4" />
              <span>Call Instead</span>
            </a>

            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleSendClick}
              className="flex-1 min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-emerald-800 active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>Open in WhatsApp</span>
            </a>
          </div>
      </motion.div>
    </div>
  );
}
