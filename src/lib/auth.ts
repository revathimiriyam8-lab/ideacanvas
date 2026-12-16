import type { AuthSession, UserProfile } from '../types/ideacanvas';
import { storage } from './storage';

export const SESSION_KEY = 'ideacanvas_auth_session';
export const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

export const DEMO_ACCOUNT_EMAIL = 'demo@ideacanvas.studio';
export const DEMO_ACCOUNT_PASSWORD = 'DemoStudio2026';

async function hashPassword(password: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(`ideacanvas-local:${password}`);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let hash = 0;
  for (let i = 0; i < password.length; i += 1) {
    hash = (hash << 5) - hash + password.charCodeAt(i);
    hash |= 0;
  }
  return `local_${Math.abs(hash).toString(16)}`;
}

export function isSessionExpired(session: AuthSession | null): boolean {
  if (!session || !session.userId || !session.expiresAt) return true;
  return Date.now() >= session.expiresAt;
}

export function getStoredSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (isSessionExpired(parsed)) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveSession(session: AuthSession): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function renewSession(current: AuthSession): AuthSession {
  const renewed: AuthSession = {
    ...current,
    expiresAt: Date.now() + SESSION_DURATION_MS,
  };
  saveSession(renewed);
  return renewed;
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

export async function ensureDemoUserExists(): Promise<UserProfile> {
  const existing = await storage.getUserByEmail(DEMO_ACCOUNT_EMAIL);
  if (existing) return existing;

  const passwordHash = await hashPassword(DEMO_ACCOUNT_PASSWORD);
  const demoUser: UserProfile = {
    id: 'user_demo_studio',
    name: 'Elena Vance',
    email: DEMO_ACCOUNT_EMAIL,
    passwordHash,
    role: 'Principal Systems Architect',
    organization: 'Northstar Product Lab',
    avatarColor: '#6D4AFF',
    createdAt: Date.now(),
  };
  await storage.saveUser(demoUser);
  return demoUser;
}

export async function loginWithEmail(
  email: string,
  password: string
): Promise<{ user: UserProfile; session: AuthSession }> {
  const normalized = email.trim().toLowerCase();
  if (!normalized || !password) {
    throw new Error('Please enter both your email address and password.');
  }

  if (normalized === DEMO_ACCOUNT_EMAIL) {
    await ensureDemoUserExists();
  }

  const user = await storage.getUserByEmail(normalized);
  if (!user) {
    throw new Error('No local account matches that email address.');
  }

  const candidateHash = await hashPassword(password);
  if (candidateHash !== user.passwordHash) {
    throw new Error('Incorrect password for this local account.');
  }

  const session: AuthSession = {
    userId: user.id,
    email: user.email,
    isDemo: user.email === DEMO_ACCOUNT_EMAIL,
    createdAt: Date.now(),
    expiresAt: Date.now() + SESSION_DURATION_MS,
  };
  saveSession(session);
  return { user, session };
}

export async function loginAsDemoUser(): Promise<{ user: UserProfile; session: AuthSession }> {
  const user = await ensureDemoUserExists();
  const session: AuthSession = {
    userId: user.id,
    email: user.email,
    isDemo: true,
    createdAt: Date.now(),
    expiresAt: Date.now() + SESSION_DURATION_MS,
  };
  saveSession(session);
  return { user, session };
}

export async function registerLocalUser(params: {
  name: string;
  email: string;
  password: string;
  role: string;
  organization: string;
}): Promise<{ user: UserProfile; session: AuthSession }> {
  const name = params.name.trim();
  const email = params.email.trim().toLowerCase();
  if (name.length < 2) {
    throw new Error('Display name must be at least 2 characters.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Enter a valid email address.');
  }
  if (params.password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  const existing = await storage.getUserByEmail(email);
  if (existing) {
    throw new Error('An account with this email already exists in local storage.');
  }

  const passwordHash = await hashPassword(params.password);
  const newUser: UserProfile = {
    id: `user_${crypto.randomUUID().slice(0, 8)}`,
    name,
    email,
    passwordHash,
    role: params.role.trim() || 'Visual Thinker',
    organization: params.organization.trim() || 'Independent Studio',
    avatarColor: '#6D4AFF',
    createdAt: Date.now(),
  };

  await storage.saveUser(newUser);
  const session: AuthSession = {
    userId: newUser.id,
    email: newUser.email,
    isDemo: false,
    createdAt: Date.now(),
    expiresAt: Date.now() + SESSION_DURATION_MS,
  };
  saveSession(session);
  return { user: newUser, session };
}

export async function updateLocalProfile(
  userId: string,
  updates: Partial<Pick<UserProfile, 'name' | 'role' | 'organization' | 'avatarColor'>>
): Promise<UserProfile> {
  const existing = await storage.getUserById(userId);
  if (!existing) {
    throw new Error('User profile not found.');
  }
  const updated: UserProfile = { ...existing, ...updates };
  await storage.saveUser(updated);
  return updated;
}

export async function updateLocalPassword(
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const existing = await storage.getUserById(userId);
  if (!existing) throw new Error('User not found.');

  const currentHash = await hashPassword(currentPassword);
  if (currentHash !== existing.passwordHash) {
    throw new Error('Current password is incorrect.');
  }
  if (newPassword.length < 6) {
    throw new Error('New password must be at least 6 characters.');
  }

  const nextHash = await hashPassword(newPassword);
  await storage.saveUser({ ...existing, passwordHash: nextHash });
}
