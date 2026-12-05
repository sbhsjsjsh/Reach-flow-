'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth';
import { FirebaseError } from 'firebase/app';
import { auth, testFirestoreConnection } from '@/lib/firebase';
import {
  subscribeToFollowUps,
  subscribeToLeads,
  subscribeToTemplates,
  seedStarterWorkspace,
} from '@/lib/crm-service';
import { FollowUp, Lead, MessageTemplate } from '@/lib/types';

interface ToastState {
  id: number;
  message: string;
  tone: 'default' | 'success' | 'error';
}

interface CrmContextValue {
  user: User | null;
  usernameLabel: string;
  authLoading: boolean;
  dataLoading: boolean;
  leads: Lead[];
  followUps: FollowUp[];
  templates: MessageTemplate[];
  signInWithUsername: (username: string, password: string) => Promise<void>;
  signUpWithUsername: (username: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  loadStarterData: () => Promise<void>;
  seeding: boolean;
  // Global sheets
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

const USERNAME_PATTERN = /^[a-zA-Z0-9._-]{3,30}$/;
const INTERNAL_AUTH_DOMAIN = 'users.reachflow.app';

function normalizeUsernameToAuthId(rawUsername: string): { displayUsername: string; authEmail: string } {
  const trimmed = rawUsername.trim().replace(/^@+/, '');
  // Allow existing legacy email accounts to sign in seamlessly if user types '@'
  if (trimmed.includes('@')) {
    return {
      displayUsername: trimmed.split('@')[0] || trimmed,
      authEmail: trimmed.toLowerCase(),
    };
  }
  if (!USERNAME_PATTERN.test(trimmed)) {
    throw new Error(
      'Username must be 3–30 characters using only letters, numbers, dots, hyphens, or underscores.'
    );
  }
  return {
    displayUsername: trimmed,
    authEmail: `${trimmed.toLowerCase()}@${INTERNAL_AUTH_DOMAIN}`,
  };
}

function formatAuthError(error: unknown): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Invalid username or password. Please check and try again.';
      case 'auth/email-already-in-use':
        return 'This username is already taken. Sign in or pick a different username.';
      case 'auth/invalid-email':
        return 'Username must be 3–30 characters using letters, numbers, dots, hyphens, or underscores.';
      case 'auth/weak-password':
        return 'Password is too weak. Please use at least 6 characters.';
      case 'auth/too-many-requests':
        return 'Too many attempts. Please wait a moment and try again.';
      case 'auth/operation-not-allowed':
      case 'auth/configuration-not-found':
        return 'Email/Password sign-in provider must be enabled in Firebase Console (Authentication > Sign-in method) to allow username & password login.';
      case 'auth/network-request-failed':
        return 'Network error. Check your internet connection and try again.';
      default:
        return error.message;
    }
  }
  return error instanceof Error ? error.message : 'Authentication failed. Please try again.';
}

const CrmContext = createContext<CrmContextValue | null>(null);

