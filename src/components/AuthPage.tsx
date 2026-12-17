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
