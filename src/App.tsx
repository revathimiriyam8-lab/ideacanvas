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

  const handleCreateBoard = async (board: Board) => {
    await storage.saveBoard(board);
    setBoards((prev) => [board, ...prev.filter((b) => b.id !== board.id)]);
  };

  const handleUpdateBoard = useCallback(async (board: Board) => {
    await storage.saveBoard(board);
    setBoards((prev) =>
      prev
        .map((b) => (b.id === board.id ? board : b))
        .sort((a, b) => b.updatedAt - a.updatedAt)
    );
  }, []);

  const handlePermanentDeleteBoard = async (boardId: string) => {
    await storage.deleteBoardPermanently(boardId);
    setBoards((prev) => prev.filter((b) => b.id !== boardId));
  };

  const handleEmptyTrash = async () => {
    const trashed = boards.filter((b) => b.isDeleted);
    for (const b of trashed) {
      await storage.deleteBoardPermanently(b.id);
    }
    setBoards((prev) => prev.filter((b) => !b.isDeleted));
  };

  const handleCreateFolder = async (folder: Folder) => {
    await storage.saveFolder(folder);
    setFolders((prev) => [...prev, folder]);
  };

  const handleDeleteFolder = async (folderId: string) => {
    await storage.deleteFolder(folderId);
    setFolders((prev) => prev.filter((f) => f.id !== folderId));
    const affected = boards.filter((b) => b.folderId === folderId);
    for (const b of affected) {
      await storage.saveBoard({ ...b, folderId: null });
    }
    setBoards((prev) => prev.map((b) => (b.folderId === folderId ? { ...b, folderId: null } : b)));
  };

  const handleSaveCustomTemplate = async (tpl: DiagramTemplate) => {
    await storage.saveCustomTemplate(tpl);
    setCustomTemplates((prev) => [tpl, ...prev.filter((t) => t.id !== tpl.id)]);
  };

  const handleDeleteCustomTemplate = async (templateId: string) => {
    await storage.deleteCustomTemplate(templateId);
    setCustomTemplates((prev) => prev.filter((t) => t.id !== templateId));
  };

  const handleRestoreWorkspaceBackup = async (backup: {
    boards: Board[];
    folders: Folder[];
    customTemplates: DiagramTemplate[];
  }) => {
    for (const f of backup.folders) {
      await storage.saveFolder(f);
    }
    for (const b of backup.boards) {
      await storage.saveBoard(b);
    }
    for (const t of backup.customTemplates) {
      await storage.saveCustomTemplate(t);
    }
    setFolders((prev) => [...prev, ...backup.folders]);
    setBoards((prev) =>
      [...backup.boards, ...prev].sort((a, b) => b.updatedAt - a.updatedAt)
    );
    setCustomTemplates((prev) => [...backup.customTemplates, ...prev]);
  };

  if (booting) {
    return (
      <div className="min-h-screen bg-[#FAFAFC] flex items-center justify-center">
        <div className="flex items-center gap-3 text-sm font-medium text-[#6E6B7D]">
          <span className="w-4 h-4 rounded-full border-2 border-[#6D4AFF] border-t-transparent animate-spin" />
          <span>Loading IdeaCanvas Studio...</span>
        </div>
      </div>
    );
  }

  const isAuthed = Boolean(user && session && !isSessionExpired(session));
  const isProtectedRoute = isProtectedView(route);

  if (isProtectedRoute && !isAuthed) {
    return (
      <AuthPage
        initialMode="login"
        notice={authNotice ?? 'Please sign in to access your IdeaCanvas workspace.'}
        onBackToLanding={() => {
          setAuthNotice(null);
          navigate({ view: 'landing' });
        }}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  if (route.view === 'landing') {
    return (
      <LandingPage
        isAuthenticated={isAuthed}
        onOpenDashboard={() => navigate({ view: 'dashboard', tab: 'all' })}
        onNavigateLogin={() => {
          setAuthNotice(null);
          navigate({ view: 'login' });
        }}
        onNavigateRegister={() => {
          setAuthNotice(null);
          navigate({ view: 'register' });
        }}
        onQuickDemoLogin={handleQuickDemoLogin}
        onSelectTemplateIntent={handleSelectTemplateIntent}
      />
    );
  }

  if (route.view === 'login' || route.view === 'register') {
    if (isAuthed) {
      return (
        <DashboardPage
          user={user!}
          session={session!}
          boards={boards}
          folders={folders}
          customTemplates={customTemplates}
          activeTab="all"
          onChangeTab={(tab) => navigate({ view: 'dashboard', tab })}
          onOpenBoard={(boardId) => navigate({ view: 'canvas', boardId })}
          onCreateBoard={handleCreateBoard}
          onUpdateBoard={handleUpdateBoard}
          onPermanentDeleteBoard={handlePermanentDeleteBoard}
          onEmptyTrash={handleEmptyTrash}
          onCreateFolder={handleCreateFolder}
          onDeleteFolder={handleDeleteFolder}
          onOpenTemplateEditor={async (tpl) => {
            if (!customTemplates.some((t) => t.id === tpl.id) && tpl.isCustom) {
              await handleSaveCustomTemplate(tpl);
            }
            navigate({ view: 'template-editor', templateId: tpl.id });
          }}
          onDeleteCustomTemplate={handleDeleteCustomTemplate}
          onRestoreWorkspaceBackup={handleRestoreWorkspaceBackup}
          onRenewSession={handleRenewSession}
          onUserUpdated={(updatedUser) => setUser(updatedUser)}
          onLogout={handleLogout}
          onGoLanding={() => navigate({ view: 'landing' })}
        />
      );
    }

    return (
      <AuthPage
        initialMode={route.view}
        notice={authNotice}
        onBackToLanding={() => {
          setAuthNotice(null);
          navigate({ view: 'landing' });
        }}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  if (route.view === 'canvas' && user) {
    const activeBoard = boards.find((b) => b.id === route.boardId);
    if (!activeBoard) {
      return (
        <div className="min-h-screen bg-[#FAFAFC] flex flex-col items-center justify-center p-6 text-center">
          <h1 className="font-display text-lg font-bold text-[#1C1B22] mb-2">
            Board not found
          </h1>
          <p className="text-sm text-[#6E6B7D] mb-5 max-w-sm">
            This board does not exist in your local workspace or may have been permanently erased.
          </p>
          <button
            type="button"
            onClick={() => navigate({ view: 'dashboard', tab: 'all' })}
            className="px-4 py-2 text-xs font-medium text-white bg-[#6D4AFF] hover:bg-[#5B38E5] rounded-lg cursor-pointer"
          >
            Return to Dashboard
          </button>
        </div>
      );
    }

    return (
      <CanvasWorkspace
        key={activeBoard.id}
        mode="board"
        user={user}
        board={activeBoard}
        onSaveBoard={handleUpdateBoard}
        onSaveCustomTemplate={handleSaveCustomTemplate}
        onBackToDashboard={() => navigate({ view: 'dashboard', tab: 'all' })}
      />
    );
  }

  if (route.view === 'template-editor' && user) {
    const tpl =
      [...customTemplates, ...BUILT_IN_TEMPLATES].find((t) => t.id === route.templateId) ??
      customTemplates[0] ??
      BUILT_IN_TEMPLATES[0];

    return (
      <CanvasWorkspace
        key={`tpl_${tpl.id}`}
        mode="template"
        user={user}
        template={tpl}
        onSaveCustomTemplate={handleSaveCustomTemplate}
        onBackToDashboard={() => navigate({ view: 'dashboard', tab: 'templates' })}
      />
    );
  }

  return (
    <DashboardPage
      user={user!}
      session={session!}
      boards={boards}
      folders={folders}
      customTemplates={customTemplates}
      activeTab={route.view === 'dashboard' && route.tab ? route.tab : 'all'}
      onChangeTab={(tab) => navigate({ view: 'dashboard', tab })}
      onOpenBoard={(boardId) => navigate({ view: 'canvas', boardId })}
      onCreateBoard={handleCreateBoard}
      onUpdateBoard={handleUpdateBoard}
      onPermanentDeleteBoard={handlePermanentDeleteBoard}
      onEmptyTrash={handleEmptyTrash}
      onCreateFolder={handleCreateFolder}
      onDeleteFolder={handleDeleteFolder}
      onOpenTemplateEditor={async (tpl) => {
        if (!customTemplates.some((t) => t.id === tpl.id) && tpl.isCustom) {
          await handleSaveCustomTemplate(tpl);
        }
        navigate({ view: 'template-editor', templateId: tpl.id });
      }}
      onDeleteCustomTemplate={handleDeleteCustomTemplate}
      onRestoreWorkspaceBackup={handleRestoreWorkspaceBackup}
      onRenewSession={handleRenewSession}
      onUserUpdated={(updatedUser) => setUser(updatedUser)}
      onLogout={handleLogout}
      onGoLanding={() => navigate({ view: 'landing' })}
    />
  );
}
