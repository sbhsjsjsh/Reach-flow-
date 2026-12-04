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
  sendPasswordResetEmail,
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
  authLoading: boolean;
  dataLoading: boolean;
  leads: Lead[];
  followUps: FollowUp[];
  templates: MessageTemplate[];
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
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

function formatAuthError(error: unknown): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Invalid email or password. Please check your credentials and try again.';
      case 'auth/email-already-in-use':
        return 'An account with this email already exists. Switch to Sign In instead.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/weak-password':
        return 'Password is too weak. Please use at least 6 characters.';
      case 'auth/too-many-requests':
        return 'Too many attempts. Please wait a moment and try again.';
      case 'auth/operation-not-allowed':
      case 'auth/configuration-not-found':
        return 'Email/Password authentication is not enabled yet in Firebase Console. Enable Email/Password under Authentication > Sign-in method.';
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

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      try {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        showToast('Signed in to ReachFlow CRM', 'success');
      } catch (error) {
        throw new Error(formatAuthError(error));
      }
    },
    [showToast]
  );

  const signUpWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      try {
        const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        const cleanName = name.trim();
        if (cleanName) {
          await updateProfile(credential.user, { displayName: cleanName });
          await credential.user.reload();
          setUser(auth.currentUser);
        }
        showToast('Account created — welcome to ReachFlow CRM', 'success');
      } catch (error) {
        throw new Error(formatAuthError(error));
      }
    },
    [showToast]
  );

  const sendPasswordReset = useCallback(
    async (email: string) => {
      try {
        await sendPasswordResetEmail(auth, email.trim());
        showToast('Password reset link sent to your email', 'success');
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

  const value = useMemo<CrmContextValue>(
    () => ({
      user,
      authLoading,
      dataLoading,
      leads,
      followUps,
      templates,
      signInWithEmail,
      signUpWithEmail,
      sendPasswordReset,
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
      authLoading,
      dataLoading,
      leads,
      followUps,
      templates,
      signInWithEmail,
      signUpWithEmail,
      sendPasswordReset,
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
