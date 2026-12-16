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
