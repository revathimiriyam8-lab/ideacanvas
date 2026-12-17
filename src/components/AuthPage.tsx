import React, { useEffect, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Info, ShieldAlert } from 'lucide-react';
import {
  DEMO_ACCOUNT_EMAIL,
  DEMO_ACCOUNT_PASSWORD,
  loginAsDemoUser,
  loginWithEmail,
  registerLocalUser,
} from '../lib/auth';
import type { AuthSession, UserProfile } from '../types/ideacanvas';

interface AuthPageProps {
  initialMode: 'login' | 'register';
  notice?: string | null;
  onBackToLanding: () => void;
  onAuthenticated: (user: UserProfile, session: AuthSession) => Promise<void>;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  initialMode,
  notice,
  onBackToLanding,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState('Product Strategist');
  const [organization, setOrganization] = useState('Independent Studio');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setError(null);
  }, [initialMode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (mode === 'register') {
      if (name.trim().length < 2) {
        setError('Full name must be at least 2 characters.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters long.');
        return;
      }
    } else if (!password) {
      setError('Please enter your password.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        const res = await loginWithEmail(normalizedEmail, password);
        await onAuthenticated(res.user, res.session);
      } else {
        const res = await registerLocalUser({
          name,
          email: normalizedEmail,
          password,
          role,
          organization,
        });
        await onAuthenticated(res.user, res.session);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleDemoAccess = async () => {
    setError(null);
    setBusy(true);
    try {
      const res = await loginAsDemoUser();
      await onAuthenticated(res.user, res.session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to initialize demo session.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFC] flex flex-col">
      <header className="h-16 px-6 border-b border-[#E4E2EC] bg-white flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToLanding}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#4A4858] hover:text-[#1C1B22] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to IdeaCanvas</span>
        </button>
        <span className="font-display font-bold text-[#1C1B22]">IdeaCanvas</span>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 bg-white border border-[#E4E2EC] rounded-xl overflow-hidden">
          {/* Left Context Column */}
          <div className="md:col-span-5 bg-[#1C1B22] text-white p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-[#C4B5FD] mb-3">Visual Thinking Studio</p>
              <h1 className="font-display text-2xl font-bold tracking-tight mb-4">
                {mode === 'login'
                  ? 'Sign in to access your boards and templates'
                  : 'Create a local studio workspace'}
              </h1>
              <p className="text-sm text-[#D4D0E5] leading-relaxed mb-6">
                Workspaces are isolated per profile and persisted locally inside your browser via
                IndexedDB and LocalStorage.
              </p>

              <div className="p-4 rounded-lg bg-white/6 border border-white/12 text-xs text-[#E4E2EC] space-y-2">
                <div className="font-semibold text-white">Demo Account Credentials</div>
                <div className="font-mono-tabular text-[#C4B5FD]">
                  Email: {DEMO_ACCOUNT_EMAIL}
                </div>
                <div className="font-mono-tabular text-[#C4B5FD]">
                  Password: {DEMO_ACCOUNT_PASSWORD}
                </div>
                <button
                  type="button"
                  onClick={handleDemoAccess}
                  disabled={busy}
                  className="mt-2 w-full py-2 px-3 rounded-md bg-[#6D4AFF] hover:bg-[#5B38E5] text-white font-medium transition-colors cursor-pointer disabled:opacity-60"
                >
                  {busy ? 'Opening Demo Workspace...' : 'One-Click Demo Sign In'}
                </button>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-white/12 flex items-start gap-2.5 text-xs text-[#D4D0E5]">
              <ShieldAlert className="w-4 h-4 text-[#C4B5FD] shrink-0 mt-0.5" />
              <span>
                Local authentication is provided for offline demo and session workflow testing only.
                It is not production-grade security.
              </span>
            </div>
          </div>

          {/* Right Form Column */}
          <div className="md:col-span-7 p-6 sm:p-8">
            <div className="flex items-center gap-1 p-1 bg-[#F5F3FF] rounded-lg mb-6 w-fit">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white text-[#1C1B22] shadow-xs'
                    : 'text-[#4A4858] hover:text-[#1C1B22]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white text-[#1C1B22] shadow-xs'
                    : 'text-[#4A4858] hover:text-[#1C1B22]'
                }`}
              >
                Create Account
              </button>
            </div>

            {notice && !error && (
              <div
                role="status"
                className="mb-4 px-4 py-3 rounded-lg bg-[#F5F3FF] border border-[#DDD6FE] text-xs text-[#3B28A8] flex items-start gap-2.5"
              >
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#6D4AFF]" />
                <span>{notice}</span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mb-4 px-4 py-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="block text-xs font-medium text-[#1C1B22] mb-1.5"
                  >
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E4E2EC] rounded-lg focus:outline-none focus:border-[#6D4AFF]"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-medium text-[#1C1B22] mb-1.5"
                >
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@studio.local"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E4E2EC] rounded-lg focus:outline-none focus:border-[#6D4AFF]"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-medium text-[#1C1B22] mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'}
                    className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-[#E4E2EC] rounded-lg focus:outline-none focus:border-[#6D4AFF]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6E6B7D] hover:text-[#1C1B22] cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {mode === 'register' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="auth-role"
                      className="block text-xs font-medium text-[#1C1B22] mb-1.5"
                    >
                      Role
                    </label>
                    <input
                      id="auth-role"
                      type="text"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-[#E4E2EC] rounded-lg focus:outline-none focus:border-[#6D4AFF]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="auth-org"
                      className="block text-xs font-medium text-[#1C1B22] mb-1.5"
                    >
                      Team / Organization
                    </label>
                    <input
                      id="auth-org"
                      type="text"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-[#E4E2EC] rounded-lg focus:outline-none focus:border-[#6D4AFF]"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#6D4AFF] hover:bg-[#5B38E5] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
              >
                {busy
                  ? 'Working...'
                  : mode === 'login'
                    ? 'Sign In to Workspace'
                    : 'Create Local Account'}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
};
