'use client';

import React from 'react';
import { Phone, MessageCircle, ChevronDown } from 'lucide-react';
import { Lead } from '@/lib/types';
import {
  buildTelHref,
  buildWhatsAppHref,
  getDefaultWhatsAppMessage,
} from '@/lib/contact-actions';
import { logOutreachTouchpoint } from '@/lib/crm-service';
import { useCrm } from './CrmProvider';

interface QuickOutreachButtonsProps {
  lead: Pick<Lead, 'id' | 'name' | 'phone' | 'whatsappPhone' | 'company' | 'dealValue' | 'stage'>;
  fullLead?: Lead;
  compact?: boolean;
  showComposerTrigger?: boolean;
}

export function QuickOutreachButtons({
  lead,
  fullLead,
  compact = false,
  showComposerTrigger = false,
}: QuickOutreachButtonsProps) {
  const { user, templates, openWhatsAppComposer, showToast } = useCrm();

  const defaultMessage = getDefaultWhatsAppMessage(lead, templates);
  const telHref = buildTelHref(lead.phone);
  const waHref = buildWhatsAppHref(lead.phone, defaultMessage, lead.whatsappPhone);

  const handleLog = (channel: 'call' | 'whatsapp') => {
    if (!user) return;
    void logOutreachTouchpoint(user.uid, lead, channel).catch(() => {
      // Activity log errors should never block native Call / WhatsApp launch
    });
    showToast(
      channel === 'call'
        ? `Calling ${lead.name} — logged to timeline`
        : `Opening WhatsApp for ${lead.name} — logged`,
      'success'
    );
  };

  if (compact) {
    return (
      <div className="flex items-center gap-1.5 shrink-0">
        <a
          href={telHref}
          onClick={(e) => {
            e.stopPropagation();
            handleLog('call');
          }}
          aria-label={`Call ${lead.name}`}
          title={`Call ${lead.phone}`}
          className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] lg:min-h-[36px] lg:min-w-[36px] px-2.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 active:scale-[0.97] transition-all text-xs font-medium gap-1.5 whitespace-nowrap shrink-0"
        >
          <Phone className="w-4 h-4 shrink-0" />
          <span className="hidden xl:inline">Call</span>
        </a>

        <div className="inline-flex items-center shrink-0">
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              e.stopPropagation();
              handleLog('whatsapp');
            }}
            aria-label={`WhatsApp ${lead.name}`}
            title={`Message ${lead.name} on WhatsApp`}
            className={`inline-flex items-center justify-center min-h-[44px] min-w-[44px] lg:min-h-[36px] lg:min-w-[36px] px-2.5 bg-emerald-700 text-white hover:bg-emerald-800 active:scale-[0.97] transition-all text-xs font-medium gap-1.5 whitespace-nowrap shrink-0 ${
              showComposerTrigger && fullLead ? 'rounded-l-xl' : 'rounded-xl'
            }`}
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span className="hidden xl:inline">WhatsApp</span>
          </a>

          {showComposerTrigger && fullLead && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openWhatsAppComposer(fullLead);
              }}
              aria-label={`Choose WhatsApp template for ${lead.name}`}
              title="Choose WhatsApp message template"
              className="inline-flex items-center justify-center min-h-[44px] w-9 lg:min-h-[36px] lg:w-7 rounded-r-xl bg-emerald-800 text-emerald-50 hover:bg-emerald-900 border-l border-emerald-600/50 transition-colors cursor-pointer shrink-0"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 w-full sm:w-auto">
      <a
        href={telHref}
        onClick={(e) => {
          e.stopPropagation();
          handleLog('call');
        }}
        className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
      >
        <Phone className="w-4 h-4 shrink-0" />
        <span>Call</span>
      </a>

      <div className="flex-1 sm:flex-none inline-flex items-stretch">
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => {
            e.stopPropagation();
            handleLog('whatsapp');
          }}
          className={`flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 ${
            showComposerTrigger && fullLead ? 'rounded-l-xl' : 'rounded-xl'
          }`}
        >
          <MessageCircle className="w-4 h-4 shrink-0" />
          <span>WhatsApp</span>
        </a>
        {showComposerTrigger && fullLead && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openWhatsAppComposer(fullLead);
            }}
            aria-label={`Choose WhatsApp template for ${lead.name}`}
            title="Customize WhatsApp message"
            className="inline-flex items-center justify-center min-h-[44px] px-2.5 rounded-r-xl bg-emerald-800 text-emerald-50 hover:bg-emerald-900 border-l border-emerald-600/50 transition-colors cursor-pointer shrink-0"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