export function CrmProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [leadsLoaded, setLeadsLoaded] = useState(false);
  const [followUpsLoaded, setFollowUpsLoaded] = useState(false);
  const [templatesLoaded, setTemplatesLoaded] = useState(false);

  const [leads, setLeads] = useState<Lead[]>([]);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [templates, setTemplates] = useState<MessageTemplate[]>([]);
  const [seeding, setSeeding] = useState(false);

  const [leadSheetOpen, setLeadSheetOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);

  const [followUpSheetOpen, setFollowUpSheetOpen] = useState(false);
  const [followUpPresetLead, setFollowUpPresetLead] = useState<Lead | null>(null);

  const [whatsAppLead, setWhatsAppLead] = useState<Lead | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback(
    (message: string, tone: 'default' | 'success' | 'error' = 'default') => {
      const id = Date.now();
      setToast({ id, message, tone });
      setTimeout(() => {
        setToast((prev) => (prev && prev.id === id ? null : prev));
      }, 3200);
    },
    []
  );

  useEffect(() => {
    void testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthLoading(false);
      if (!firebaseUser) {
        setLeads([]);
        setFollowUps([]);
        setTemplates([]);
        setLeadsLoaded(false);
        setFollowUpsLoaded(false);
        setTemplatesLoaded(false);
      }
    });
    return () => unsub();
  }, []);

  const uid = user?.uid ?? null;

  useEffect(() => {
    if (!uid) return;

    const unsubLeads = subscribeToLeads(
      uid,
      (data) => {
        setLeads(data);
        setLeadsLoaded(true);
      },
      (err) => {
        setLeadsLoaded(true);
        showToast(err.message, 'error');
      }
    );

    const unsubFollowUps = subscribeToFollowUps(
      uid,
      (data) => {
        setFollowUps(data);
        setFollowUpsLoaded(true);
      },
      (err) => {
        setFollowUpsLoaded(true);
        showToast(err.message, 'error');
      }
    );

    const unsubTemplates = subscribeToTemplates(
      uid,
      (data) => {
        setTemplates(data);
        setTemplatesLoaded(true);
      },
      (err) => {
        setTemplatesLoaded(true);
        showToast(err.message, 'error');
      }
    );

    return () => {
      unsubLeads();
      unsubFollowUps();
      unsubTemplates();
    };
  }, [uid, showToast]);

  const signInWithUsername = useCallback(
    async (username: string, password: string) => {
      try {
        const { authEmail } = normalizeUsernameToAuthId(username);
        await signInWithEmailAndPassword(auth, authEmail, password);
        showToast('Signed in to ReachFlow CRM', 'success');
      } catch (error) {
        throw new Error(formatAuthError(error));
      }
    },
    [showToast]
  );

  const signUpWithUsername = useCallback(
    async (username: string, password: string) => {
      try {
        const trimmed = username.trim().replace(/^@+/, '');
        if (!USERNAME_PATTERN.test(trimmed)) {
          throw new Error(
            'Username must be 3–30 characters using only letters, numbers, dots, hyphens, or underscores.'
          );
        }
        const authEmail = `${trimmed.toLowerCase()}@${INTERNAL_AUTH_DOMAIN}`;
        const credential = await createUserWithEmailAndPassword(auth, authEmail, password);
        await updateProfile(credential.user, { displayName: trimmed });
        await credential.user.reload();
        setUser(auth.currentUser);
        showToast(`Welcome @${trimmed} — account ready`, 'success');
      } catch (error) {
        throw new Error(formatAuthError(error));
      }
    },
    [showToast]
  );

  const signOut = useCallback(async () => {
    try {
      await firebaseSignOut(auth);
      showToast('Signed out');
    } catch {
      showToast('Could not sign out. Please try again.', 'error');
    }
  }, [showToast]);

  const loadStarterData = useCallback(async () => {
    if (!uid || seeding) return;
    setSeeding(true);
    try {
      await seedStarterWorkspace(uid);
      showToast('Loaded sample leads, follow-ups, and WhatsApp templates', 'success');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Failed to load starter workspace',
        'error'
      );
    } finally {
      setSeeding(false);
    }
  }, [uid, seeding, showToast]);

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

  const dataLoading = Boolean(uid) && (!leadsLoaded || !followUpsLoaded || !templatesLoaded);

  const usernameLabel = useMemo(() => {
    if (!user) return '';
    if (user.displayName) return user.displayName;
    if (user.email) return user.email.split('@')[0] || 'Account';
    return 'Account';
  }, [user]);

  const value = useMemo<CrmContextValue>(
    () => ({
      user,
      usernameLabel,
      authLoading,
      dataLoading,
      leads,
      followUps,
      templates,
      signInWithUsername,
      signUpWithUsername,
      signOut,
      loadStarterData,
      seeding,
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
      user,
      usernameLabel,
      authLoading,
      dataLoading,
      leads,
      followUps,
      templates,
      signInWithUsername,
      signUpWithUsername,
      signOut,
      loadStarterData,
      seeding,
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
