'use client';

import {
  ActivityType,
  FollowUp,
  FollowUpChannel,
  FollowUpStatus,
  Lead,
  LeadActivity,
  LeadPriority,
  LeadSource,
  LeadStage,
  LEAD_PRIORITIES,
  LEAD_SOURCES,
  LEAD_STAGES,
  FOLLOWUP_CHANNELS,
  TEMPLATE_CATEGORIES,
  MessageTemplate,
  SheetInfo,
  TemplateCategory,
} from './types';

export const SHEET_TABS = {
  LEADS: 'Leads',
  FOLLOWUPS: 'FollowUps',
  TEMPLATES: 'Templates',
  ACTIVITIES: 'Activities',
} as const;

export const LEADS_HEADERS = [
  'ID',
  'Name',
  'Phone',
  'WhatsApp Phone',
  'Email',
  'Company',
  'Source',
  'Stage',
  'Priority',
  'Deal Value',
  'Notes',
  'Next Follow-Up',
  'Last Contacted',
  'Created At',
  'Updated At',
];

export const FOLLOWUPS_HEADERS = [
  'ID',
  'Lead ID',
  'Lead Name',
  'Lead Phone',
  'Title',
  'Channel',
  'Due At',
  'Status',
  'Notes',
  'Created At',
  'Updated At',
];

export const TEMPLATES_HEADERS = [
  'ID',
  'Title',
  'Category',
  'Body',
  'Is Default',
  'Created At',
  'Updated At',
];

export const ACTIVITIES_HEADERS = ['ID', 'Lead ID', 'Type', 'Summary', 'Created At'];

export class SheetsAuthExpiredError extends Error {
  constructor() {
    super('Your Google Sheets session expired. Click Sign in with Google to reconnect.');
    this.name = 'SheetsAuthExpiredError';
  }
}

async function googleFetchJson<T>(
  url: string,
  accessToken: string,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (res.status === 401) {
    throw new SheetsAuthExpiredError();
  }

  if (!res.ok) {
    let detail = `Google API request failed (${res.status})`;
    try {
      const errBody = (await res.json()) as { error?: { message?: string } };
      if (errBody?.error?.message) detail = errBody.error.message;
    } catch {
      // ignore JSON parse failure
    }
    throw new Error(detail);
  }

  return (await res.json()) as T;
}

function escapeSheetTitle(title: string): string {
  return `'${title.replace(/'/g, "''")}'`;
}

function normalizeStage(val: string | undefined): LeadStage {
  return LEAD_STAGES.includes(val as LeadStage) ? (val as LeadStage) : 'New';
}

function normalizeSource(val: string | undefined): LeadSource {
  return LEAD_SOURCES.includes(val as LeadSource) ? (val as LeadSource) : 'Other';
}

function normalizePriority(val: string | undefined): LeadPriority {
  return LEAD_PRIORITIES.includes(val as LeadPriority) ? (val as LeadPriority) : 'Medium';
}

function normalizeChannel(val: string | undefined): FollowUpChannel {
  return FOLLOWUP_CHANNELS.includes(val as FollowUpChannel)
    ? (val as FollowUpChannel)
    : 'WhatsApp';
}

function normalizeStatus(val: string | undefined): FollowUpStatus {
  return val === 'completed' ? 'completed' : 'pending';
}

function normalizeCategory(val: string | undefined): TemplateCategory {
  return TEMPLATE_CATEGORIES.includes(val as TemplateCategory)
    ? (val as TemplateCategory)
    : 'Follow-Up';
}

function normalizeActivityType(val: string | undefined): ActivityType {
  if (
    val === 'call' ||
    val === 'whatsapp' ||
    val === 'note' ||
    val === 'stage_change' ||
    val === 'followup_done'
  ) {
    return val;
  }
  return 'note';
}

export function leadToRow(lead: Lead): (string | number)[] {
  return [
    lead.id,
    lead.name,
    lead.phone,
    lead.whatsappPhone || '',
    lead.email || '',
    lead.company || '',
    lead.source,
    lead.stage,
    lead.priority,
    lead.dealValue || 0,
    lead.notes || '',
    lead.nextFollowUpAt || '',
    lead.lastContactedAt || '',
    lead.createdAt || '',
    lead.updatedAt || '',
  ];
}

