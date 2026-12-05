'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  MessageCircle,
  Phone,
  User as UserIcon,
} from 'lucide-react';
import { useCrm } from './CrmProvider';

type AuthMode = 'signin' | 'signup';

export function AuthScreen() {
  const { signInWithPassword, signUpWithPassword, signInWithUsername } = useCrm();

  const [mode, setMode] = useState<AuthMode>('signup');
  const [useLegacyUsername, setUseLegacyUsername] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setUseLegacyUsername(false);
    setErrorMsg('');
    setConfirmPassword('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (mode === 'signup') {
      if (password.length < 8) {
        setErrorMsg('Password must be at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match.');
        return;
      }
    } else if (password.length < 6) {
      setErrorMsg('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signup') {
        await signUpWithPassword(password);
      } else if (useLegacyUsername) {
        const cleanUsername = username.trim().replace(/^@+/, '');
        if (cleanUsername.length < 3) {
          setErrorMsg('Please enter your username.');
          return;
        }
        await signInWithUsername(cleanUsername, password);
      } else {
        await signInWithPassword(password);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="w-full border-b border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-14 sm:h-16 flex items-center justify-between gap-8">
          <span className="text-lg font-display font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            ReachFlow
          </span>
          <button
            type="button"
            onClick={() => switchMode(mode === 'signup' ? 'signin' : 'signup')}
            className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {mode === 'signup' ? 'Sign In' : 'Create Account'}
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center">
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-8 py-8 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Auth Form Card — First on mobile for instant thumb access */}
          <div className="order-1 lg:order-2 lg:col-span-6 w-full max-w-md mx-auto lg:max-w-none">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-5">
              {/* Mode Switcher */}
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className={`min-h-[42px] rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    mode === 'signup'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Create Account
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className={`min-h-[42px] rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    mode === 'signin'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Sign In
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {errorMsg && (
                  <div
                    role="alert"
                    className="px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700 leading-relaxed"
                  >
                    {errorMsg}
                  </div>
                )}

                {mode === 'signin' && useLegacyUsername && (
                  <div>
                    <label htmlFor="auth-username" className="block text-xs font-medium text-slate-700 mb-1.5">
                      Username
                    </label>
                    <div className="relative">
                      <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="auth-username"
                        type="text"
                        autoComplete="off"
                        autoCapitalize="none"
                        autoCorrect="off"
                        required
                        minLength={3}
                        maxLength={30}
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="Enter your username"
                        className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="auth-password" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                      required
                      minLength={mode === 'signup' ? 8 : 6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={
                        mode === 'signup'
                          ? 'Create a unique password (min 8 chars)'
                          : 'Enter your password'
                      }
                      className="w-full min-h-[44px] pl-10 pr-12 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-0.5 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {mode === 'signup' && (
                    <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                      Only a password is required. Pick a unique 8+ character password (like a name + numbers) and save it safely.
                    </p>
                  )}
                </div>

                {mode === 'signup' && (
                  <div>
                    <label htmlFor="auth-confirm" className="block text-xs font-medium text-slate-700 mb-1.5">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="auth-confirm"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        minLength={8}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter your password"
                        className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 disabled:opacity-60 active:scale-[0.99] transition-all cursor-pointer whitespace-nowrap"
                >
                  {submitting
                    ? mode === 'signup'
                      ? 'Creating Account...'
                      : 'Signing In...'
                    : mode === 'signup'
                      ? 'Create Account'
                      : 'Sign In'}
                </button>
              </form>

              <div className="pt-2 border-t border-slate-100 text-center space-y-2">
                {mode === 'signin' ? (
                  <>
                    <p className="text-xs text-slate-500">
                      New to ReachFlow?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('signup')}
                        className="font-semibold text-teal-700 hover:underline cursor-pointer"
                      >
                        Create an account with password
                      </button>
                    </p>
                    <p className="text-xs text-slate-400">
                      <button
                        type="button"
                        onClick={() => {
                          setUseLegacyUsername((prev) => !prev);
                          setErrorMsg('');
                        }}
                        className="hover:text-slate-700 hover:underline cursor-pointer"
                      >
                        {useLegacyUsername
                          ? 'Switch back to password-only sign in'
                          : 'Have an older username account?'}
                      </button>
                    </p>
                  </>
                ) : (
                  <p className="text-xs text-slate-500">
                    Already created a password?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('signin')}
                      className="font-semibold text-teal-700 hover:underline cursor-pointer"
                    >
                      Sign in
                    </button>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Value Story — Second on mobile, Left column on desktop */}
          <div className="order-2 lg:order-1 lg:col-span-6 space-y-6">
            <div className="space-y-3">
              <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12] max-w-xl">
                Follow up every lead on call or WhatsApp in one tap.
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-lg">
                Just set a password to create your workspace instantly—no email required.
                Save leads, track follow-ups, and launch calls or WhatsApp chats from any phone or desktop.
              </p>
            </div>

            <div className="divide-y divide-slate-200/80 border-t border-slate-200/80 max-w-lg">
              <div className="py-3.5 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <MessageCircle className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-900">One-Click WhatsApp</p>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    Open WhatsApp with pre-filled messages and automatically record every touchpoint.
                  </p>
                </div>
              </div>

              <div className="py-3.5 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-slate-200/70 text-slate-900 flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-900">Direct Mobile Dialer</p>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    Tap Call from Today, Leads, or Follow-Ups to dial right away without copying numbers.
                  </p>
                </div>
              </div>

              <div className="pt-3.5 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-900">Private Cloud Workspace</p>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    Each password unlocks its own private, isolated storage for leads, reminders, and notes.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} ReachFlow CRM</span>
          <div className="flex items-center gap-5">
            <Link href="/crm" className="hover:text-slate-900 transition-colors">
              CRM Guides &amp; Playbooks
            </Link>
            <Link href="/sitemap.xml" className="hover:text-slate-900 transition-colors">
              Sitemap
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
