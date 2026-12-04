'use client';

import {
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
  writeBatch,
  Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  ActivityType,
  FIELD_LIMITS,
  FollowUp,
  FollowUpInput,
  Lead,
  LeadActivity,
  LeadInput,
  LeadStage,
  MessageTemplate,
  TemplateInput,
} from './types';
import { sanitizePhoneInput } from './contact-actions';

function clampString(val: string | undefined, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

function clampDealValue(val: number): number {
  if (!Number.isFinite(val) || val < 0) return 0;
  return Math.min(Math.round(val), FIELD_LIMITS.DEAL_VALUE_MAX);
}

function makeDocId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${rand}`;
}

export function subscribeToLeads(
  ownerId: string,
  onData: (leads: Lead[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'leads'), where('ownerId', '==', ownerId));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: Lead[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Lead, 'id'>),
      }));
      items.sort((a, b) => {
        const aTime = a.updatedAt?.toMillis?.() ?? a.createdAt?.toMillis?.() ?? 0;
        const bTime = b.updatedAt?.toMillis?.() ?? b.createdAt?.toMillis?.() ?? 0;
        return bTime - aTime;
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'leads');
      } catch (e) {
        if (onError && e instanceof Error) onError(e);
      }
    }
  );
}

export function subscribeToFollowUps(
  ownerId: string,
  onData: (followUps: FollowUp[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'followups'), where('ownerId', '==', ownerId));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: FollowUp[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<FollowUp, 'id'>),
      }));
      items.sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime());
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'followups');
      } catch (e) {
        if (onError && e instanceof Error) onError(e);
      }
    }
  );
}

export function subscribeToTemplates(
  ownerId: string,
  onData: (templates: MessageTemplate[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'templates'), where('ownerId', '==', ownerId));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: MessageTemplate[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<MessageTemplate, 'id'>),
      }));
      items.sort((a, b) => {
        if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
        const aTime = a.createdAt?.toMillis?.() ?? 0;
        const bTime = b.createdAt?.toMillis?.() ?? 0;
        return bTime - aTime;
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'templates');
      } catch (e) {
        if (onError && e instanceof Error) onError(e);
      }
    }
  );
}

export function subscribeToLeadActivities(
  ownerId: string,
  leadId: string,
  onData: (activities: LeadActivity[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `leads/${leadId}/activities`;
  const q = query(collection(db, 'leads', leadId, 'activities'), where('ownerId', '==', ownerId));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: LeadActivity[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<LeadActivity, 'id'>),
      }));
      items.sort((a, b) => {
        const aTime = a.createdAt?.toMillis?.() ?? Date.now();
        const bTime = b.createdAt?.toMillis?.() ?? Date.now();
        return bTime - aTime;
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        if (onError && e instanceof Error) onError(e);
      }
    }
  );
}

export async function createLead(ownerId: string, input: LeadInput): Promise<string> {
  const leadId = makeDocId('lead');
  const phone = sanitizePhoneInput(input.phone);
  const whatsappPhone = input.whatsappPhone ? sanitizePhoneInput(input.whatsappPhone) : '';

  if (!FIELD_LIMITS.PHONE_PATTERN.test(phone)) {
    throw new Error('Please enter a valid phone number (at least 3 digits).');
  }

  const payload = {
    ownerId,
    name: clampString(input.name, FIELD_LIMITS.NAME_MAX) || 'Unnamed Lead',
    phone,
    whatsappPhone: FIELD_LIMITS.PHONE_PATTERN.test(whatsappPhone) ? whatsappPhone : '',
    email: clampString(input.email, FIELD_LIMITS.EMAIL_MAX),
    company: clampString(input.company, FIELD_LIMITS.COMPANY_MAX),
    source: input.source,
    stage: input.stage,
    priority: input.priority,
    dealValue: clampDealValue(input.dealValue),
    notes: clampString(input.notes, FIELD_LIMITS.NOTES_MAX),
    nextFollowUpAt: clampString(input.nextFollowUpAt, FIELD_LIMITS.ISO_DATE_MAX),
    lastContactedAt: clampString(input.lastContactedAt, FIELD_LIMITS.ISO_DATE_MAX),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'leads', leadId), payload);
    return leadId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `leads/${leadId}`);
  }
}

export async function updateLeadDetails(
  leadId: string,
  input: LeadInput
): Promise<void> {
  const phone = sanitizePhoneInput(input.phone);
  const whatsappPhone = input.whatsappPhone ? sanitizePhoneInput(input.whatsappPhone) : '';

  if (!FIELD_LIMITS.PHONE_PATTERN.test(phone)) {
    throw new Error('Please enter a valid phone number (at least 3 digits).');
  }

  const updates = {
    name: clampString(input.name, FIELD_LIMITS.NAME_MAX) || 'Unnamed Lead',
    phone,
    whatsappPhone: FIELD_LIMITS.PHONE_PATTERN.test(whatsappPhone) ? whatsappPhone : '',
    email: clampString(input.email, FIELD_LIMITS.EMAIL_MAX),
    company: clampString(input.company, FIELD_LIMITS.COMPANY_MAX),
    source: input.source,
    stage: input.stage,
    priority: input.priority,
    dealValue: clampDealValue(input.dealValue),
    notes: clampString(input.notes, FIELD_LIMITS.NOTES_MAX),
    nextFollowUpAt: clampString(input.nextFollowUpAt, FIELD_LIMITS.ISO_DATE_MAX),
    lastContactedAt: clampString(input.lastContactedAt, FIELD_LIMITS.ISO_DATE_MAX),
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, 'leads', leadId), updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `leads/${leadId}`);
  }
}

export async function updateLeadStage(
  ownerId: string,
  leadId: string,
  previousStage: LeadStage,
  nextStage: LeadStage
): Promise<void> {
  if (previousStage === nextStage) return;
  try {
    await updateDoc(doc(db, 'leads', leadId), {
      stage: nextStage,
      updatedAt: serverTimestamp(),
    });
    await addLeadActivity(
      ownerId,
      leadId,
      'stage_change',
      `Moved stage from ${previousStage} to ${nextStage}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `leads/${leadId}`);
  }
}