export function rowToLead(row: string[], index: number): Lead | null {
  const id = (row[0] ?? '').trim();
  const name = (row[1] ?? '').trim();
  const phone = (row[2] ?? '').trim();
  if (!id && !name && !phone) return null;
  if (id === 'ID' && name === 'Name') return null;

  const dealRaw = Number(String(row[9] ?? '0').replace(/[^0-9.-]/g, ''));
  const nowIso = new Date().toISOString();

  return {
    id: id || `lead_sheet_${index}`,
    ownerId: 'sheets',
    name: name || 'Unnamed Lead',
    phone: phone || '',
    whatsappPhone: (row[3] ?? '').trim(),
    email: (row[4] ?? '').trim(),
    company: (row[5] ?? '').trim(),
    source: normalizeSource((row[6] ?? '').trim()),
    stage: normalizeStage((row[7] ?? '').trim()),
    priority: normalizePriority((row[8] ?? '').trim()),
    dealValue: Number.isFinite(dealRaw) && dealRaw >= 0 ? Math.round(dealRaw) : 0,
    notes: (row[10] ?? '').trim(),
    nextFollowUpAt: (row[11] ?? '').trim(),
    lastContactedAt: (row[12] ?? '').trim(),
    createdAt: (row[13] ?? '').trim() || nowIso,
    updatedAt: (row[14] ?? '').trim() || nowIso,
  };
}

export function followUpToRow(fup: FollowUp): string[] {
  return [
    fup.id,
    fup.leadId,
    fup.leadName,
    fup.leadPhone,
    fup.title,
    fup.channel,
    fup.dueAt,
    fup.status,
    fup.notes || '',
    fup.createdAt || '',
    fup.updatedAt || '',
  ];
}

export function rowToFollowUp(row: string[], index: number): FollowUp | null {
  const id = (row[0] ?? '').trim();
  const leadId = (row[1] ?? '').trim();
  const title = (row[4] ?? '').trim();
  if (!id && !leadId && !title) return null;
  if (id === 'ID' && leadId === 'Lead ID') return null;

  const nowIso = new Date().toISOString();
  return {
    id: id || `fup_sheet_${index}`,
    ownerId: 'sheets',
    leadId,
    leadName: (row[2] ?? '').trim() || 'Lead',
    leadPhone: (row[3] ?? '').trim(),
    title: title || 'Follow up',
    channel: normalizeChannel((row[5] ?? '').trim()),
    dueAt: (row[6] ?? '').trim() || nowIso,
    status: normalizeStatus((row[7] ?? '').trim()),
    notes: (row[8] ?? '').trim(),
    createdAt: (row[9] ?? '').trim() || nowIso,
    updatedAt: (row[10] ?? '').trim() || nowIso,
  };
}

export function templateToRow(tpl: MessageTemplate): (string | boolean)[] {
  return [
    tpl.id,
    tpl.title,
    tpl.category,
    tpl.body,
    tpl.isDefault ? 'TRUE' : 'FALSE',
    tpl.createdAt || '',
    tpl.updatedAt || '',
  ];
}

export function rowToTemplate(row: string[], index: number): MessageTemplate | null {
  const id = (row[0] ?? '').trim();
  const title = (row[1] ?? '').trim();
  const body = (row[3] ?? '').trim();
  if (!id && !title && !body) return null;
  if (id === 'ID' && title === 'Title') return null;

  const nowIso = new Date().toISOString();
  return {
    id: id || `tpl_sheet_${index}`,
    ownerId: 'sheets',
    title: title || 'Template',
    category: normalizeCategory((row[2] ?? '').trim()),
    body,
    isDefault: String(row[4] ?? '').toUpperCase() === 'TRUE',
    createdAt: (row[5] ?? '').trim() || nowIso,
    updatedAt: (row[6] ?? '').trim() || nowIso,
  };
}

export function activityToRow(act: LeadActivity): string[] {
  return [act.id, act.leadId, act.type, act.summary, act.createdAt || ''];
}

export function rowToActivity(row: string[], index: number): LeadActivity | null {
  const id = (row[0] ?? '').trim();
  const leadId = (row[1] ?? '').trim();
  const summary = (row[3] ?? '').trim();
  if (!id && !leadId && !summary) return null;
  if (id === 'ID' && leadId === 'Lead ID') return null;

  return {
    id: id || `act_sheet_${index}`,
    ownerId: 'sheets',
    leadId,
    type: normalizeActivityType((row[2] ?? '').trim()),
    summary: summary || 'Activity logged',
    createdAt: (row[4] ?? '').trim() || new Date().toISOString(),
  };
}

/**
 * List Google Sheets spreadsheets from the user's Google Drive.
 */
export async function listUserSpreadsheets(accessToken: string): Promise<SheetInfo[]> {
  const q = encodeURIComponent(
    "mimeType='application/vnd.google-apps.spreadsheet' and trashed=false"
  );
  const fields = encodeURIComponent('files(id,name,modifiedTime,webViewLink)');
  const url = `https://www.googleapis.com/drive/v3/files?q=${q}&fields=${fields}&orderBy=modifiedTime%20desc&pageSize=30`;

  const data = await googleFetchJson<{
    files?: Array<{
      id: string;
      name: string;
      modifiedTime?: string;
      webViewLink?: string;
    }>;
  }>(url, accessToken);

  return (data.files ?? []).map((f) => ({
    id: f.id,
    name: f.name,
    url: f.webViewLink || `https://docs.google.com/spreadsheets/d/${f.id}/edit`,
    modifiedTime: f.modifiedTime,
  }));
}

