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
      return '#/register';
    case 'dashboard':
      return route.tab && route.tab !== 'all' ? `#/dashboard/${route.tab}` : '#/dashboard';
    case 'canvas':
      return `#/canvas/${encodeURIComponent(route.boardId)}`;
    case 'template-editor':
      return `#/template-editor/${encodeURIComponent(route.templateId)}`;
  }
}

function isProtectedView(route: AppRoute): boolean {
  return (
    route.view === 'dashboard' || route.view === 'canvas' || route.view === 'template-editor'
  );
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseHashRoute(window.location.hash).route);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [boards, setBoards] = useState<Board[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [customTemplates, setCustomTemplates] = useState<DiagramTemplate[]>([]);
  const [pendingTemplateId, setPendingTemplateId] = useState<string | null>(null);
  const [pendingRedirectRoute, setPendingRedirectRoute] = useState<AppRoute | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [booting, setBooting] = useState(true);

  const navigate = useCallback((nextRoute: AppRoute, options?: { replace?: boolean }) => {
    setRoute(nextRoute);
    const targetHash = serializeRouteToHash(nextRoute);
    if (window.location.hash !== targetHash) {
      if (options?.replace) {
        window.history.replaceState(null, '', targetHash);
      } else {
        window.location.hash = targetHash;
      }
    }
  }, []);

  const loadWorkspaceData = useCallback(async (activeUser: UserProfile) => {
    await seedUserWorkspaceIfEmpty(activeUser.id, activeUser.name);
    const [userBoards, userFolders, savedTemplates] = await Promise.all([
      storage.getBoardsForUser(activeUser.id),
      storage.getFoldersForUser(activeUser.id),
      storage.getCustomTemplates(),
    ]);
    setBoards(userBoards);
    setFolders(userFolders);
    setCustomTemplates(savedTemplates.filter((t) => !t.userId || t.userId === activeUser.id));
  }, []);

  const expireAndRedirectToLogin = useCallback(
    (message: string) => {
      clearSession();
      setSession(null);
      setUser(null);
      setBoards([]);
      setFolders([]);
      setCustomTemplates([]);
      setAuthNotice(message);
      navigate({ view: 'login' }, { replace: true });
    },
    [navigate]
  );

  // Initial boot: restore valid session, enforce guards & redirects
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const initialParsed = parseHashRoute(window.location.hash);
        const hadRawSession = Boolean(localStorage.getItem(SESSION_KEY));
        const stored = getStoredSession();

        if (stored) {
          const foundUser = await storage.getUserById(stored.userId);
          if (foundUser && active) {
            setSession(stored);
            setUser(foundUser);
            await loadWorkspaceData(foundUser);
            if (isProtectedView(initialParsed.route)) {
              navigate(initialParsed.route, { replace: true });
            } else {
              // Redirect authenticated users visiting landing/login/register to dashboard
              navigate({ view: 'dashboard', tab: 'all' }, { replace: true });
            }
            return;
          }
          clearSession();
        }

        if (!active) return;

        if (isProtectedView(initialParsed.route)) {
          setPendingRedirectRoute(initialParsed.route);
          setAuthNotice(
            hadRawSession
              ? 'Your local session expired. Please sign in again to continue.'
              : 'Please sign in to access your IdeaCanvas workspace.'
          );
          navigate({ view: 'login' }, { replace: true });
        } else if (hadRawSession && (initialParsed.route.view === 'login' || initialParsed.route.view === 'register')) {
          setAuthNotice('Your local session expired. Please sign in again.');
          navigate(initialParsed.route, { replace: true });
        } else if (initialParsed.isAppHash) {
          navigate(initialParsed.route, { replace: true });
        }
      } finally {
        if (active) setBooting(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadWorkspaceData, navigate]);

  // Listen for browser back/forward hash navigation & enforce route guards
  useEffect(() => {
    if (booting) return;

    const onHashChange = () => {
      const { route: parsed } = parseHashRoute(window.location.hash);
      const validSession = getStoredSession();
      const authed = Boolean(user && validSession);

      if (user && !validSession) {
        if (isProtectedView(parsed)) {
          setPendingRedirectRoute(parsed);
        }
        expireAndRedirectToLogin('Your local session expired. Please sign in again.');
        return;
      }

      if (isProtectedView(parsed) && !authed) {
        setPendingRedirectRoute(parsed);
        setAuthNotice('Please sign in to access your IdeaCanvas workspace.');
        navigate({ view: 'login' }, { replace: true });
        return;
      }

      if ((parsed.view === 'login' || parsed.view === 'register') && authed) {
        navigate({ view: 'dashboard', tab: 'all' }, { replace: true });
        return;
      }

      setRoute(parsed);
    };

    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [booting, user, navigate, expireAndRedirectToLogin]);

  // Periodic & cross-tab session expiry enforcement
  useEffect(() => {
    if (!session || !user) return;

    const checkSessionValidity = () => {
      const stored = getStoredSession();
      if (!stored || isSessionExpired(session) || stored.userId !== user.id) {
        if (isProtectedView(route)) {
          setPendingRedirectRoute(route);
        }
        expireAndRedirectToLogin('Your local session expired. Please sign in again.');
      }
    };

    const intervalId = window.setInterval(checkSessionValidity, 10000);
    const onFocus = () => checkSessionValidity();
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === SESSION_KEY) {
        checkSessionValidity();
      }
    };

    window.addEventListener('focus', onFocus);
    window.addEventListener('storage', onStorage);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('storage', onStorage);
    };
  }, [session, user, route, expireAndRedirectToLogin]);

  const handleAuthenticated = useCallback(
    async (authedUser: UserProfile, authedSession: AuthSession) => {
      setAuthNotice(null);
      setUser(authedUser);
      setSession(authedSession);
      await loadWorkspaceData(authedUser);

      if (pendingTemplateId) {
        const tpl =
          BUILT_IN_TEMPLATES.find((t) => t.id === pendingTemplateId) ?? BUILT_IN_TEMPLATES[0];
        const newBoard = createBoardFromTemplate(authedUser.id, tpl);
        await storage.saveBoard(newBoard);
        setBoards((prev) => [newBoard, ...prev]);
        setPendingTemplateId(null);
        setPendingRedirectRoute(null);
        navigate({ view: 'canvas', boardId: newBoard.id });
      } else if (pendingRedirectRoute && isProtectedView(pendingRedirectRoute)) {
        const target = pendingRedirectRoute;
        setPendingRedirectRoute(null);
        navigate(target);
      } else {
        navigate({ view: 'dashboard', tab: 'all' });
      }
    },
    [loadWorkspaceData, pendingTemplateId, pendingRedirectRoute, navigate]
  );

  const handleQuickDemoLogin = async () => {
    const res = await loginAsDemoUser();
    await handleAuthenticated(res.user, res.session);
  };

  const handleSelectTemplateIntent = async (templateId: string) => {
    if (user && session && !isSessionExpired(session)) {
      const tpl =
        [...customTemplates, ...BUILT_IN_TEMPLATES].find((t) => t.id === templateId) ??
        BUILT_IN_TEMPLATES[0];
      const newBoard = createBoardFromTemplate(user.id, tpl);
      await storage.saveBoard(newBoard);
      setBoards((prev) => [newBoard, ...prev]);
      navigate({ view: 'canvas', boardId: newBoard.id });
    } else {
      setPendingTemplateId(templateId);
      setAuthNotice('Sign in or use the Demo Account to open this template in the studio.');
      navigate({ view: 'login' });
    }
  };

  const handleLogout = () => {
    clearSession();
    setSession(null);
    setUser(null);
    setBoards([]);
    setFolders([]);
    setCustomTemplates([]);
    setPendingRedirectRoute(null);
    setAuthNotice(null);
    navigate({ view: 'landing' });
  };

  const handleRenewSession = () => {
    if (!session) return;
    const renewed = renewSession(session);
    setSession(renewed);
  };

