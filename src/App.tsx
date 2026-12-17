import { useCallback, useEffect, useState } from 'react';
import { AuthPage } from './components/AuthPage';
import { DashboardPage } from './components/DashboardPage';
import { LandingPage } from './components/LandingPage';
import { CanvasWorkspace } from './components/canvas/CanvasWorkspace';
import { BUILT_IN_TEMPLATES, createBoardFromTemplate, seedUserWorkspaceIfEmpty } from './data/templates';
import {
  clearSession,
  getStoredSession,
  isSessionExpired,
  loginAsDemoUser,
  renewSession,
  SESSION_KEY,
} from './lib/auth';
import { storage } from './lib/storage';
import type {
  AppRoute,
  AuthSession,
  Board,
  DiagramTemplate,
  Folder,
  UserProfile,
} from './types/ideacanvas';

type DashboardTab = NonNullable<Extract<AppRoute, { view: 'dashboard' }>['tab']>;

const VALID_DASHBOARD_TABS = new Set<DashboardTab>([
  'all',
  'recent',
  'favorites',
  'templates',
  'trash',
  'settings',
]);

function parseHashRoute(rawHash: string): { route: AppRoute; isAppHash: boolean } {
  const hash = rawHash.trim();
  if (!hash || hash === '#' || hash === '#/') {
    return { route: { view: 'landing' }, isAppHash: hash === '#/' };
  }
  if (!hash.startsWith('#/')) {
    // Preserve landing-page section anchors (#features, #templates, #use-cases, #faq, #top)
    return { route: { view: 'landing' }, isAppHash: false };
  }

  const path = hash.slice(2).replace(/\/+$/, '');
  const parts = path.split('/').filter(Boolean);

  if (parts.length === 0) {
    return { route: { view: 'landing' }, isAppHash: true };
  }
  if (parts[0] === 'login') {
    return { route: { view: 'login' }, isAppHash: true };
  }
  if (parts[0] === 'register') {
    return { route: { view: 'register' }, isAppHash: true };
  }
  if (parts[0] === 'dashboard') {
    const candidateTab = parts[1] as DashboardTab | undefined;
    const tab: DashboardTab =
      candidateTab && VALID_DASHBOARD_TABS.has(candidateTab) ? candidateTab : 'all';
    return { route: { view: 'dashboard', tab }, isAppHash: true };
  }
  if (parts[0] === 'canvas' && parts[1]) {
    return { route: { view: 'canvas', boardId: decodeURIComponent(parts[1]) }, isAppHash: true };
  }
  if (parts[0] === 'template-editor' && parts[1]) {
    return {
      route: { view: 'template-editor', templateId: decodeURIComponent(parts[1]) },
      isAppHash: true,
    };
  }

  return { route: { view: 'landing' }, isAppHash: true };
}

function serializeRouteToHash(route: AppRoute): string {
  switch (route.view) {
    case 'landing':
      return '#/';
    case 'login':
      return '#/login';
    case 'register':