/**
 * Create a brand-new ReachFlow CRM Google Sheet with 4 structured tabs and frozen headers.
 */
export async function createCrmSpreadsheet(
  accessToken: string,
  title = 'ReachFlow CRM Leads'
): Promise<SheetInfo> {
  const createPayload = {
    properties: { title },
    sheets: [
      {
        properties: {
          title: SHEET_TABS.LEADS,
          gridProperties: { frozenRowCount: 1 },
        },
      },
      {
        properties: {
          title: SHEET_TABS.FOLLOWUPS,
          gridProperties: { frozenRowCount: 1 },
        },
      },
      {
        properties: {
          title: SHEET_TABS.TEMPLATES,
          gridProperties: { frozenRowCount: 1 },
        },
      },
      {
        properties: {
          title: SHEET_TABS.ACTIVITIES,
          gridProperties: { frozenRowCount: 1 },
        },
      },
    ],
  };

  const created = await googleFetchJson<{
    spreadsheetId: string;
    spreadsheetUrl?: string;
    properties?: { title?: string };
  }>('https://sheets.googleapis.com/v4/spreadsheets', accessToken, {
    method: 'POST',
    body: JSON.stringify(createPayload),
  });

  const spreadsheetId = created.spreadsheetId;

  // Write headers to all 4 tabs in one batchUpdate
  await googleFetchJson(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: [
          { range: `${escapeSheetTitle(SHEET_TABS.LEADS)}!A1:O1`, values: [LEADS_HEADERS] },
          { range: `${escapeSheetTitle(SHEET_TABS.FOLLOWUPS)}!A1:K1`, values: [FOLLOWUPS_HEADERS] },
          { range: `${escapeSheetTitle(SHEET_TABS.TEMPLATES)}!A1:G1`, values: [TEMPLATES_HEADERS] },
          {
            range: `${escapeSheetTitle(SHEET_TABS.ACTIVITIES)}!A1:E1`,
            values: [ACTIVITIES_HEADERS],
          },
        ],
      }),
    }
  );

  return {
    id: spreadsheetId,
    name: created.properties?.title || title,
    url: created.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
  };
}

/**
 * Inspects an existing Google Sheet's actual tab metadata (never assumes "Sheet1"),
 * creates any missing CRM tabs (Leads, FollowUps, Templates, Activities), and ensures headers exist.
 */
export async function prepareSpreadsheetStructure(
  accessToken: string,
  spreadsheetId: string
): Promise<SheetInfo> {
  const meta = await googleFetchJson<{
    spreadsheetId: string;
    spreadsheetUrl?: string;
    properties?: { title?: string };
    sheets?: Array<{ properties?: { sheetId?: number; title?: string } }>;
  }>(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=spreadsheetId,spreadsheetUrl,properties.title,sheets.properties(sheetId,title)`,
    accessToken
  );

  const existingTitles = new Set(
    (meta.sheets ?? [])
      .map((s) => s.properties?.title)
      .filter((t): t is string => Boolean(t))
  );

  const requiredTabs = [
    { name: SHEET_TABS.LEADS, headers: LEADS_HEADERS, lastCol: 'O' },
    { name: SHEET_TABS.FOLLOWUPS, headers: FOLLOWUPS_HEADERS, lastCol: 'K' },
    { name: SHEET_TABS.TEMPLATES, headers: TEMPLATES_HEADERS, lastCol: 'G' },
    { name: SHEET_TABS.ACTIVITIES, headers: ACTIVITIES_HEADERS, lastCol: 'E' },
  ];

  const missingRequests = requiredTabs
    .filter((tab) => !existingTitles.has(tab.name))
    .map((tab) => ({
      addSheet: {
        properties: {
          title: tab.name,
          gridProperties: { frozenRowCount: 1 },
        },
      },
    }));

  if (missingRequests.length > 0) {
    await googleFetchJson(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({ requests: missingRequests }),
      }
    );

    const headerWrites = requiredTabs
      .filter((tab) => !existingTitles.has(tab.name))
      .map((tab) => ({
        range: `${escapeSheetTitle(tab.name)}!A1:${tab.lastCol}1`,
        values: [tab.headers],
      }));

    if (headerWrites.length > 0) {
      await googleFetchJson(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`,
        accessToken,
        {
          method: 'POST',
          body: JSON.stringify({
            valueInputOption: 'USER_ENTERED',
            data: headerWrites,
          }),
        }
      );
    }
  }

  return {
    id: meta.spreadsheetId,
    name: meta.properties?.title || 'Connected Google Sheet',
    url: meta.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
  };
}

