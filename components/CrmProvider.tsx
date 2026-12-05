'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { User } from 'firebase/auth';
import { AlertTriangle, FileSpreadsheet, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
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
  SheetInfo,
  TemplateInput,
} from '@/lib/types';
import { sanitizePhoneInput } from '@/lib/contact-actions';
import {
  clearGoogleAccessToken,
  connectGoogleWorkspace,
  disconnectGoogleWorkspace,
  getGoogleAccessToken,
  initGoogleWorkspaceAuth,
} from '@/lib/google-sheets-auth';
import {
  CrmSheetDataset,
  SheetsAuthExpiredError,
  createCrmSpreadsheet,
  listUserSpreadsheets,
  loadCrmDataFromSheet,
  prepareSpreadsheetStructure,
  writeTabsToSheet,
} from '@/lib/google-sheets-service';

const LOCAL_DATA_KEY = 'reachflow_crm_workspace_v1';
const SHEET_META_KEY = 'reachflow_sheet_meta_v1';

interface ToastState {
  id: number;
  message: string;
  tone: 'default' | 'success' | 'error';
}

interface ConfirmDialogState {
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  resolve: (confirmed: boolean) => void;
}

function clampString(val: string | undefined, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

function clampDealValue(val: number): number {
  if (!Number.isFinite(val) || val < 0) return 0;
  return Math.min(Math.round(val), FIELD_LIMITS.DEAL_VALUE_MAX);
}

function makeId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 9)}`;
  return `${prefix}_${rand}`;
}

function readLocalDataset(): CrmSheetDataset {
  if (typeof window === 'undefined') {
    return { leads: [], followUps: [], templates: [], activities: [] };
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_DATA_KEY);
    if (!raw) return { leads: [], followUps: [], templates: [], activities: [] };
    const parsed = JSON.parse(raw) as Partial<CrmSheetDataset>;
    return {
      leads: Array.isArray(parsed.leads) ? parsed.leads : [],
      followUps: Array.isArray(parsed.followUps) ? parsed.followUps : [],
      templates: Array.isArray(parsed.templates) ? parsed.templates : [],
      activities: Array.isArray(parsed.activities) ? parsed.activities : [],
    };
  } catch {
    return { leads: [], followUps: [], templates: [], activities: [] };
  }
}

function saveLocalDataset(dataset: CrmSheetDataset): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_DATA_KEY, JSON.stringify(dataset));
  } catch {
    // ignore quota errors
  }
}

function readSavedSheetMeta(): SheetInfo | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SHEET_META_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SheetInfo>;
    if (parsed.id && parsed.name && parsed.url) {
      return { id: parsed.id, name: parsed.name, url: parsed.url };
    }
    return null;
  } catch {
    return null;
  }
}

function saveSheetMeta(sheet: SheetInfo | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!sheet) {
      window.localStorage.removeItem(SHEET_META_KEY);
    } else {
      window.localStorage.setItem(SHEET_META_KEY, JSON.stringify(sheet));
    }
  } catch {
    // ignore storage error
  }
}

export interface CrmContextValue {
  leads: Lead[];
  followUps: FollowUp[];
  templates: MessageTemplate[];
  activities: LeadActivity[];
  dataLoading: boolean;
  seeding: boolean;

  // Google Sheets integration state
  googleUser: User | null;
  googleConnected: boolean;
  sheetInfo: SheetInfo | null;
  sheetSyncing: boolean;
  pendingSheetSyncCount: number;
  sheetModalOpen: boolean;
  openSheetModal: () => void;
  closeSheetModal: () => void;
  connectGoogle: () => Promise<boolean>;
  disconnectGoogle: () => Promise<void>;
  listAvailableSheets: () => Promise<SheetInfo[]>;
  createNewSheet: (title?: string) => Promise<void>;
  selectExistingSheet: (sheetId: string) => Promise<void>;
  refreshFromSheet: () => Promise<void>;
  pushAllToSheet: () => Promise<void>;
  unlinkSheet: () => void;

  // Unified CRM mutations (automatically sync to Google Sheets when connected)
  addLead: (input: LeadInput, firstFollowUp?: Omit<FollowUpInput, 'leadId'> | null) => Promise<string | null>;
  editLead: (leadId: string, input: LeadInput) => Promise<boolean>;
  changeLeadStage: (leadId: string, nextStage: LeadStage) => Promise<boolean>;
  removeLead: (leadId: string) => Promise<boolean>;
  addActivity: (leadId: string, type: ActivityType, summary: string) => Promise<boolean>;
  logOutreach: (
    lead: Pick<Lead, 'id' | 'stage' | 'name' | 'phone'>,
    channel: 'call' | 'whatsapp',
    customSummary?: string
  ) => void;
  addFollowUp: (input: FollowUpInput) => Promise<string | null>;
  snoozeFollowUp: (followupId: string, leadId: string, newDueAt: string) => Promise<boolean>;
  markFollowUpComplete: (followUp: FollowUp) => Promise<boolean>;
  removeFollowUp: (followupId: string) => Promise<boolean>;
  addTemplate: (input: TemplateInput) => Promise<string | null>;
  editTemplate: (templateId: string, input: TemplateInput) => Promise<boolean>;
  makeDefaultTemplate: (templateId: string) => Promise<boolean>;
  removeTemplate: (templateId: string) => Promise<boolean>;
  loadStarterData: () => Promise<void>;

  // Global interactive sheets
  leadSheetOpen: boolean;
  editingLead: Lead | null;
  openAddLead: () => void;
  openEditLead: (lead: Lead) => void;
  closeLeadSheet: () => void;

  followUpSheetOpen: boolean;
  followUpPresetLead: Lead | null;
  openScheduleFollowUp: (lead?: Lead | null) => void;
  closeFollowUpSheet: () => void;

  whatsAppLead: Lead | null;
  openWhatsAppComposer: (lead: Lead) => void;
  closeWhatsAppComposer: () => void;

  showToast: (message: string, tone?: 'default' | 'success' | 'error') => void;
}

const CrmContext = createContext<CrmContextValue | null>(null);

export function CrmProvider({ children }: { children: React.ReactNode }) {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [templates, setTemplates] = useState<MessageTemplate[]>([]);
  const [activities, setActivities] = useState<LeadActivity[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [googleConnected, setGoogleConnected] = useState(false);
  const [sheetInfo, setSheetInfo] = useState<SheetInfo | null>(null);
  const [sheetSyncing, setSheetSyncing] = useState(false);
  const [pendingSheetSyncCount, setPendingSheetSyncCount] = useState(0);
  const [sheetModalOpen, setSheetModalOpen] = useState(false);

  const [seeding, setSeeding] = useState(false);
  const [leadSheetOpen, setLeadSheetOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [followUpSheetOpen, setFollowUpSheetOpen] = useState(false);
  const [followUpPresetLead, setFollowUpPresetLead] = useState<Lead | null>(null);
  const [whatsAppLead, setWhatsAppLead] = useState<Lead | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(null);

  // Refs for latest state inside async callbacks
  const datasetRef = useRef<CrmSheetDataset>({
    leads: [],
    followUps: [],
    templates: [],
    activities: [],
  });
  const sheetInfoRef = useRef<SheetInfo | null>(null);

  useEffect(() => {
    datasetRef.current = { leads, followUps, templates, activities };
  }, [leads, followUps, templates, activities]);

  useEffect(() => {
    sheetInfoRef.current = sheetInfo;
  }, [sheetInfo]);

  const showToast = useCallback(
    (message: string, tone: 'default' | 'success' | 'error' = 'default') => {
      const id = Date.now();
      setToast({ id, message, tone });
      window.setTimeout(() => {
        setToast((prev) => (prev && prev.id === id ? null : prev));
      }, 3400);
    },
    []
  );

  const requestSheetConfirmation = useCallback(
    (options: {
      title: string;
      description: string;
      confirmLabel?: string;
      destructive?: boolean;
    }): Promise<boolean> => {
      return new Promise((resolve) => {
        setConfirmState({
          title: options.title,
          description: options.description,
          confirmLabel: options.confirmLabel || 'Confirm & Update Sheet',
          destructive: options.destructive,
          resolve,
        });
      });
    },
    []
  );

  const applyDataset = useCallback((next: CrmSheetDataset) => {
    datasetRef.current = next;
    setLeads(next.leads);
    setFollowUps(next.followUps);
    setTemplates(next.templates);
    setActivities(next.activities);
    saveLocalDataset(next);
  }, []);

  // Hydrate initial local data and saved sheet metadata once on client mount
  useEffect(() => {
    let active = true;

    Promise.resolve().then(() => {
      if (!active) return;
      const initial = readLocalDataset();
      datasetRef.current = initial;
      setLeads(initial.leads);
      setFollowUps(initial.followUps);
      setTemplates(initial.templates);
      setActivities(initial.activities);

      const savedSheet = readSavedSheetMeta();
      if (savedSheet) {
        sheetInfoRef.current = savedSheet;
        setSheetInfo(savedSheet);
      }
      setHydrated(true);
    });

    const unsub = initGoogleWorkspaceAuth(
      (user) => {
        setGoogleUser(user);
        setGoogleConnected(true);
      },
      (user) => {
        setGoogleUser(user);
        setGoogleConnected(false);
      }
    );
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const handleSheetsError = useCallback(
    (err: unknown, fallbackMessage: string) => {
      if (err instanceof SheetsAuthExpiredError) {
        clearGoogleAccessToken();
        setGoogleConnected(false);
        setSheetModalOpen(true);
        showToast(err.message, 'error');
        return;
      }
      showToast(err instanceof Error ? err.message : fallbackMessage, 'error');
    },
    [showToast]
  );

  const syncPartialToSheetIfConnected = useCallback(
    async (
      partial: Partial<CrmSheetDataset>,
      confirmOptions: {
        title: string;
        description: string;
        confirmLabel?: string;
        destructive?: boolean;
      }
    ): Promise<boolean> => {
      const token = getGoogleAccessToken();
      const activeSheet = sheetInfoRef.current;

      if (!token || !activeSheet) {
        return true;
      }

      const confirmed = await requestSheetConfirmation({
        title: confirmOptions.title,
        description: `${confirmOptions.description} (Google Sheet: "${activeSheet.name}")`,
        confirmLabel: confirmOptions.confirmLabel,
        destructive: confirmOptions.destructive,
      });

      if (!confirmed) return false;

      setSheetSyncing(true);
      try {
        await writeTabsToSheet(token, activeSheet.id, partial);
        setPendingSheetSyncCount(0);
        return true;
      } catch (err) {
        handleSheetsError(err, 'Could not sync changes to Google Sheets.');
        return false;
      } finally {
        setSheetSyncing(false);
      }
    },
    [handleSheetsError, requestSheetConfirmation]
  );

  const loadFromConnectedSheet = useCallback(
    async (token: string, targetSheet: SheetInfo, silent = false) => {
      setSheetSyncing(true);
      try {
        const prepared = await prepareSpreadsheetStructure(token, targetSheet.id);
        setSheetInfo(prepared);
        sheetInfoRef.current = prepared;
        saveSheetMeta(prepared);

        const remoteData = await loadCrmDataFromSheet(token, prepared.id);
        applyDataset(remoteData);
        setPendingSheetSyncCount(0);

        if (!silent) {
          showToast(
            `Synced ${remoteData.leads.length} lead(s) from "${prepared.name}"`,
            'success'
          );
        }
      } catch (err) {
        handleSheetsError(err, 'Could not read data from Google Sheets.');
      } finally {
        setSheetSyncing(false);
      }
    },
    [applyDataset, handleSheetsError, showToast]
  );

  const connectGoogle = useCallback(async (): Promise<boolean> => {
    try {
      const { user, accessToken } = await connectGoogleWorkspace();
      setGoogleUser(user);
      setGoogleConnected(true);
      showToast('Connected to Google Sheets', 'success');

      const remembered = sheetInfoRef.current;
      if (remembered) {
        await loadFromConnectedSheet(accessToken, remembered);
      }
      return true;
    } catch (err) {
      const message =
        err instanceof Error && err.message.includes('popup-closed-by-user')
          ? 'Google sign-in popup was closed.'
          : err instanceof Error
            ? err.message
            : 'Could not connect Google Sheets.';
      showToast(message, 'error');
      return false;
    }
  }, [loadFromConnectedSheet, showToast]);

  const disconnectGoogle = useCallback(async () => {
    try {
      await disconnectGoogleWorkspace();
      setGoogleUser(null);
      setGoogleConnected(false);
      showToast('Disconnected from Google Sheets');
    } catch {
      showToast('Could not disconnect Google account.', 'error');
    }
  }, [showToast]);

  const listAvailableSheets = useCallback(async (): Promise<SheetInfo[]> => {
    const token = getGoogleAccessToken();
    if (!token) {
      throw new SheetsAuthExpiredError();
    }
    return listUserSpreadsheets(token);
  }, []);

  const createNewSheet = useCallback(
    async (title = 'ReachFlow CRM Leads') => {
      const token = getGoogleAccessToken();
      if (!token) {
        setSheetModalOpen(true);
        showToast('Sign in with Google first to create a spreadsheet.', 'error');
        return;
      }

      setSheetSyncing(true);
      try {
        const created = await createCrmSpreadsheet(token, title);
        setSheetInfo(created);
        sheetInfoRef.current = created;
        saveSheetMeta(created);

        const current = datasetRef.current;
        const hasLocalRecords =
          current.leads.length > 0 ||
          current.followUps.length > 0 ||
          current.templates.length > 0;

        if (hasLocalRecords) {
          const shouldPush = await requestSheetConfirmation({
            title: 'Copy existing CRM data to new Google Sheet?',
            description: `Upload ${current.leads.length} lead(s), ${current.followUps.length} follow-up(s), and ${current.templates.length} template(s) into "${created.name}"?`,
            confirmLabel: 'Upload to Sheet',
          });
          if (shouldPush) {
            await writeTabsToSheet(token, created.id, current);
            setPendingSheetSyncCount(0);
            showToast(`Created "${created.name}" and synced all leads`, 'success');
          } else {
            showToast(`Created "${created.name}" — ready for new leads`, 'success');
          }
        } else {
          showToast(`Created "${created.name}" in Google Drive`, 'success');
        }
        setSheetModalOpen(false);
      } catch (err) {
        handleSheetsError(err, 'Could not create Google Sheet.');
      } finally {
        setSheetSyncing(false);
      }
    },
    [handleSheetsError, requestSheetConfirmation, showToast]
  );

  const selectExistingSheet = useCallback(
    async (sheetId: string) => {
      const token = getGoogleAccessToken();
      if (!token) {
        setSheetModalOpen(true);
        showToast('Sign in with Google first to select a spreadsheet.', 'error');
        return;
      }

      const trimmedId = sheetId.trim();
      const urlMatch = trimmedId.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
      const resolvedId = urlMatch ? urlMatch[1] : trimmedId;

      if (!resolvedId) {
        showToast('Please select a valid Google Sheet.', 'error');
        return;
      }

      await loadFromConnectedSheet(token, {
        id: resolvedId,
        name: 'Selected Google Sheet',
        url: `https://docs.google.com/spreadsheets/d/${resolvedId}/edit`,
      });
      setSheetModalOpen(false);
    },
    [loadFromConnectedSheet, showToast]
  );

  const refreshFromSheet = useCallback(async () => {
    const token = getGoogleAccessToken();
    const activeSheet = sheetInfoRef.current;
    if (!token || !activeSheet) {
      setSheetModalOpen(true);
      return;
    }
    await loadFromConnectedSheet(token, activeSheet);
  }, [loadFromConnectedSheet]);

  const pushAllToSheet = useCallback(async () => {
    const token = getGoogleAccessToken();
    const activeSheet = sheetInfoRef.current;
    if (!token || !activeSheet) {
      setSheetModalOpen(true);
      return;
    }

    const current = datasetRef.current;
    const confirmed = await requestSheetConfirmation({
      title: 'Sync all CRM data to Google Sheets?',
      description: `Update "${activeSheet.name}" with ${current.leads.length} lead(s), ${current.followUps.length} follow-up(s), ${current.templates.length} template(s), and ${current.activities.length} activity log(s)?`,
      confirmLabel: 'Sync to Google Sheets',
    });

    if (!confirmed) return;

    setSheetSyncing(true);
    try {
      await prepareSpreadsheetStructure(token, activeSheet.id);
      await writeTabsToSheet(token, activeSheet.id, current);
      setPendingSheetSyncCount(0);
      showToast(`All CRM data saved to "${activeSheet.name}"`, 'success');
    } catch (err) {
      handleSheetsError(err, 'Failed to sync CRM data to Google Sheets.');
    } finally {
      setSheetSyncing(false);
    }
  }, [handleSheetsError, requestSheetConfirmation, showToast]);

  const unlinkSheet = useCallback(() => {
    setSheetInfo(null);
    sheetInfoRef.current = null;
    saveSheetMeta(null);
    showToast('Unlinked spreadsheet');
  }, [showToast]);

  // --- Unified CRM Actions ---

  const addLead = useCallback(
    async (
      input: LeadInput,
      firstFollowUp?: Omit<FollowUpInput, 'leadId'> | null
    ): Promise<string | null> => {
      const phone = sanitizePhoneInput(input.phone);
      const whatsappPhone = input.whatsappPhone ? sanitizePhoneInput(input.whatsappPhone) : '';
      if (!FIELD_LIMITS.PHONE_PATTERN.test(phone)) {
        throw new Error('Please enter a valid phone number (at least 3 digits).');
      }

      const nowIso = new Date().toISOString();
      const leadId = makeId('lead');
      const newLead: Lead = {
        id: leadId,
        ownerId: 'sheets',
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
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const current = datasetRef.current;
      const nextLeads = [newLead, ...current.leads];
      let nextFollowUps = current.followUps;

      if (firstFollowUp) {
        const newFollowUp: FollowUp = {
          id: makeId('fup'),
          ownerId: 'sheets',
          leadId,
          leadName: newLead.name,
          leadPhone: newLead.phone,
          title: clampString(firstFollowUp.title, FIELD_LIMITS.FOLLOWUP_TITLE_MAX) || 'Follow up',
          channel: firstFollowUp.channel,
          dueAt: clampString(firstFollowUp.dueAt, FIELD_LIMITS.ISO_DATE_MAX),
          status: 'pending',
          notes: clampString(firstFollowUp.notes, FIELD_LIMITS.FOLLOWUP_NOTES_MAX),
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        nextFollowUps = [...current.followUps, newFollowUp].sort(
          (a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime()
        );
      }

      const ok = await syncPartialToSheetIfConnected(
        firstFollowUp ? { leads: nextLeads, followUps: nextFollowUps } : { leads: nextLeads },
        {
          title: 'Save new lead to Google Sheets?',
          description: `Add "${newLead.name}" (${newLead.phone}) to the Leads tab${firstFollowUp ? ' and schedule their first follow-up' : ''}.`,
          confirmLabel: 'Save to Sheet',
        }
      );

      if (!ok) return null;

      applyDataset({
        ...current,
        leads: nextLeads,
        followUps: nextFollowUps,
      });
      return leadId;
    },
    [applyDataset, syncPartialToSheetIfConnected]
  );

  const editLead = useCallback(
    async (leadId: string, input: LeadInput): Promise<boolean> => {
      const phone = sanitizePhoneInput(input.phone);
      const whatsappPhone = input.whatsappPhone ? sanitizePhoneInput(input.whatsappPhone) : '';
      if (!FIELD_LIMITS.PHONE_PATTERN.test(phone)) {
        throw new Error('Please enter a valid phone number (at least 3 digits).');
      }

      const nowIso = new Date().toISOString();
      const current = datasetRef.current;
      const cleanName = clampString(input.name, FIELD_LIMITS.NAME_MAX) || 'Unnamed Lead';

      const nextLeads = current.leads.map((lead) =>
        lead.id === leadId
          ? {
              ...lead,
              name: cleanName,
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
              updatedAt: nowIso,
            }
          : lead
      );

      const ok = await syncPartialToSheetIfConnected(
        { leads: nextLeads },
        {
          title: 'Update lead in Google Sheets?',
          description: `Save updated details for "${cleanName}" in the Leads tab.`,
          confirmLabel: 'Update Sheet',
        }
      );

      if (!ok) return false;
      applyDataset({ ...current, leads: nextLeads });
      return true;
    },
    [applyDataset, syncPartialToSheetIfConnected]
  );

  const changeLeadStage = useCallback(
    async (leadId: string, nextStage: LeadStage): Promise<boolean> => {
      const current = datasetRef.current;
      const target = current.leads.find((l) => l.id === leadId);
      if (!target || target.stage === nextStage) return false;

      const nowIso = new Date().toISOString();
      const nextLeads = current.leads.map((l) =>
        l.id === leadId ? { ...l, stage: nextStage, updatedAt: nowIso } : l
      );

      const newActivity: LeadActivity = {
        id: makeId('act'),
        ownerId: 'sheets',
        leadId,
        type: 'stage_change',
        summary: `Moved stage from ${target.stage} to ${nextStage}`,
        createdAt: nowIso,
      };
      const nextActivities = [newActivity, ...current.activities];

      const ok = await syncPartialToSheetIfConnected(
        { leads: nextLeads, activities: nextActivities },
        {
          title: 'Update lead stage in Google Sheets?',
          description: `Move "${target.name}" from ${target.stage} to ${nextStage} and log the activity.`,
          confirmLabel: 'Update Stage',
        }
      );

      if (!ok) return false;
      applyDataset({ ...current, leads: nextLeads, activities: nextActivities });
      return true;
    },
    [applyDataset, syncPartialToSheetIfConnected]
  );

  const removeLead = useCallback(
    async (leadId: string): Promise<boolean> => {
      const current = datasetRef.current;
      const target = current.leads.find((l) => l.id === leadId);
      if (!target) return false;

      const nextLeads = current.leads.filter((l) => l.id !== leadId);
      const nextFollowUps = current.followUps.filter((f) => f.leadId !== leadId);
      const nextActivities = current.activities.filter((a) => a.leadId !== leadId);

      const ok = await syncPartialToSheetIfConnected(
        { leads: nextLeads, followUps: nextFollowUps, activities: nextActivities },
        {
          title: 'Delete lead from Google Sheets?',
          description: `Permanently delete "${target.name}" along with their follow-ups and activity timeline from your spreadsheet.`,
          confirmLabel: 'Delete from Sheet',
          destructive: true,
        }
      );

      if (!ok) return false;
      applyDataset({
        ...current,
        leads: nextLeads,
        followUps: nextFollowUps,
        activities: nextActivities,
      });
      return true;
    },
    [applyDataset, syncPartialToSheetIfConnected]
  );

  const addActivity = useCallback(
    async (leadId: string, type: ActivityType, summary: string): Promise<boolean> => {
      const current = datasetRef.current;
      const target = current.leads.find((l) => l.id === leadId);
      const nowIso = new Date().toISOString();
      const newActivity: LeadActivity = {
        id: makeId('act'),
        ownerId: 'sheets',
        leadId,
        type,
        summary: clampString(summary, FIELD_LIMITS.ACTIVITY_SUMMARY_MAX) || 'Logged activity',
        createdAt: nowIso,
      };
      const nextActivities = [newActivity, ...current.activities];

      const ok = await syncPartialToSheetIfConnected(
        { activities: nextActivities },
        {
          title: 'Add note to Google Sheets?',
          description: `Record this timeline note for "${target?.name || 'Lead'}" in the Activities tab.`,
          confirmLabel: 'Save Note',
        }
      );

      if (!ok) return false;
      applyDataset({ ...current, activities: nextActivities });
      return true;
    },
    [applyDataset, syncPartialToSheetIfConnected]
  );

  const logOutreach = useCallback(
    (
      lead: Pick<Lead, 'id' | 'stage' | 'name' | 'phone'>,
      channel: 'call' | 'whatsapp',
      customSummary?: string
    ) => {
      const nowIso = new Date().toISOString();
      const nextStage: LeadStage = lead.stage === 'New' ? 'Contacted' : lead.stage;
      const summary =
        customSummary ||
        (channel === 'call'
          ? `Initiated one-click phone call to ${lead.phone}`
          : `Opened one-click WhatsApp chat with ${lead.name}`);

      const current = datasetRef.current;
      const nextLeads = current.leads.map((l) =>
        l.id === lead.id
          ? { ...l, lastContactedAt: nowIso, stage: nextStage, updatedAt: nowIso }
          : l
      );
      const newActivity: LeadActivity = {
        id: makeId('act'),
        ownerId: 'sheets',
        leadId: lead.id,
        type: channel,
        summary: clampString(summary, FIELD_LIMITS.ACTIVITY_SUMMARY_MAX),
        createdAt: nowIso,
      };
      const nextActivities = [newActivity, ...current.activities];

      applyDataset({ ...current, leads: nextLeads, activities: nextActivities });

      if (getGoogleAccessToken() && sheetInfoRef.current) {
        setPendingSheetSyncCount((count) => count + 1);
      }
    },
    [applyDataset]
  );

  const addFollowUp = useCallback(
    async (input: FollowUpInput): Promise<string | null> => {
      const nowIso = new Date().toISOString();
      const followupId = makeId('fup');
      const dueAt = clampString(input.dueAt, FIELD_LIMITS.ISO_DATE_MAX);
      const newFollowUp: FollowUp = {
        id: followupId,
        ownerId: 'sheets',
        leadId: input.leadId,
        leadName: clampString(input.leadName, FIELD_LIMITS.NAME_MAX) || 'Lead',
        leadPhone: sanitizePhoneInput(input.leadPhone),
        title: clampString(input.title, FIELD_LIMITS.FOLLOWUP_TITLE_MAX) || 'Follow up',
        channel: input.channel,
        dueAt,
        status: 'pending',
        notes: clampString(input.notes, FIELD_LIMITS.FOLLOWUP_NOTES_MAX),
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const current = datasetRef.current;
      const nextFollowUps = [...current.followUps, newFollowUp].sort(
        (a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime()
      );
      const nextLeads = current.leads.map((l) =>
        l.id === input.leadId ? { ...l, nextFollowUpAt: dueAt, updatedAt: nowIso } : l
      );

      const ok = await syncPartialToSheetIfConnected(
        { leads: nextLeads, followUps: nextFollowUps },
        {
          title: 'Save follow-up to Google Sheets?',
          description: `Add reminder "${newFollowUp.title}" for "${newFollowUp.leadName}" to FollowUps and update their next follow-up date.`,
          confirmLabel: 'Save Follow-Up',
        }
      );

      if (!ok) return null;
      applyDataset({ ...current, leads: nextLeads, followUps: nextFollowUps });
      return followupId;
    },
    [applyDataset, syncPartialToSheetIfConnected]
  );

  const snoozeFollowUp = useCallback(
    async (followupId: string, leadId: string, newDueAt: string): Promise<boolean> => {
      const nowIso = new Date().toISOString();
      const dueAt = clampString(newDueAt, FIELD_LIMITS.ISO_DATE_MAX);
      const current = datasetRef.current;
      const target = current.followUps.find((f) => f.id === followupId);

      const nextFollowUps = current.followUps
        .map((f) => (f.id === followupId ? { ...f, dueAt, updatedAt: nowIso } : f))
        .sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime());

      const nextLeads = current.leads.map((l) =>
        l.id === leadId ? { ...l, nextFollowUpAt: dueAt, updatedAt: nowIso } : l
      );

      const ok = await syncPartialToSheetIfConnected(
        { leads: nextLeads, followUps: nextFollowUps },
        {
          title: 'Reschedule follow-up in Google Sheets?',
          description: `Update the due date for "${target?.title || 'Follow-Up'}" in your spreadsheet.`,
          confirmLabel: 'Reschedule in Sheet',
        }
      );

      if (!ok) return false;
      applyDataset({ ...current, leads: nextLeads, followUps: nextFollowUps });
      return true;
    },
    [applyDataset, syncPartialToSheetIfConnected]
  );

  const markFollowUpComplete = useCallback(
    async (followUp: FollowUp): Promise<boolean> => {
      const nowIso = new Date().toISOString();
      const current = datasetRef.current;

      const nextFollowUps = current.followUps.map((f) =>
        f.id === followUp.id ? { ...f, status: 'completed' as const, updatedAt: nowIso } : f
      );
      const newActivity: LeadActivity = {
        id: makeId('act'),
        ownerId: 'sheets',
        leadId: followUp.leadId,
        type: 'followup_done',
        summary: `Completed follow-up: ${followUp.title}`,
        createdAt: nowIso,
      };
      const nextActivities = [newActivity, ...current.activities];

      const ok = await syncPartialToSheetIfConnected(
        { followUps: nextFollowUps, activities: nextActivities },
        {
          title: 'Mark follow-up complete in Google Sheets?',
          description: `Mark "${followUp.title}" for "${followUp.leadName}" as completed and log it in Activities.`,
          confirmLabel: 'Mark Completed',
        }
      );

      if (!ok) return false;
      applyDataset({ ...current, followUps: nextFollowUps, activities: nextActivities });
      return true;
    },
    [applyDataset, syncPartialToSheetIfConnected]
  );

  const removeFollowUp = useCallback(
    async (followupId: string): Promise<boolean> => {
      const current = datasetRef.current;
      const target = current.followUps.find((f) => f.id === followupId);
      const nextFollowUps = current.followUps.filter((f) => f.id !== followupId);

      const ok = await syncPartialToSheetIfConnected(
        { followUps: nextFollowUps },
        {
          title: 'Delete follow-up from Google Sheets?',
          description: `Remove reminder "${target?.title || 'Follow-Up'}" from the FollowUps tab.`,
          confirmLabel: 'Delete from Sheet',
          destructive: true,
        }
      );

      if (!ok) return false;
      applyDataset({ ...current, followUps: nextFollowUps });
      return true;
    },
    [applyDataset, syncPartialToSheetIfConnected]
  );

  const addTemplate = useCallback(
    async (input: TemplateInput): Promise<string | null> => {
      const nowIso = new Date().toISOString();
      const templateId = makeId('tpl');
      const newTpl: MessageTemplate = {
        id: templateId,
        ownerId: 'sheets',
        title: clampString(input.title, FIELD_LIMITS.TEMPLATE_TITLE_MAX) || 'Template',
        category: input.category,
        body: clampString(input.body, FIELD_LIMITS.TEMPLATE_BODY_MAX),
        isDefault: Boolean(input.isDefault),
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const current = datasetRef.current;
      const existingUpdated = input.isDefault
        ? current.templates.map((t) => ({ ...t, isDefault: false, updatedAt: nowIso }))
        : current.templates;
      const nextTemplates = [newTpl, ...existingUpdated].sort((a, b) =>
        a.isDefault === b.isDefault ? 0 : a.isDefault ? -1 : 1
      );

      const ok = await syncPartialToSheetIfConnected(
        { templates: nextTemplates },
        {
          title: 'Save template to Google Sheets?',
          description: `Add WhatsApp template "${newTpl.title}" to the Templates tab.`,
          confirmLabel: 'Save Template',
        }
      );

      if (!ok) return null;
      applyDataset({ ...current, templates: nextTemplates });
      return templateId;
    },
    [applyDataset, syncPartialToSheetIfConnected]
  );

  const editTemplate = useCallback(
    async (templateId: string, input: TemplateInput): Promise<boolean> => {
      const nowIso = new Date().toISOString();
      const current = datasetRef.current;
      const cleanTitle = clampString(input.title, FIELD_LIMITS.TEMPLATE_TITLE_MAX) || 'Template';

      const nextTemplates = current.templates
        .map((t) => {
          if (t.id === templateId) {
            return {
              ...t,
              title: cleanTitle,
              category: input.category,
              body: clampString(input.body, FIELD_LIMITS.TEMPLATE_BODY_MAX),
              isDefault: Boolean(input.isDefault),
              updatedAt: nowIso,
            };
          }
          if (input.isDefault && t.isDefault) {
            return { ...t, isDefault: false, updatedAt: nowIso };
          }
          return t;
        })
        .sort((a, b) => (a.isDefault === b.isDefault ? 0 : a.isDefault ? -1 : 1));

      const ok = await syncPartialToSheetIfConnected(
        { templates: nextTemplates },
        {
          title: 'Update template in Google Sheets?',
          description: `Overwrite WhatsApp template "${cleanTitle}" in the Templates tab.`,
          confirmLabel: 'Update Template',
        }
      );

      if (!ok) return false;
      applyDataset({ ...current, templates: nextTemplates });
      return true;
    },
    [applyDataset, syncPartialToSheetIfConnected]
  );

  const makeDefaultTemplate = useCallback(
    async (templateId: string): Promise<boolean> => {
      const nowIso = new Date().toISOString();
      const current = datasetRef.current;
      const target = current.templates.find((t) => t.id === templateId);

      const nextTemplates = current.templates
        .map((t) => ({
          ...t,
          isDefault: t.id === templateId,
          updatedAt: nowIso,
        }))
        .sort((a, b) => (a.isDefault === b.isDefault ? 0 : a.isDefault ? -1 : 1));

      const ok = await syncPartialToSheetIfConnected(
        { templates: nextTemplates },
        {
          title: 'Set default template in Google Sheets?',
          description: `Set "${target?.title || 'Template'}" as the default WhatsApp script in your spreadsheet.`,
          confirmLabel: 'Update Default',
        }
      );

      if (!ok) return false;
      applyDataset({ ...current, templates: nextTemplates });
      return true;
    },
    [applyDataset, syncPartialToSheetIfConnected]
  );

  const removeTemplate = useCallback(
    async (templateId: string): Promise<boolean> => {
      const current = datasetRef.current;
      const target = current.templates.find((t) => t.id === templateId);
      const nextTemplates = current.templates.filter((t) => t.id !== templateId);

      const ok = await syncPartialToSheetIfConnected(
        { templates: nextTemplates },
        {
          title: 'Delete template from Google Sheets?',
          description: `Permanently delete WhatsApp template "${target?.title || 'Template'}" from your spreadsheet.`,
          confirmLabel: 'Delete Template',
          destructive: true,
        }
      );

      if (!ok) return false;
      applyDataset({ ...current, templates: nextTemplates });
      return true;
    },
    [applyDataset, syncPartialToSheetIfConnected]
  );

  const loadStarterData = useCallback(async () => {
    if (seeding) return;
    setSeeding(true);
    try {
      const now = new Date();
      const nowIso = now.toISOString();
      const hoursFromNow = (h: number) => new Date(now.getTime() + h * 3600000).toISOString();

      const starterTemplates: MessageTemplate[] = [
        {
          id: makeId('tpl'),
          ownerId: 'sheets',
          title: 'Quick Intro & Availability',
          category: 'First Touch',
          body: 'Hi {{firstName}}, thanks for reaching out! I wanted to check in regarding {{company}} — do you have 5 minutes today for a quick call?',
          isDefault: true,
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        {
          id: makeId('tpl'),
          ownerId: 'sheets',
          title: 'Proposal Follow-Up',
          category: 'Proposal',
          body: 'Hi {{firstName}}, just checking in on the {{dealValue}} proposal we shared for {{company}}. Happy to answer any questions or walk through it on a quick call.',
          isDefault: false,
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        {
          id: makeId('tpl'),
          ownerId: 'sheets',
          title: 'Gentle Check-In',
          category: 'Check-In',
          body: 'Hi {{firstName}}, hope your week is going well! Wanted to keep this at the top of your inbox in case timing is better now.',
          isDefault: false,
          createdAt: nowIso,
          updatedAt: nowIso,
        },
      ];

      const leadMayaId = makeId('lead');
      const leadDanielId = makeId('lead');
      const leadSofiaId = makeId('lead');
      const leadTariqId = makeId('lead');
      const leadClaireId = makeId('lead');

      const starterLeads: Lead[] = [
        {
          id: leadMayaId,
          ownerId: 'sheets',
          name: 'Maya Patel',
          phone: '+91 98201 44510',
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
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        {
          id: leadDanielId,
          ownerId: 'sheets',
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
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        {
          id: leadSofiaId,
          ownerId: 'sheets',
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
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        {
          id: leadTariqId,
          ownerId: 'sheets',
          name: 'Tariq Hassan',
          phone: '+91 98711 22084',
          whatsappPhone: '',
          email: 'tariq@amberroasters.in',
          company: 'Amber Coffee Roasters',
          source: 'Social Media',
          stage: 'Contacted',
          priority: 'Medium',
          dealValue: 6400,
          notes: 'Interested in wholesale subscription package. Asked to reconnect tomorrow.',
          nextFollowUpAt: hoursFromNow(24),
          lastContactedAt: hoursFromNow(-5),
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        {
          id: leadClaireId,
          ownerId: 'sheets',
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
          createdAt: nowIso,
          updatedAt: nowIso,
        },
      ];

      const starterFollowUps: FollowUp[] = [
        {
          id: makeId('fup'),
          ownerId: 'sheets',
          leadId: leadMayaId,
          leadName: 'Maya Patel',
          leadPhone: '+91 98201 44510',
          title: 'Confirm revised proposal & timeline',
          channel: 'WhatsApp',
          dueAt: hoursFromNow(-3),
          status: 'pending',
          notes: 'Send quick WhatsApp message to confirm receipt of updated quote.',
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        {
          id: makeId('fup'),
          ownerId: 'sheets',
          leadId: leadDanielId,
          leadName: 'Daniel Brooks',
          leadPhone: '+1 312 555 0194',
          title: 'Discovery call on team onboarding',
          channel: 'Call',
          dueAt: hoursFromNow(2),
          status: 'pending',
          notes: 'Cover pricing tiers and mobile setup timeline.',
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        {
          id: makeId('fup'),
          ownerId: 'sheets',
          leadId: leadSofiaId,
          leadName: 'Sofia Alverez',
          leadPhone: '+1 646 555 0172',
          title: 'First touch intro message',
          channel: 'WhatsApp',
          dueAt: hoursFromNow(4),
          status: 'pending',
          notes: 'Introduce yourself and offer a quick 10-minute walkthrough.',
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        {
          id: makeId('fup'),
          ownerId: 'sheets',
          leadId: leadTariqId,
          leadName: 'Tariq Hassan',
          leadPhone: '+91 98711 22084',
          title: 'Send wholesale pricing sheet',
          channel: 'WhatsApp',
          dueAt: hoursFromNow(24),
          status: 'pending',
          notes: 'Share updated PDF tiers over WhatsApp.',
          createdAt: nowIso,
          updatedAt: nowIso,
        },
      ];

      const current = datasetRef.current;
      const nextLeads = [...starterLeads, ...current.leads];
      const nextFollowUps = [...starterFollowUps, ...current.followUps].sort(
        (a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime()
      );
      const nextTemplates =
        current.templates.length > 0 ? current.templates : starterTemplates;

      const ok = await syncPartialToSheetIfConnected(
        { leads: nextLeads, followUps: nextFollowUps, templates: nextTemplates },
        {
          title: 'Add sample CRM data to Google Sheets?',
          description: `Insert 5 sample leads, 4 follow-ups, and ${starterTemplates.length} WhatsApp templates into your Google Sheet.`,
          confirmLabel: 'Add Sample Data',
        }
      );

      if (!ok) return;

      applyDataset({
        ...current,
        leads: nextLeads,
        followUps: nextFollowUps,
        templates: nextTemplates,
      });
      showToast('Loaded sample leads, follow-ups, and WhatsApp templates', 'success');
    } catch {
      showToast('Failed to load sample leads', 'error');
    } finally {
      setSeeding(false);
    }
  }, [applyDataset, seeding, showToast, syncPartialToSheetIfConnected]);

  // Global dialog helpers
  const openAddLead = useCallback(() => {
    setEditingLead(null);
    setLeadSheetOpen(true);
  }, []);

  const openEditLead = useCallback((lead: Lead) => {
    setEditingLead(lead);
    setLeadSheetOpen(true);
  }, []);

  const closeLeadSheet = useCallback(() => {
    setLeadSheetOpen(false);
    setEditingLead(null);
  }, []);

  const openScheduleFollowUp = useCallback((lead?: Lead | null) => {
    setFollowUpPresetLead(lead ?? null);
    setFollowUpSheetOpen(true);
  }, []);

  const closeFollowUpSheet = useCallback(() => {
    setFollowUpSheetOpen(false);
    setFollowUpPresetLead(null);
  }, []);

  const openWhatsAppComposer = useCallback((lead: Lead) => {
    setWhatsAppLead(lead);
  }, []);

  const closeWhatsAppComposer = useCallback(() => {
    setWhatsAppLead(null);
  }, []);

  const openSheetModal = useCallback(() => setSheetModalOpen(true), []);
  const closeSheetModal = useCallback(() => setSheetModalOpen(false), []);

  const dataLoading = !hydrated;

  const value = useMemo<CrmContextValue>(
    () => ({
      leads,
      followUps,
      templates,
      activities,
      dataLoading,
      seeding,
      googleUser,
      googleConnected,
      sheetInfo,
      sheetSyncing,
      pendingSheetSyncCount,
      sheetModalOpen,
      openSheetModal,
      closeSheetModal,
      connectGoogle,
      disconnectGoogle,
      listAvailableSheets,
      createNewSheet,
      selectExistingSheet,
      refreshFromSheet,
      pushAllToSheet,
      unlinkSheet,
      addLead,
      editLead,
      changeLeadStage,
      removeLead,
      addActivity,
      logOutreach,
      addFollowUp,
      snoozeFollowUp,
      markFollowUpComplete,
      removeFollowUp,
      addTemplate,
      editTemplate,
      makeDefaultTemplate,
      removeTemplate,
      loadStarterData,
      leadSheetOpen,
      editingLead,
      openAddLead,
      openEditLead,
      closeLeadSheet,
      followUpSheetOpen,
      followUpPresetLead,
      openScheduleFollowUp,
      closeFollowUpSheet,
      whatsAppLead,
      openWhatsAppComposer,
      closeWhatsAppComposer,
      showToast,
    }),
    [
      leads,
      followUps,
      templates,
      activities,
      dataLoading,
      seeding,
      googleUser,
      googleConnected,
      sheetInfo,
      sheetSyncing,
      pendingSheetSyncCount,
      sheetModalOpen,
      openSheetModal,
      closeSheetModal,
      connectGoogle,
      disconnectGoogle,
      listAvailableSheets,
      createNewSheet,
      selectExistingSheet,
      refreshFromSheet,
      pushAllToSheet,
      unlinkSheet,
      addLead,
      editLead,
      changeLeadStage,
      removeLead,
      addActivity,
      logOutreach,
      addFollowUp,
      snoozeFollowUp,
      markFollowUpComplete,
      removeFollowUp,
      addTemplate,
      editTemplate,
      makeDefaultTemplate,
      removeTemplate,
      loadStarterData,
      leadSheetOpen,
      editingLead,
      openAddLead,
      openEditLead,
      closeLeadSheet,
      followUpSheetOpen,
      followUpPresetLead,
      openScheduleFollowUp,
      closeFollowUpSheet,
      whatsAppLead,
      openWhatsAppComposer,
      closeWhatsAppComposer,
      showToast,
    ]
  );

  return (
    <CrmContext.Provider value={value}>
      {children}

      {/* Mandatory Confirmation Dialog before any Google Sheets update/delete */}
      <AnimatePresence>
        {confirmState && (
          <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                const { resolve } = confirmState;
                setConfirmState(null);
                resolve(false);
              }}
              className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="sheet-confirm-title"
              aria-describedby="sheet-confirm-desc"
              className="relative z-10 w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-start gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    confirmState.destructive
                      ? 'bg-red-50 text-red-700'
                      : 'bg-emerald-50 text-emerald-700'
                  }`}
                >
                  {confirmState.destructive ? (
                    <AlertTriangle className="w-5 h-5" />
                  ) : (
                    <FileSpreadsheet className="w-5 h-5" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h2
                    id="sheet-confirm-title"
                    className="text-base font-semibold text-slate-900"
                  >
                    {confirmState.title}
                  </h2>
                  <p
                    id="sheet-confirm-desc"
                    className="text-sm text-slate-600 mt-1 leading-relaxed"
                  >
                    {confirmState.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const { resolve } = confirmState;
                    setConfirmState(null);
                    resolve(false);
                  }}
                  aria-label="Cancel"
                  className="min-h-[36px] min-w-[36px] -mr-1 -mt-1 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const { resolve } = confirmState;
                    setConfirmState(null);
                    resolve(false);
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const { resolve } = confirmState;
                    setConfirmState(null);
                    resolve(true);
                  }}
                  className={`min-h-[44px] px-5 py-2 rounded-xl text-sm font-semibold text-white cursor-pointer ${
                    confirmState.destructive
                      ? 'bg-red-600 hover:bg-red-700'
                      : 'bg-emerald-700 hover:bg-emerald-800'
                  }`}
                >
                  {confirmState.confirmLabel}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl text-sm font-medium shadow-lg border whitespace-nowrap max-w-[92vw] truncate transition-all"
          style={{
            backgroundColor:
              toast.tone === 'error'
                ? '#991B1B'
                : toast.tone === 'success'
                  ? '#0F766E'
                  : '#0F172A',
            color: '#FFFFFF',
            borderColor: 'rgba(255,255,255,0.12)',
          }}
        >
          {toast.message}
        </div>
      )}
    </CrmContext.Provider>
  );
}

export function useCrm(): CrmContextValue {
  const ctx = useContext(CrmContext);
  if (!ctx) {
    throw new Error('useCrm must be used within a CrmProvider');
  }
  return ctx;
}
