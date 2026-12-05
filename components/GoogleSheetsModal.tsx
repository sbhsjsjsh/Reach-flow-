'use client';

import React, { useEffect, useState } from 'react';
import {
  Check,
  ExternalLink,
  FilePlus2,
  FileSpreadsheet,
  Link2,
  LogOut,
  RefreshCw,
  Search,
  UploadCloud,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { SheetInfo } from '@/lib/types';
import { useCrm } from './CrmProvider';

export function GoogleSignInButton({
  onClick,
  loading = false,
  label = 'Sign in with Google',
}: {
  onClick: () => void;
  loading?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 active:scale-[0.99] text-slate-800 text-sm font-medium shadow-xs transition-all inline-flex items-center justify-center gap-3 cursor-pointer disabled:opacity-60"
    >
      <svg
        version="1.1"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 48 48"
        className="w-5 h-5 shrink-0 block"
        aria-hidden="true"
      >
        <path
          fill="#EA4335"
          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
        />
        <path
          fill="#4285F4"
          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
        />
        <path
          fill="#FBBC05"
          d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
        />
        <path
          fill="#34A853"
          d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
        />
        <path fill="none" d="M0 0h48v48H0z" />
      </svg>
      <span>{loading ? 'Connecting...' : label}</span>
    </button>
  );
}

export function GoogleSheetsModal() {
  const { sheetModalOpen } = useCrm();

  return (
    <AnimatePresence>
      {sheetModalOpen && <GoogleSheetsModalInner />}
    </AnimatePresence>
  );
}

function GoogleSheetsModalInner() {
  const {
    googleUser,
    googleConnected,
    sheetInfo,
    sheetSyncing,
    pendingSheetSyncCount,
    leads,
    closeSheetModal,
    connectGoogle,
    disconnectGoogle,
    listAvailableSheets,
    createNewSheet,
    selectExistingSheet,
    refreshFromSheet,
    pushAllToSheet,
    unlinkSheet,
  } = useCrm();

  const [connecting, setConnecting] = useState(false);
  const [driveSheets, setDriveSheets] = useState<SheetInfo[]>([]);
  const [loadingDrive, setLoadingDrive] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [sheetSearch, setSheetSearch] = useState('');
  const [manualUrl, setManualUrl] = useState('');
  const [newSheetName, setNewSheetName] = useState('ReachFlow CRM Leads');

  const fetchDriveList = async () => {
    setLoadingDrive(true);
    setDriveError(null);
    try {
      const files = await listAvailableSheets();
      setDriveSheets(files);
    } catch (err) {
      setDriveError(err instanceof Error ? err.message : 'Could not list Google Sheets.');
    } finally {
      setLoadingDrive(false);
    }
  };

  useEffect(() => {
    if (!googleConnected) return;
    let active = true;

    Promise.resolve().then(async () => {
      if (!active) return;
      setLoadingDrive(true);
      setDriveError(null);
      try {
        const files = await listAvailableSheets();
        if (active) setDriveSheets(files);
      } catch (err: unknown) {
        if (active) {
          setDriveError(err instanceof Error ? err.message : 'Could not load spreadsheets.');
        }
      } finally {
        if (active) setLoadingDrive(false);
      }
    });

    return () => {
      active = false;
    };
  }, [googleConnected, listAvailableSheets]);

  const handleConnect = async () => {
    setConnecting(true);
    try {
      await connectGoogle();
    } finally {
      setConnecting(false);
    }
  };

  const filteredDriveSheets = driveSheets.filter((s) =>
    s.name.toLowerCase().includes(sheetSearch.trim().toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.16 }}
        onClick={closeSheetModal}
        className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px]"
      />

      <motion.div
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 20 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="google-sheets-modal-title"
        className="relative z-10 w-full sm:max-w-xl max-h-[90dvh] flex flex-col bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl overflow-hidden"
      >
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-slate-300" />
        </div>

        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="google-sheets-modal-title"
                className="text-base sm:text-lg font-semibold text-slate-900 truncate"
              >
                Google Sheets Storage
              </h2>
              <p className="text-xs text-slate-500 truncate">
                Store all leads, follow-ups, templates &amp; notes in your Google Sheet
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeSheetModal}
            aria-label="Close"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {!googleConnected ? (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200/70 text-emerald-700 flex items-center justify-center mx-auto">
                <FileSpreadsheet className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-semibold text-slate-900">
                  Connect your Google Account
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed max-w-md mx-auto">
                  Authorize Google Sheets once so every lead, stage, phone number, follow-up, and
                  WhatsApp script is stored directly in your Google Sheet.
                </p>
              </div>

              {sheetInfo && (
                <p className="text-xs text-slate-500">
                  Last linked sheet:{' '}
                  <strong className="font-semibold text-slate-800">{sheetInfo.name}</strong>
                </p>
              )}

              <div className="pt-1 flex justify-center">
                <GoogleSignInButton onClick={handleConnect} loading={connecting} />
              </div>
            </div>
          ) : (
            <>
              {/* Connected Account Row */}
              <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-emerald-700">Google Sheets Connected</p>
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {googleUser?.displayName || googleUser?.email || 'Google Account'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={disconnectGoogle}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600 hover:text-red-700 hover:border-red-200 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Disconnect</span>
                </button>
              </div>

              {/* Active Linked Sheet */}
              {sheetInfo && (
                <div className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/50 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
                        Active CRM Sheet
                      </p>
                      <p className="text-base font-semibold text-slate-900 truncate mt-0.5">
                        {sheetInfo.name}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Tabs: Leads · FollowUps · Templates · Activities
                      </p>
                    </div>
                    <a
                      href={sheetInfo.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 inline-flex items-center gap-1.5 shrink-0"
                    >
                      <span>Open Sheet</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={sheetSyncing}
                      onClick={refreshFromSheet}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl border border-emerald-300 bg-white text-xs font-semibold text-slate-800 hover:bg-emerald-50 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${sheetSyncing ? 'animate-spin' : ''}`} />
                      <span>Pull Latest from Sheet</span>
                    </button>

                    <button
                      type="button"
                      disabled={sheetSyncing}
                      onClick={pushAllToSheet}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl border border-emerald-300 bg-white text-xs font-semibold text-emerald-900 hover:bg-emerald-50 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <UploadCloud className="w-3.5 h-3.5" />
                      <span>
                        Push All ({leads.length} leads)
                        {pendingSheetSyncCount > 0 ? ` · ${pendingSheetSyncCount} unsynced` : ''}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={unlinkSheet}
                      className="min-h-[40px] px-3 py-2 rounded-xl text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      Switch Sheet
                    </button>
                  </div>
                </div>
              )}

              {/* Create New ReachFlow Sheet */}
              <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Create a New ReachFlow Google Sheet
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Automatically creates formatted Leads, FollowUps, Templates, and Activities tabs.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={newSheetName}
                    onChange={(e) => setNewSheetName(e.target.value)}
                    placeholder="ReachFlow CRM Leads"
                    className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                  <button
                    type="button"
                    disabled={sheetSyncing || !newSheetName.trim()}
                    onClick={() => createNewSheet(newSheetName.trim())}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 disabled:opacity-60 inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <FilePlus2 className="w-4 h-4 shrink-0" />
                    <span>Create Sheet</span>
                  </button>
                </div>
              </div>

              {/* Pick Existing Sheet from Google Drive */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Or Select an Existing Google Sheet
                  </h3>
                  <button
                    type="button"
                    onClick={fetchDriveList}
                    disabled={loadingDrive}
                    className="text-xs font-medium text-teal-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className={`w-3 h-3 ${loadingDrive ? 'animate-spin' : ''}`} />
                    <span>Refresh Drive</span>
                  </button>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={sheetSearch}
                    onChange={(e) => setSheetSearch(e.target.value)}
                    placeholder="Search your Google Sheets..."
                    className="w-full min-h-[42px] pl-10 pr-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>

                {driveError && (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                    {driveError}
                  </p>
                )}

                <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-52 overflow-y-auto bg-white">
                  {loadingDrive ? (
                    <div className="p-4 text-center text-xs text-slate-500">
                      Loading spreadsheets from Google Drive...
                    </div>
                  ) : filteredDriveSheets.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-500">
                      No matching spreadsheets found. Create a new one above!
                    </div>
                  ) : (
                    filteredDriveSheets.map((file) => {
                      const isCurrent = sheetInfo?.id === file.id;
                      return (
                        <button
                          key={file.id}
                          type="button"
                          disabled={sheetSyncing}
                          onClick={() => selectExistingSheet(file.id)}
                          className={`w-full px-3.5 py-3 text-left flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors cursor-pointer ${
                            isCurrent ? 'bg-emerald-50/60' : ''
                          }`}
                        >
                          <div className="min-w-0 flex items-center gap-2.5">
                            <FileSpreadsheet className="w-4 h-4 text-emerald-700 shrink-0" />
                            <span className="text-sm font-medium text-slate-900 truncate">
                              {file.name}
                            </span>
                          </div>
                          {isCurrent ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                              <Check className="w-3.5 h-3.5" />
                              Linked
                            </span>
                          ) : (
                            <span className="text-xs font-medium text-teal-700 shrink-0">
                              Use Sheet
                            </span>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>

                {/* Paste URL / ID fallback */}
                <div className="pt-1 flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Link2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={manualUrl}
                      onChange={(e) => setManualUrl(e.target.value)}
                      placeholder="Or paste a Google Sheet URL or ID..."
                      className="w-full min-h-[42px] pl-10 pr-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={sheetSyncing || !manualUrl.trim()}
                    onClick={() => {
                      void selectExistingSheet(manualUrl);
                      setManualUrl('');
                    }}
                    className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    Connect URL
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