export interface CrmSheetDataset {
  leads: Lead[];
  followUps: FollowUp[];
  templates: MessageTemplate[];
  activities: LeadActivity[];
}

/**
 * Loads all 4 CRM tabs from the connected Google Sheet in a single batchGet request.
 */
export async function loadCrmDataFromSheet(
  accessToken: string,
  spreadsheetId: string
): Promise<CrmSheetDataset> {
  const ranges = [
    `${escapeSheetTitle(SHEET_TABS.LEADS)}!A1:O`,
    `${escapeSheetTitle(SHEET_TABS.FOLLOWUPS)}!A1:K`,
    `${escapeSheetTitle(SHEET_TABS.TEMPLATES)}!A1:G`,
    `${escapeSheetTitle(SHEET_TABS.ACTIVITIES)}!A1:E`,
  ]
    .map((r) => `ranges=${encodeURIComponent(r)}`)
    .join('&');

  const res = await googleFetchJson<{
    valueRanges?: Array<{ values?: string[][] }>;
  }>(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchGet?${ranges}`,
    accessToken
  );

  const valueRanges = res.valueRanges ?? [];
  const leadRows = valueRanges[0]?.values ?? [];
  const followUpRows = valueRanges[1]?.values ?? [];
  const templateRows = valueRanges[2]?.values ?? [];
  const activityRows = valueRanges[3]?.values ?? [];

  const leads = leadRows
    .map((row, i) => rowToLead(row, i))
    .filter((item): item is Lead => item !== null)
    .sort((a, b) => {
      const aTime = new Date(a.updatedAt || a.createdAt || 0).getTime();
      const bTime = new Date(b.updatedAt || b.createdAt || 0).getTime();
      return bTime - aTime;
    });

  const followUps = followUpRows
    .map((row, i) => rowToFollowUp(row, i))
    .filter((item): item is FollowUp => item !== null)
    .sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime());

  const templates = templateRows
    .map((row, i) => rowToTemplate(row, i))
    .filter((item): item is MessageTemplate => item !== null)
    .sort((a, b) => {
      if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });

  const activities = activityRows
    .map((row, i) => rowToActivity(row, i))
    .filter((item): item is LeadActivity => item !== null)
    .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());

  return { leads, followUps, templates, activities };
}

/**
 * Writes the complete, up-to-date contents of one or more CRM tabs into Google Sheets
 * (clears stale rows first so deletions and edits stay 100% in sync with zero orphan rows).
 */
export async function writeTabsToSheet(
  accessToken: string,
  spreadsheetId: string,
  payload: Partial<CrmSheetDataset>
): Promise<void> {
  const clearRanges: string[] = [];
  const updateData: Array<{ range: string; values: (string | number | boolean)[][] }> = [];

  if (payload.leads !== undefined) {
    clearRanges.push(`${escapeSheetTitle(SHEET_TABS.LEADS)}!A1:O`);
    updateData.push({
      range: `${escapeSheetTitle(SHEET_TABS.LEADS)}!A1`,
      values: [LEADS_HEADERS, ...payload.leads.map(leadToRow)],
    });
  }

  if (payload.followUps !== undefined) {
    clearRanges.push(`${escapeSheetTitle(SHEET_TABS.FOLLOWUPS)}!A1:K`);
    updateData.push({
      range: `${escapeSheetTitle(SHEET_TABS.FOLLOWUPS)}!A1`,
      values: [FOLLOWUPS_HEADERS, ...payload.followUps.map(followUpToRow)],
    });
  }

  if (payload.templates !== undefined) {
    clearRanges.push(`${escapeSheetTitle(SHEET_TABS.TEMPLATES)}!A1:G`);
    updateData.push({
      range: `${escapeSheetTitle(SHEET_TABS.TEMPLATES)}!A1`,
      values: [TEMPLATES_HEADERS, ...payload.templates.map(templateToRow)],
    });
  }

  if (payload.activities !== undefined) {
    clearRanges.push(`${escapeSheetTitle(SHEET_TABS.ACTIVITIES)}!A1:E`);
    updateData.push({
      range: `${escapeSheetTitle(SHEET_TABS.ACTIVITIES)}!A1`,
      values: [ACTIVITIES_HEADERS, ...payload.activities.map(activityToRow)],
    });
  }

  if (clearRanges.length === 0) return;

  await googleFetchJson(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchClear`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({ ranges: clearRanges }),
    }
  );

  await googleFetchJson(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: updateData,
      }),
    }
  );
}