export async function deleteLead(leadId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'leads', leadId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `leads/${leadId}`);
  }
}

export async function addLeadActivity(
  ownerId: string,
  leadId: string,
  type: ActivityType,
  summary: string
): Promise<void> {
  const activityId = makeDocId('act');
  const path = `leads/${leadId}/activities/${activityId}`;
  try {
    await setDoc(doc(db, 'leads', leadId, 'activities', activityId), {
      ownerId,
      leadId,
      type,
      summary: clampString(summary, FIELD_LIMITS.ACTIVITY_SUMMARY_MAX) || 'Logged activity',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function logOutreachTouchpoint(
  ownerId: string,
  lead: Pick<Lead, 'id' | 'stage' | 'name' | 'phone'>,
  channel: 'call' | 'whatsapp',
  customSummary?: string
): Promise<void> {
  const nowIso = new Date().toISOString();
  const nextStage: LeadStage = lead.stage === 'New' ? 'Contacted' : lead.stage;

  try {
    await updateDoc(doc(db, 'leads', lead.id), {
      lastContactedAt: nowIso,
      stage: nextStage,
      updatedAt: serverTimestamp(),
    });

    const summary =
      customSummary ||
      (channel === 'call'
        ? `Initiated one-click phone call to ${lead.phone}`
        : `Opened one-click WhatsApp chat with ${lead.name}`);

    await addLeadActivity(ownerId, lead.id, channel, summary);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `leads/${lead.id}`);
  }
}

export async function createFollowUp(ownerId: string, input: FollowUpInput): Promise<string> {
  const followupId = makeDocId('fup');
  const leadPhone = sanitizePhoneInput(input.leadPhone);
  const dueAt = clampString(input.dueAt, FIELD_LIMITS.ISO_DATE_MAX);

  try {
    await setDoc(doc(db, 'followups', followupId), {
      ownerId,
      leadId: input.leadId,
      leadName: clampString(input.leadName, FIELD_LIMITS.NAME_MAX) || 'Lead',
      leadPhone,
      title: clampString(input.title, FIELD_LIMITS.FOLLOWUP_TITLE_MAX) || 'Follow up',
      channel: input.channel,
      dueAt,
      status: 'pending',
      notes: clampString(input.notes, FIELD_LIMITS.FOLLOWUP_NOTES_MAX),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Keep lead's nextFollowUpAt synced for quick scanning
    await updateDoc(doc(db, 'leads', input.leadId), {
      nextFollowUpAt: dueAt,
      updatedAt: serverTimestamp(),
    });

    return followupId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `followups/${followupId}`);
  }
}

export async function rescheduleFollowUp(
  followupId: string,
  leadId: string,
  newDueAt: string
): Promise<void> {
  const dueAt = clampString(newDueAt, FIELD_LIMITS.ISO_DATE_MAX);
  try {
    await updateDoc(doc(db, 'followups', followupId), {
      dueAt,
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'leads', leadId), {
      nextFollowUpAt: dueAt,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `followups/${followupId}`);
  }
}

export async function completeFollowUp(ownerId: string, followUp: FollowUp): Promise<void> {
  try {
    await updateDoc(doc(db, 'followups', followUp.id), {
      status: 'completed',
      updatedAt: serverTimestamp(),
    });
    await addLeadActivity(
      ownerId,
      followUp.leadId,
      'followup_done',
      `Completed follow-up: ${followUp.title}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `followups/${followUp.id}`);
  }
}

export async function deleteFollowUp(followupId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'followups', followupId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `followups/${followupId}`);
  }
}

export async function createTemplate(
  ownerId: string,
  input: TemplateInput,
  existingTemplates: MessageTemplate[]
): Promise<string> {
  const templateId = makeDocId('tpl');
  try {
    if (input.isDefault) {
      const batch = writeBatch(db);
      for (const tpl of existingTemplates) {
        if (tpl.isDefault) {
          batch.update(doc(db, 'templates', tpl.id), {
            isDefault: false,
            updatedAt: serverTimestamp(),
          });
        }
      }
      await batch.commit();
    }

    await setDoc(doc(db, 'templates', templateId), {
      ownerId,
      title: clampString(input.title, FIELD_LIMITS.TEMPLATE_TITLE_MAX) || 'Template',
      category: input.category,
      body: clampString(input.body, FIELD_LIMITS.TEMPLATE_BODY_MAX),
      isDefault: Boolean(input.isDefault),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return templateId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `templates/${templateId}`);
  }
}

export async function updateTemplate(
  templateId: string,
  input: TemplateInput,
  existingTemplates: MessageTemplate[]
): Promise<void> {
  try {
    if (input.isDefault) {
      const batch = writeBatch(db);
      for (const tpl of existingTemplates) {
        if (tpl.id !== templateId && tpl.isDefault) {
          batch.update(doc(db, 'templates', tpl.id), {
            isDefault: false,
            updatedAt: serverTimestamp(),
          });
        }
      }
      await batch.commit();
    }

    await updateDoc(doc(db, 'templates', templateId), {
      title: clampString(input.title, FIELD_LIMITS.TEMPLATE_TITLE_MAX) || 'Template',
      category: input.category,
      body: clampString(input.body, FIELD_LIMITS.TEMPLATE_BODY_MAX),
      isDefault: Boolean(input.isDefault),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `templates/${templateId}`);
  }
}

export async function setDefaultTemplate(
  templateId: string,
  existingTemplates: MessageTemplate[]
): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const tpl of existingTemplates) {
      const shouldBeDefault = tpl.id === templateId;
      if (tpl.isDefault !== shouldBeDefault) {
        batch.update(doc(db, 'templates', tpl.id), {
          isDefault: shouldBeDefault,
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `templates/${templateId}`);
  }
}

export async function deleteTemplate(templateId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'templates', templateId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `templates/${templateId}`);
  }
}

/**
 * Seeds a realistic starter workspace (leads, follow-ups, WhatsApp templates)
 * on user click so first-time users can immediately experience every workflow.
 */
export async function seedStarterWorkspace(ownerId: string): Promise<void> {
  const now = new Date();
  const hoursFromNow = (h: number) => new Date(now.getTime() + h * 3600000).toISOString();

  const starterTemplates: TemplateInput[] = [
    {
      title: 'Quick Intro & Availability',
      category: 'First Touch',
      body: 'Hi {{firstName}}, thanks for reaching out! I wanted to check in regarding {{company}} — do you have 5 minutes today for a quick call?',
      isDefault: true,
    },
    {
      title: 'Proposal Follow-Up',
      category: 'Proposal',
      body: 'Hi {{firstName}}, just checking in on the {{dealValue}} proposal we shared for {{company}}. Happy to answer any questions or walk through it on a quick call.',
      isDefault: false,
    },
    {
      title: 'Gentle Check-In',
      category: 'Check-In',
      body: 'Hi {{firstName}}, hope your week is going well! Wanted to keep this at the top of your inbox in case timing is better now.',
      isDefault: false,
    },
  ];

  const starterLeads: Array<{
    lead: LeadInput;
    followUp?: { title: string; channel: 'Call' | 'WhatsApp'; dueAt: string; notes: string };
  }> = [
    {
      lead: {
        name: 'Maya Patel',
        phone: '+1 415 555 0148',
        whatsappPhone: '',
        email: 'maya@verveinteriors.com',
        company: 'Verve Interiors',
        source: 'WhatsApp',
        stage: 'Proposal',
        priority: 'High',
        dealValue: 4800,
        notes: 'Requested revised timeline and payment milestone breakdown before Friday.',
        nextFollowUpAt: hoursFromNow(-3),
        lastContactedAt: hoursFromNow(-26),
      },
      followUp: {
        title: 'Confirm revised proposal & timeline',
        channel: 'WhatsApp',
        dueAt: hoursFromNow(-3),
        notes: 'Send quick WhatsApp message to confirm receipt of updated quote.',
      },
    },
    {
      lead: {
        name: 'Daniel Brooks',
        phone: '+1 312 555 0194',
        whatsappPhone: '',
        email: 'dbrooks@northstarlogistics.io',
        company: 'Northstar Logistics',
        source: 'Referral',
        stage: 'Qualified',
        priority: 'High',
        dealValue: 12500,
        notes: 'Referred by Hannah. Looking to roll out for 15 field reps next month.',
        nextFollowUpAt: hoursFromNow(2),
        lastContactedAt: hoursFromNow(-18),
      },
      followUp: {
        title: 'Discovery call on team onboarding',
        channel: 'Call',
        dueAt: hoursFromNow(2),
        notes: 'Cover pricing tiers and mobile setup timeline.',
      },
    },
    {
      lead: {
        name: 'Sofia Alverez',
        phone: '+1 646 555 0172',
        whatsappPhone: '',
        email: 'sofia@solarisdental.com',
        company: 'Solaris Dental Group',
        source: 'Website',
        stage: 'New',
        priority: 'Medium',
        dealValue: 3200,
        notes: 'Submitted inquiry form asking about two clinic locations.',
        nextFollowUpAt: hoursFromNow(4),
        lastContactedAt: '',
      },
      followUp: {
        title: 'First touch intro message',
        channel: 'WhatsApp',
        dueAt: hoursFromNow(4),
        notes: 'Introduce yourself and offer a quick 10-minute walkthrough.',
      },
    },
    {
      lead: {
        name: 'Tariq Hassan',
        phone: '+44 7700 900412',
        whatsappPhone: '',
        email: 'tariq@amberroasters.co.uk',
        company: 'Amber Coffee Roasters',
        source: 'Social Media',
        stage: 'Contacted',
        priority: 'Medium',
        dealValue: 6400,
        notes: 'Interested in wholesale subscription package. Asked to reconnect tomorrow.',
        nextFollowUpAt: hoursFromNow(24),
        lastContactedAt: hoursFromNow(-5),
      },
      followUp: {
        title: 'Send wholesale pricing sheet',
        channel: 'WhatsApp',
        dueAt: hoursFromNow(24),
        notes: 'Share updated PDF tiers over WhatsApp.',
      },
    },
    {
      lead: {
        name: 'Claire Bennett',
        phone: '+1 206 555 0136',
        whatsappPhone: '',
        email: 'claire@cedarhealth.org',
        company: 'Cedar Health Clinic',
        source: 'Referral',
        stage: 'Won',
        priority: 'Low',
        dealValue: 8900,
        notes: 'Signed annual agreement. Kickoff call complete.',
        nextFollowUpAt: '',
        lastContactedAt: hoursFromNow(-48),
      },
    },
  ];

  // Create templates first
  for (const tpl of starterTemplates) {
    await createTemplate(ownerId, tpl, []);
  }

  // Create leads sequentially so follow-ups can safely verify parent existence in Firestore rules
  for (const item of starterLeads) {
    const leadId = await createLead(ownerId, item.lead);
    if (item.followUp) {
      await createFollowUp(ownerId, {
        leadId,
        leadName: item.lead.name,
        leadPhone: item.lead.phone,
        title: item.followUp.title,
        channel: item.followUp.channel,
        dueAt: item.followUp.dueAt,
        notes: item.followUp.notes,
      });
    }
  }
}

// Keep unused import lint clean if addDoc is omitted
export { addDoc };
