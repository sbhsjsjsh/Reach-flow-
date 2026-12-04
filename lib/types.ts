import { Timestamp } from 'firebase/firestore';

export type LeadStage = 'New' | 'Contacted' | 'Qualified' | 'Proposal' | 'Won' | 'Lost';
export type LeadSource =
  | 'Website'
  | 'WhatsApp'
  | 'Referral'
  | 'Cold Call'
  | 'Social Media'
  | 'Walk-In'
  | 'Other';
export type LeadPriority = 'Low' | 'Medium' | 'High';
export type ActivityType = 'call' | 'whatsapp' | 'note' | 'stage_change' | 'followup_done';
export type FollowUpChannel = 'Call' | 'WhatsApp' | 'Email' | 'Meeting';
export type FollowUpStatus = 'pending' | 'completed';
export type TemplateCategory = 'First Touch' | 'Follow-Up' | 'Proposal' | 'Check-In' | 'Closing';

export const LEAD_STAGES: LeadStage[] = [
  'New',
  'Contacted',
  'Qualified',
  'Proposal',
  'Won',
  'Lost',
];

export const LEAD_SOURCES: LeadSource[] = [
  'WhatsApp',
  'Website',
  'Referral',
  'Cold Call',
  'Social Media',
  'Walk-In',
  'Other',
];

export const LEAD_PRIORITIES: LeadPriority[] = ['High', 'Medium', 'Low'];

export const FOLLOWUP_CHANNELS: FollowUpChannel[] = ['Call', 'WhatsApp', 'Email', 'Meeting'];

export const TEMPLATE_CATEGORIES: TemplateCategory[] = [
  'First Touch',
  'Follow-Up',
  'Proposal',
  'Check-In',
  'Closing',
];

/**
 * Verbatim validation boundaries synced with firebase-blueprint.json & firestore.rules
 */
export const FIELD_LIMITS = {
  NAME_MAX: 120,
  PHONE_MIN: 3,
  PHONE_MAX: 32,
  EMAIL_MAX: 160,
  COMPANY_MAX: 120,
  NOTES_MAX: 2000,
  FOLLOWUP_TITLE_MAX: 200,
  FOLLOWUP_NOTES_MAX: 1000,
  ACTIVITY_SUMMARY_MAX: 1000,
  TEMPLATE_TITLE_MAX: 80,
  TEMPLATE_BODY_MAX: 1000,
  ISO_DATE_MAX: 40,
  DEAL_VALUE_MAX: 1000000000,
  PHONE_PATTERN: /^[0-9+()\-\s]{3,32}$/,
} as const;

export interface Lead {
  id: string;
  ownerId: string;
  name: string;
  phone: string;
  whatsappPhone: string;
  email: string;
  company: string;
  source: LeadSource;
  stage: LeadStage;
  priority: LeadPriority;
  dealValue: number;
  notes: string;
  nextFollowUpAt: string;
  lastContactedAt: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface LeadInput {
  name: string;
  phone: string;
  whatsappPhone?: string;
  email?: string;
  company?: string;
  source: LeadSource;
  stage: LeadStage;
  priority: LeadPriority;
  dealValue: number;
  notes?: string;
  nextFollowUpAt?: string;
  lastContactedAt?: string;
}

export interface LeadActivity {
  id: string;
  ownerId: string;
  leadId: string;
  type: ActivityType;
  summary: string;
  createdAt?: Timestamp | null;
}

export interface FollowUp {
  id: string;
  ownerId: string;
  leadId: string;
  leadName: string;
  leadPhone: string;
  title: string;
  channel: FollowUpChannel;
  dueAt: string;
  status: FollowUpStatus;
  notes: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface FollowUpInput {
  leadId: string;
  leadName: string;
  leadPhone: string;
  title: string;
  channel: FollowUpChannel;
  dueAt: string;
  notes?: string;
}

export interface MessageTemplate {
  id: string;
  ownerId: string;
  title: string;
  category: TemplateCategory;
  body: string;
  isDefault: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface TemplateInput {
  title: string;
  category: TemplateCategory;
  body: string;
  isDefault: boolean;
}
