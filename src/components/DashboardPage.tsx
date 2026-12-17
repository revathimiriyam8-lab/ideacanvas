import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Clock,
  Copy,
  Download,
  FilePlus2,
  Folder as FolderIcon,
  FolderPlus,
  LayoutTemplate,
  LogOut,
  Menu,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  ShieldAlert,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { DIAGRAM_MODULES, getModuleSpec } from '../data/diagramModules';
import { BUILT_IN_TEMPLATES, cloneEdges, cloneNodes, createBoardFromTemplate } from '../data/templates';
import { updateLocalPassword, updateLocalProfile } from '../lib/auth';
import {
  exportWorkspaceBackup,
  parseImportedBoardJson,
  parseWorkspaceBackup,
} from '../lib/exportImport';
import type {
  AuthSession,
  Board,
  DiagramCategory,
  DiagramTemplate,
  Folder,
  UserProfile,
} from '../types/ideacanvas';

type DashboardTab = 'all' | 'recent' | 'favorites' | 'templates' | 'trash' | 'settings';

interface ConfirmDialogState {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => Promise<void>;
}

interface DashboardPageProps {
  user: UserProfile;
  session: AuthSession;
  boards: Board[];
  folders: Folder[];
  customTemplates: DiagramTemplate[];
  activeTab: DashboardTab;
  onChangeTab: (tab: DashboardTab) => void;
  onOpenBoard: (boardId: string) => void;
  onCreateBoard: (board: Board) => Promise<void>;
  onUpdateBoard: (board: Board) => Promise<void>;
  onPermanentDeleteBoard: (boardId: string) => Promise<void>;
  onEmptyTrash: () => Promise<void>;
  onCreateFolder: (folder: Folder) => Promise<void>;
  onDeleteFolder: (folderId: string) => Promise<void>;
  onOpenTemplateEditor: (template: DiagramTemplate) => void;
  onDeleteCustomTemplate: (templateId: string) => Promise<void>;
  onRestoreWorkspaceBackup: (backup: {
    boards: Board[];
    folders: Folder[];
    customTemplates: DiagramTemplate[];
  }) => Promise<void>;
  onRenewSession: () => void;
  onUserUpdated: (user: UserProfile) => void;
  onLogout: () => void;
  onGoLanding: () => void;
}

function formatRelativeTime(ts: number): string {
  const diffSec = Math.max(1, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(ts).toLocaleDateString();
}

function formatSessionRemaining(expiresAt: number): string {
  const remainingMs = Math.max(0, expiresAt - Date.now());
  const hours = Math.floor(remainingMs / (1000 * 60 * 60));
  const days = Math.floor(hours / 24);
  if (days >= 1) return `${days}d ${hours % 24}h remaining`;
  const mins = Math.max(1, Math.floor(remainingMs / (1000 * 60)));
  if (hours >= 1) return `${hours}h ${mins % 60}m remaining`;
  return `${mins}m remaining`;
}

function BoardMiniPreview({ board }: { board: Board }) {
  const nodes = board.nodes.slice(0, 12);
  if (nodes.length === 0) {
    return (
      <div className="h-28 rounded-lg bg-[#FAFAFC] border border-[#E4E2EC] flex items-center justify-center text-xs text-[#6E6B7D]">
        Blank Canvas
      </div>
    );
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const n of nodes) {
    const w = Number(n.style?.width ?? 180);
    const h = Number(n.style?.height ?? 68);
    minX = Math.min(minX, n.position.x);
    minY = Math.min(minY, n.position.y);
    maxX = Math.max(maxX, n.position.x + w);
    maxY = Math.max(maxY, n.position.y + h);
  }
  const pad = 28;
  const vbW = Math.max(240, maxX - minX + pad * 2);
  const vbH = Math.max(140, maxY - minY + pad * 2);

  return (
    <div className="h-28 rounded-lg bg-[#FAFAFC] border border-[#E4E2EC] overflow-hidden p-1.5">
      <svg
        viewBox={`${minX - pad} ${minY - pad} ${vbW} ${vbH}`}
        className="w-full h-full"
        aria-hidden="true"
      >
        {board.edges.slice(0, 14).map((e) => {
          const s = board.nodes.find((n) => n.id === e.source);
          const t = board.nodes.find((n) => n.id === e.target);
          if (!s || !t) return null;
          const sw = Number(s.style?.width ?? 180);
          const sh = Number(s.style?.height ?? 68);
          const tw = Number(t.style?.width ?? 180);
          const th = Number(t.style?.height ?? 68);
          return (
            <line
              key={e.id}
              x1={s.position.x + sw / 2}
              y1={s.position.y + sh / 2}
              x2={t.position.x + tw / 2}
              y2={t.position.y + th / 2}
              stroke="#C4B5FD"
              strokeWidth="4"
            />
          );
        })}
        {nodes.map((n) => {
          const w = Number(n.style?.width ?? 180);
          const h = Number(n.style?.height ?? 68);
          return (
            <rect
              key={n.id}
              x={n.position.x}
              y={n.position.y}
              width={w}
              height={h}
              rx={n.data.shape === 'pill' ? h / 2 : 10}
              fill={n.data.bgColor ?? '#FFFFFF'}
              stroke={n.data.borderColor ?? '#D4D0E5'}
              strokeWidth="3"
            />
          );
        })}
      </svg>
    </div>
  );
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  user,
  session,
  boards,
  folders,
  customTemplates,
  activeTab,
  onChangeTab,
  onOpenBoard,
  onCreateBoard,
  onUpdateBoard,
  onPermanentDeleteBoard,
  onEmptyTrash,
  onCreateFolder,
  onDeleteFolder,
  onOpenTemplateEditor,
  onDeleteCustomTemplate,
  onRestoreWorkspaceBackup,
  onRenewSession,
  onUserUpdated,
  onLogout,
  onGoLanding,
}) => {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFolderId, setSelectedFolderId] = useState<string | 'all'>('all');
  const [selectedCategory, setSelectedCategory] = useState<DiagramCategory | 'all'>('all');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<DiagramCategory>('mind-map');
  const [newFolderId, setNewFolderId] = useState<string>('');
  const [useStarterTemplate, setUseStarterTemplate] = useState(true);
  const [createError, setCreateError] = useState<string | null>(null);
  const [creatingBoard, setCreatingBoard] = useState(false);

  const [showFolderPrompt, setShowFolderPrompt] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [folderColor, setFolderColor] = useState('#6D4AFF');
  const [folderError, setFolderError] = useState<string | null>(null);

  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);

  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  // Account Settings state
  const [profileName, setProfileName] = useState(user.name);
  const [profileRole, setProfileRole] = useState(user.role);
  const [profileOrg, setProfileOrg] = useState(user.organization);
  const [profileMsg, setProfileMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [currPass, setCurrPass] = useState('');
  const [nextPass, setNextPass] = useState('');
  const [passMsg, setPassMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [sessionMsg, setSessionMsg] = useState<string | null>(null);
  const [backupMsg, setBackupMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setProfileName(user.name);
    setProfileRole(user.role);
    setProfileOrg(user.organization);
  }, [user]);

  const showBanner = (type: 'ok' | 'err', text: string) => {
    setFeedbackBanner({ type, text });
    window.setTimeout(() => {
      setFeedbackBanner((curr) => (curr?.text === text ? null : curr));
    }, 4500);
  };

  const activeBoards = useMemo(() => boards.filter((b) => !b.isDeleted), [boards]);
  const trashedBoards = useMemo(() => boards.filter((b) => b.isDeleted), [boards]);

  const allTemplates = useMemo(
    () => [...customTemplates, ...BUILT_IN_TEMPLATES],
    [customTemplates]
  );

  // Search across board metadata AND deep board contents (nodes, descriptions, comments)
  const filteredBoards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = activeTab === 'trash' ? trashedBoards : activeBoards;

    if (activeTab === 'favorites') {
      list = list.filter((b) => b.isFavorite);
    } else if (activeTab === 'recent') {
      list = [...list].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 8);
    }

    if (activeTab !== 'trash' && selectedFolderId !== 'all') {
      list = list.filter((b) => b.folderId === selectedFolderId);
    }

    if (selectedCategory !== 'all') {
      list = list.filter((b) => b.category === selectedCategory);
    }

    if (!q) return list;

    return list.filter((board) => {
      if (
        board.title.toLowerCase().includes(q) ||
        board.description.toLowerCase().includes(q) ||
        getModuleSpec(board.category).name.toLowerCase().includes(q)
      ) {
        return true;
      }
      const nodeHit = board.nodes.some(
        (n) =>
          n.data.label.toLowerCase().includes(q) ||
          (n.data.description && n.data.description.toLowerCase().includes(q)) ||
          (n.data.roleTitle && n.data.roleTitle.toLowerCase().includes(q))
      );
      if (nodeHit) return true;
      return board.comments.some((c) => c.text.toLowerCase().includes(q));
    });
  }, [activeBoards, trashedBoards, activeTab, selectedFolderId, selectedCategory, searchQuery]);

  const openCreateBoardModal = () => {
    setCreateError(null);
    setNewTitle('');
    setShowCreateModal(true);
  };

  const handleCreateNewBoard = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    const trimmed = newTitle.trim();
    if (trimmed.length < 2) {
      setCreateError('Please enter a board title of at least 2 characters.');
      return;
    }

    setCreatingBoard(true);
    try {
      const spec = getModuleSpec(newCategory);
      const tpl =
        BUILT_IN_TEMPLATES.find((t) => t.category === newCategory) ?? BUILT_IN_TEMPLATES[0];

      const created: Board = useStarterTemplate
        ? createBoardFromTemplate(user.id, tpl, {
            title: trimmed,
            folderId: newFolderId || null,
          })
        : {
            id: `brd_${crypto.randomUUID().slice(0, 10)}`,
            userId: user.id,
            title: trimmed,
            description: spec.description,
            category: newCategory,
            folderId: newFolderId || null,
            isFavorite: false,
            isDeleted: false,
            deletedAt: null,
            nodes: [],
            edges: [],
            viewport: { x: 80, y: 80, zoom: 1 },
            gridEnabled: true,
            snapToGrid: true,
            gridSize: 16,
            comments: [],
            versions: [
              {
                id: `ver_${crypto.randomUUID().slice(0, 8)}`,
                label: 'Blank Canvas Created',
                createdAt: Date.now(),
                authorName: user.name,
                nodes: [],
                edges: [],
              },
            ],
            createdAt: Date.now(),
            updatedAt: Date.now(),
          };

      await onCreateBoard(created);
      setShowCreateModal(false);
      setNewTitle('');
      onOpenBoard(created.id);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Unable to create board.');
    } finally {
      setCreatingBoard(false);
    }
  };

  const handleUseTemplate = async (template: DiagramTemplate) => {
    const board = createBoardFromTemplate(user.id, template, {
      title: `${template.title}`,
      folderId: selectedFolderId !== 'all' ? selectedFolderId : null,
    });
    await onCreateBoard(board);
    onOpenBoard(board.id);
  };

  const handleDuplicateBoard = async (board: Board) => {
    const now = Date.now();
    const copy: Board = {
      ...board,
      id: `brd_${crypto.randomUUID().slice(0, 10)}`,
      title: `${board.title} (Copy)`,
      isFavorite: false,
      nodes: cloneNodes(board.nodes),
      edges: cloneEdges(board.edges),
      comments: [],
      versions: [
        {
          id: `ver_${crypto.randomUUID().slice(0, 8)}`,
          label: `Duplicated from "${board.title}"`,
          createdAt: now,
          authorName: user.name,
          nodes: cloneNodes(board.nodes),
          edges: cloneEdges(board.edges),
        },
      ],
      createdAt: now,
      updatedAt: now,
    };
    await onCreateBoard(copy);
    showBanner('ok', `Duplicated "${board.title}".`);
  };

  const handleToggleFavorite = async (board: Board) => {
    await onUpdateBoard({ ...board, isFavorite: !board.isFavorite });
  };

  const handleMoveToTrash = async (board: Board) => {
    await onUpdateBoard({
      ...board,
      isDeleted: true,
      deletedAt: Date.now(),
      updatedAt: Date.now(),
    });
    showBanner('ok', `Moved "${board.title}" to Recently Deleted.`);
  };

  const handleRestoreBoard = async (board: Board) => {
    await onUpdateBoard({
      ...board,
      isDeleted: false,
      deletedAt: null,
      updatedAt: Date.now(),
    });
    showBanner('ok', `Restored "${board.title}" to All Boards.`);
  };

  const handleChangeFolder = async (board: Board, folderId: string) => {
    await onUpdateBoard({
      ...board,
      folderId: folderId || null,
      updatedAt: Date.now(),
    });
  };

  const handleCreateFolderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFolderError(null);
    const trimmed = folderName.trim();
    if (trimmed.length < 2) {
      setFolderError('Folder name must be at least 2 characters.');
      return;
    }
    if (folders.some((f) => f.name.toLowerCase() === trimmed.toLowerCase())) {
      setFolderError('A folder with this name already exists.');
      return;
    }
    await onCreateFolder({
      id: `fld_${crypto.randomUUID().slice(0, 8)}`,
      userId: user.id,
      name: trimmed,
      color: folderColor,
      createdAt: Date.now(),
    });
    setFolderName('');
    setShowFolderPrompt(false);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      if (text.includes('"ideacanvas.workspace-backup.v1"')) {
        const backup = parseWorkspaceBackup(text, user.id);
        setConfirmDialog({
          title: 'Restore Workspace Backup?',
          message: `This file contains ${backup.boards.length} board(s), ${backup.folders.length} folder(s), and ${backup.customTemplates.length} custom template(s). They will be added to your current local workspace.`,
          confirmLabel: 'Restore Backup',
          onConfirm: async () => {
            await onRestoreWorkspaceBackup(backup);
            showBanner(
              'ok',
              `Restored ${backup.boards.length} board(s) and ${backup.folders.length} folder(s) from backup.`
            );
          },
        });
      } else {
        const imported = parseImportedBoardJson(text, user.id);
        await onCreateBoard(imported);
        showBanner('ok', `Imported "${imported.title}" (${imported.nodes.length} nodes).`);
      }
    } catch (err) {
      showBanner('err', err instanceof Error ? err.message : 'Unable to import JSON file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleBackupFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBackupMsg(null);
    try {
      const text = await file.text();
      const backup = parseWorkspaceBackup(text, user.id);
      setConfirmDialog({
        title: 'Restore Workspace Backup?',
        message: `Restore ${backup.boards.length} board(s), ${backup.folders.length} folder(s), and ${backup.customTemplates.length} custom template(s) into "${user.name}"'s local workspace? Existing boards will remain untouched.`,
        confirmLabel: 'Restore Workspace',
        onConfirm: async () => {
          await onRestoreWorkspaceBackup(backup);
          setBackupMsg({
            type: 'ok',
            text: `Restored ${backup.boards.length} board(s), ${backup.folders.length} folder(s), and ${backup.customTemplates.length} template(s).`,
          });
        },
      });
    } catch (err) {
      setBackupMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Invalid workspace backup file.',
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    const trimmedName = profileName.trim();
    if (trimmedName.length < 2) {
      setProfileMsg({ type: 'err', text: 'Display name must be at least 2 characters.' });
      return;
    }
    try {
      const updated = await updateLocalProfile(user.id, {
        name: trimmedName,
        role: profileRole.trim() || 'Visual Thinker',
        organization: profileOrg.trim() || 'Independent Studio',
      });
      onUserUpdated(updated);
      setProfileMsg({ type: 'ok', text: 'Profile details updated locally.' });
      window.setTimeout(() => setProfileMsg(null), 3500);
    } catch (err) {
      setProfileMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save profile changes.',
      });
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMsg(null);
    if (!currPass) {
      setPassMsg({ type: 'err', text: 'Please enter your current password.' });
      return;
    }
    if (nextPass.length < 6) {
      setPassMsg({ type: 'err', text: 'New password must be at least 6 characters.' });
      return;
    }
    if (currPass === nextPass) {
      setPassMsg({ type: 'err', text: 'New password must differ from your current password.' });
      return;
    }
    try {
      await updateLocalPassword(user.id, currPass, nextPass);
      setCurrPass('');
      setNextPass('');
      setPassMsg({ type: 'ok', text: 'Local password updated.' });
    } catch (err) {
      setPassMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to update password.',
      });
    }
  };

  const handleCreateBlankCustomTemplate = () => {
    const now = Date.now();
    const blankTpl: DiagramTemplate = {
      id: `ctpl_${crypto.randomUUID().slice(0, 8)}`,
      title: 'Custom Studio Template',
      description: 'Reusable diagram layout created in Template Editor',
      category: 'mind-map',
      isCustom: true,
      userId: user.id,
      nodes: [
        {
          id: 'tpl-n1',
          type: 'studio',
          position: { x: 260, y: 160 },
          style: { width: 210, height: 70 },
          data: {
            label: 'Template Anchor Node',
            nodeKind: 'concept',
            bgColor: '#EDE9FE',
            borderColor: '#6D4AFF',
            textColor: '#1C1B22',
            borderStyle: 'solid',
            borderWidth: 1.5,
            shape: 'rounded',
          },
        },
      ],
      edges: [],
      createdAt: now,
      updatedAt: now,
    };
    onOpenTemplateEditor(blankTpl);
  };

  const sidebarContent = (
    <div className="h-full flex flex-col justify-between bg-white">
      <div>
        <div className="h-16 px-5 border-b border-[#E4E2EC] flex items-center justify-between">
          <button
            type="button"
            onClick={onGoLanding}
            className="font-display text-lg font-bold tracking-tight text-[#1C1B22] hover:text-[#6D4AFF] transition-colors cursor-pointer"
          >
            IdeaCanvas
          </button>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#6E6B7D]">Studio</span>
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              className="md:hidden p-1.5 rounded-lg text-[#6E6B7D] hover:bg-[#F5F3FF] cursor-pointer"
              aria-label="Close sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-3 space-y-1">
          {(
            [
              { id: 'all', label: 'All Boards', count: activeBoards.length, icon: FilePlus2 },
              {
                id: 'recent',
                label: 'Recent Boards',
                count: Math.min(8, activeBoards.length),
                icon: RotateCcw,
              },
              {
                id: 'favorites',
                label: 'Favorites',
                count: activeBoards.filter((b) => b.isFavorite).length,
                icon: Star,
              },
              {
                id: 'templates',
                label: 'Templates',
                count: allTemplates.length,
                icon: LayoutTemplate,
              },
              {
                id: 'trash',
                label: 'Recently Deleted',
                count: trashedBoards.length,
                icon: Trash2,
              },
              { id: 'settings', label: 'Account Settings', count: null, icon: Settings },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onChangeTab(item.id);
                  if (item.id !== 'all') setSelectedFolderId('all');
                  setMobileSidebarOpen(false);
                }}
                className={`w-full px-3 py-2 rounded-lg flex items-center justify-between text-sm transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#EDE9FE] text-[#4C2CE0] font-medium'
                    : 'text-[#4A4858] hover:bg-[#F5F3FF] hover:text-[#1C1B22]'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.count !== null && (
                  <span className="font-mono-tabular text-xs opacity-75">{item.count}</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Folders Section */}
        <div className="px-4 pt-4 pb-2 border-t border-[#E4E2EC] mt-2">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[#6E6B7D]">Folders</span>
            <button
              type="button"
              onClick={() => {
                setFolderError(null);
                setShowFolderPrompt((v) => !v);
              }}
              className="p-1 rounded hover:bg-[#F5F3FF] text-[#6E6B7D] hover:text-[#6D4AFF] cursor-pointer"
              title="Create folder"
            >
              <FolderPlus className="w-4 h-4" />
            </button>
          </div>

          {showFolderPrompt && (
            <form
              onSubmit={handleCreateFolderSubmit}
              className="mb-3 p-2.5 rounded-lg bg-[#FAFAFC] border border-[#E4E2EC] space-y-2"
            >
              <input
                type="text"
                value={folderName}
                onChange={(e) => {
                  setFolderName(e.target.value);
                  setFolderError(null);
                }}
                placeholder="Folder name"
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E4E2EC] rounded focus:outline-none focus:border-[#6D4AFF]"
              />
              {folderError && <div className="text-[11px] text-[#DC2626]">{folderError}</div>}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {['#6D4AFF', '#1C1B22', '#10B981', '#D97706'].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setFolderColor(c)}
                      className={`w-4 h-4 rounded-full cursor-pointer ${
                        folderColor === c ? 'ring-2 ring-offset-1 ring-[#6D4AFF]' : ''
                      }`}
                      style={{ backgroundColor: c }}
                      aria-label={`Folder color ${c}`}
                    />
                  ))}
                </div>
                <button
                  type="submit"
                  className="px-2.5 py-1 text-xs font-medium bg-[#6D4AFF] text-white rounded cursor-pointer"
                >
                  Add
                </button>
              </div>
            </form>
          )}

          <div className="space-y-1">
            <button
              type="button"
              onClick={() => {
                onChangeTab('all');
                setSelectedFolderId('all');
                setMobileSidebarOpen(false);
              }}
              className={`w-full px-2.5 py-1.5 rounded-md flex items-center justify-between text-xs cursor-pointer ${
                selectedFolderId === 'all' && activeTab === 'all'
                  ? 'bg-[#F5F3FF] text-[#1C1B22] font-medium'
                  : 'text-[#4A4858] hover:bg-[#FAFAFC]'
              }`}
            >
              <span>All Folders</span>
              <span className="font-mono-tabular text-[#6E6B7D]">{activeBoards.length}</span>
            </button>
            {folders.map((folder) => {
              const count = activeBoards.filter((b) => b.folderId === folder.id).length;
              const active = selectedFolderId === folder.id && activeTab === 'all';
              return (
                <div
                  key={folder.id}
                  className={`group flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs ${
                    active ? 'bg-[#F5F3FF] text-[#1C1B22] font-medium' : 'text-[#4A4858] hover:bg-[#FAFAFC]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onChangeTab('all');
                      setSelectedFolderId(folder.id);
                      setMobileSidebarOpen(false);
                    }}
                    className="flex items-center gap-2 truncate flex-1 text-left cursor-pointer"
                  >
                    <FolderIcon className="w-3.5 h-3.5 shrink-0" style={{ color: folder.color }} />
                    <span className="truncate">{folder.name}</span>
                  </button>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono-tabular text-[#6E6B7D]">{count}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDialog({
                          title: 'Delete Folder?',
                          message: `Delete folder "${folder.name}"? Boards inside will remain safe under Unfiled.`,
                          confirmLabel: 'Delete Folder',
                          danger: true,
                          onConfirm: async () => {
                            if (selectedFolderId === folder.id) setSelectedFolderId('all');
                            await onDeleteFolder(folder.id);
                          },
                        });
                      }}
                      className="md:opacity-0 md:group-hover:opacity-100 text-[#6E6B7D] hover:text-[#DC2626] cursor-pointer"
                      title="Delete folder"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* User Profile Footer */}
      <div className="p-4 border-t border-[#E4E2EC] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-white shrink-0"
            style={{ backgroundColor: user.avatarColor }}
          >
            {user.name
              .split(' ')
              .map((p) => p[0])
              .join('')
              .slice(0, 2)
              .toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#1C1B22] truncate">{user.name}</div>
            <div className="text-[11px] text-[#6E6B7D] truncate">{user.role}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="p-2 rounded-lg text-[#6E6B7D] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
          title="Sign out"
          aria-label="Sign out"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAFAFC] flex">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden md:block w-[264px] shrink-0 border-r border-[#E4E2EC]">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-40 md:hidden flex">
          <div
            className="fixed inset-0 bg-[#1C1B22]/40"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <aside className="relative z-10 w-[272px] max-w-[85vw] h-full border-r border-[#E4E2EC] shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Workspace Header */}
        <header className="h-16 px-4 sm:px-6 bg-white border-b border-[#E4E2EC] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="md:hidden p-2 rounded-lg border border-[#E4E2EC] text-[#1C1B22] hover:bg-[#F5F3FF] cursor-pointer"
              aria-label="Open workspace navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-sm text-[#6E6B7D] flex items-center gap-2 truncate">
              <span className="hidden sm:inline">Workspace</span>
              <span className="hidden sm:inline">/</span>
              <span className="font-medium text-[#1C1B22] truncate">
                {activeTab === 'all' &&
                  (selectedFolderId === 'all'
                    ? 'All Boards'
                    : folders.find((f) => f.id === selectedFolderId)?.name ?? 'Folder')}
                {activeTab === 'recent' && 'Recent Boards'}
                {activeTab === 'favorites' && 'Favorites'}
                {activeTab === 'templates' && 'Template Gallery'}
                {activeTab === 'trash' && 'Recently Deleted'}
                {activeTab === 'settings' && 'Account Settings'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#1C1B22] bg-white border border-[#E4E2EC] hover:border-[#6D4AFF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Import JSON</span>
            </button>
            <button
              type="button"
              onClick={openCreateBoardModal}
              className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 text-xs font-medium text-white bg-[#6D4AFF] hover:bg-[#5B38E5] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Board</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {feedbackBanner && (
            <div
              role={feedbackBanner.type === 'err' ? 'alert' : 'status'}
              className={`mb-4 px-4 py-2.5 rounded-lg border text-xs font-medium flex items-center justify-between gap-3 ${
                feedbackBanner.type === 'err'
                  ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                  : 'bg-[#EDE9FE] border-[#C4B5FD] text-[#3B28A8]'
              }`}
            >
              <span>{feedbackBanner.text}</span>
              <button
                type="button"
                onClick={() => setFeedbackBanner(null)}
                className="p-0.5 rounded hover:bg-black/5 cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Boards Views (All / Recent / Favorites / Trash) */}
          {(activeTab === 'all' ||
            activeTab === 'recent' ||
            activeTab === 'favorites' ||
            activeTab === 'trash') && (
            <div>
              {/* Search & Category Filter Bar */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-[#6E6B7D] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search boards, node labels, descriptions, comments..."
                    className="w-full pl-10 pr-8 py-2 text-sm bg-white border border-[#E4E2EC] rounded-lg focus:outline-none focus:border-[#6D4AFF]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6E6B7D] hover:text-[#1C1B22] cursor-pointer"
                      aria-label="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={selectedCategory}
                    onChange={(e) =>
                      setSelectedCategory(e.target.value as DiagramCategory | 'all')
                    }
                    className="px-3 py-2 text-xs font-medium bg-white border border-[#E4E2EC] rounded-lg text-[#1C1B22] focus:outline-none focus:border-[#6D4AFF]"
                    aria-label="Filter by diagram category"
                  >
                    <option value="all">All Diagram Types</option>
                    {DIAGRAM_MODULES.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>

                  {activeTab === 'trash' && trashedBoards.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDialog({
                          title: 'Empty Recently Deleted?',
                          message: `Permanently delete all ${trashedBoards.length} board(s) in Recently Deleted? This cannot be undone.`,
                          confirmLabel: 'Empty Trash',
                          danger: true,
                          onConfirm: async () => {
                            await onEmptyTrash();
                            showBanner('ok', 'Emptied Recently Deleted.');
                          },
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] hover:bg-[#FEE2E2] rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Empty Trash</span>
                    </button>
                  )}
                </div>
              </div>

              {filteredBoards.length === 0 ? (
                <div className="bg-white border border-[#E4E2EC] rounded-xl p-10 sm:p-12 text-center">
                  <h2 className="font-display text-lg font-semibold text-[#1C1B22] mb-2">
                    {activeTab === 'trash'
                      ? 'Recently Deleted is empty'
                      : searchQuery || selectedCategory !== 'all'
                        ? 'No boards match your filters'
                        : activeTab === 'favorites'
                          ? 'No favorite boards yet'
                          : 'No boards in this view yet'}
                  </h2>
                  <p className="text-sm text-[#6E6B7D] mb-6 max-w-md mx-auto">
                    {activeTab === 'trash'
                      ? 'Deleted boards appear here so you can restore them or permanently erase them.'
                      : searchQuery || selectedCategory !== 'all'
                        ? 'Try clearing your search query or switching the diagram category filter.'
                        : activeTab === 'favorites'
                          ? 'Click the star icon on any board card to pin it here for fast access.'
                          : 'Create a new diagram board or start from one of the 10 built-in templates.'}
                  </p>
                  {(searchQuery || selectedCategory !== 'all') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedCategory('all');
                      }}
                      className="mr-2 inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#1C1B22] bg-[#F5F3FF] hover:bg-[#EDE9FE] rounded-lg cursor-pointer"
                    >
                      Clear Filters
                    </button>
                  )}
                  {activeTab !== 'trash' && activeTab !== 'favorites' && (
                    <button
                      type="button"
                      onClick={openCreateBoardModal}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#6D4AFF] hover:bg-[#5B38E5] rounded-lg cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Create Board</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filteredBoards.map((board) => {
                    const mod = getModuleSpec(board.category);
                    const folder = folders.find((f) => f.id === board.folderId);
                    return (
                      <div
                        key={board.id}
                        className="bg-white border border-[#E4E2EC] hover:border-[#6D4AFF] rounded-xl p-4 flex flex-col justify-between transition-colors"
                      >
                        <div>
                          <div
                            onClick={() => !board.isDeleted && onOpenBoard(board.id)}
                            className={!board.isDeleted ? 'cursor-pointer' : ''}
                          >
                            <BoardMiniPreview board={board} />
                          </div>

                          <div className="mt-3.5 flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => !board.isDeleted && onOpenBoard(board.id)}
                              className="text-left font-display text-sm font-semibold text-[#1C1B22] hover:text-[#6D4AFF] transition-colors line-clamp-1 cursor-pointer"
                            >
                              {board.title}
                            </button>
                            {!board.isDeleted && (
                              <button
                                type="button"
                                onClick={() => handleToggleFavorite(board)}
                                className={`p-1 rounded transition-colors cursor-pointer ${
                                  board.isFavorite
                                    ? 'text-[#D97706]'
                                    : 'text-[#9E99B3] hover:text-[#1C1B22]'
                                }`}
                                title={
                                  board.isFavorite ? 'Remove from favorites' : 'Add to favorites'
                                }
                              >
                                <Star
                                  className="w-4 h-4"
                                  fill={board.isFavorite ? 'currentColor' : 'none'}
                                />
                              </button>
                            )}
                          </div>

                          {/* Zero-pill metadata */}
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6E6B7D]">
                            <span>{mod.shortName}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{board.nodes.length} nodes</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatRelativeTime(board.updatedAt)}</span>
                            {folder && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{folder.name}</span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="mt-4 pt-3 border-t border-[#E4E2EC] flex items-center justify-between gap-2">
                          {board.isDeleted ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleRestoreBoard(board)}
                                className="px-3 py-1.5 text-xs font-medium text-[#1C1B22] bg-[#F5F3FF] hover:bg-[#EDE9FE] rounded-md cursor-pointer"
                              >
                                Restore
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDialog({
                                    title: 'Delete Board Forever?',
                                    message: `Permanently delete "${board.title}" and all its snapshots? This action cannot be undone.`,
                                    confirmLabel: 'Delete Forever',
                                    danger: true,
                                    onConfirm: async () => {
                                      await onPermanentDeleteBoard(board.id);
                                      showBanner('ok', `Permanently deleted "${board.title}".`);
                                    },
                                  })
                                }
                                className="px-3 py-1.5 text-xs font-medium text-[#DC2626] hover:bg-[#FEF2F2] rounded-md cursor-pointer"
                              >
                                Delete Forever
                              </button>
                            </>
                          ) : (
                            <>
                              <select
                                value={board.folderId ?? ''}
                                onChange={(e) => handleChangeFolder(board, e.target.value)}
                                className="text-xs text-[#4A4858] bg-[#FAFAFC] border border-[#E4E2EC] rounded-md px-2 py-1 max-w-[130px] truncate"
                                aria-label={`Move ${board.title} to folder`}
                              >
                                <option value="">Unfiled</option>
                                {folders.map((f) => (
                                  <option key={f.id} value={f.id}>
                                    {f.name}
                                  </option>
                                ))}
                              </select>

                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleDuplicateBoard(board)}
                                  className="p-1.5 rounded-md text-[#6E6B7D] hover:text-[#1C1B22] hover:bg-[#F5F3FF] cursor-pointer"
                                  title="Duplicate board"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMoveToTrash(board)}
                                  className="p-1.5 rounded-md text-[#6E6B7D] hover:text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                                  title="Move to Recently Deleted"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onOpenBoard(board.id)}
                                  className="ml-1 px-3 py-1 text-xs font-medium text-white bg-[#1C1B22] hover:bg-[#6D4AFF] rounded-md transition-colors cursor-pointer"
                                >
                                  Open
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Templates Gallery & Template Editor Launcher */}
          {activeTab === 'templates' && (
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#1C1B22]">
                    Template Gallery & Editor
                  </h1>
                  <p className="text-sm text-[#4A4858]">
                    Launch any diagram module directly or customize layouts inside the Template
                    Editor.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCreateBlankCustomTemplate}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1C1B22] hover:bg-[#6D4AFF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Custom Template</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {allTemplates.map((tpl) => {
                  const mod = getModuleSpec(tpl.category);
                  return (
                    <div
                      key={tpl.id}
                      className="bg-white border border-[#E4E2EC] rounded-xl p-5 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-[#6E6B7D] mb-2">
                          <span>
                            {mod.name} · {tpl.nodes.length} nodes
                          </span>
                          <span>{tpl.isCustom ? 'Custom Template' : 'Studio Built-in'}</span>
                        </div>
                        <h3 className="font-display text-base font-semibold text-[#1C1B22] mb-1.5">
                          {tpl.title}
                        </h3>
                        <p className="text-xs text-[#4A4858] leading-relaxed mb-4">
                          {tpl.description}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-[#E4E2EC] flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenTemplateEditor(tpl)}
                          className="px-3 py-1.5 text-xs font-medium text-[#1C1B22] bg-[#F5F3FF] hover:bg-[#EDE9FE] rounded-md cursor-pointer"
                        >
                          Edit Template
                        </button>
                        <div className="flex items-center gap-1.5">
                          {tpl.isCustom && (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDialog({
                                  title: 'Delete Custom Template?',
                                  message: `Delete "${tpl.title}" from your template gallery?`,
                                  confirmLabel: 'Delete Template',
                                  danger: true,
                                  onConfirm: async () => {
                                    await onDeleteCustomTemplate(tpl.id);
                                    showBanner('ok', `Deleted template "${tpl.title}".`);
                                  },
                                })
                              }
                              className="p-1.5 rounded-md text-[#6E6B7D] hover:text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                              title="Delete custom template"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleUseTemplate(tpl)}
                            className="px-3 py-1.5 text-xs font-medium text-white bg-[#6D4AFF] hover:bg-[#5B38E5] rounded-md cursor-pointer"
                          >
                            Use Template
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Account Settings Tab */}
          {activeTab === 'settings' && (
            <div className="max-w-3xl space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold text-[#1C1B22]">
                  Account & Workspace Settings
                </h1>
                <p className="text-sm text-[#4A4858]">
                  Manage your local profile, session lifetime, credentials, and full workspace
                  backups.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-white border border-[#E4E2EC] flex items-start gap-3 text-xs text-[#4A4858]">
                <ShieldAlert className="w-4 h-4 text-[#6D4AFF] shrink-0 mt-0.5" />
                <div>
                  <strong>Local Session Active ({session.isDemo ? 'Demo Account' : 'Local Profile'}):</strong>{' '}
                  Credentials and boards are stored in browser IndexedDB & LocalStorage. This local
                  auth system is intended for offline studio use and demonstration, not production
                  enterprise security.
                </div>
              </div>

              {/* Session & Expiry Management */}
              <div className="bg-white border border-[#E4E2EC] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 font-display text-base font-semibold text-[#1C1B22]">
                    <Clock className="w-4 h-4 text-[#6D4AFF]" />
                    <span>Local Session Lifetime</span>
                  </div>
                  <p className="text-xs text-[#6E6B7D]">
                    Expires {new Date(session.expiresAt).toLocaleString()} (
                    {formatSessionRemaining(session.expiresAt)})
                  </p>
                  {sessionMsg && <p className="text-xs text-[#16A34A]">{sessionMsg}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onRenewSession();
                    setSessionMsg('Session extended for 7 days.');
                    window.setTimeout(() => setSessionMsg(null), 3000);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#1C1B22] bg-[#F5F3FF] hover:bg-[#EDE9FE] border border-[#DDD6FE] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-[#6D4AFF]" />
                  <span>Renew Session (+7d)</span>
                </button>
              </div>

              {/* Workspace Backup & Restore */}
              <div className="bg-white border border-[#E4E2EC] rounded-xl p-6 space-y-4">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#1C1B22]">
                    Workspace Backup & Restore
                  </h2>
                  <p className="text-xs text-[#6E6B7D] mt-0.5">
                    Export all {boards.length} boards, {folders.length} folders, and{' '}
                    {customTemplates.length} custom templates as a single JSON archive, or restore
                    from a saved backup.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      exportWorkspaceBackup(user, boards, folders, customTemplates);
                      setBackupMsg({ type: 'ok', text: 'Downloaded workspace backup JSON.' });
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1C1B22] hover:bg-[#6D4AFF] rounded-lg cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Full Backup (.json)</span>
                  </button>
                  <input
                    ref={backupInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleBackupFileSelected}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => backupInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#1C1B22] bg-white border border-[#E4E2EC] hover:border-[#6D4AFF] rounded-lg cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Restore from Backup (.json)</span>
                  </button>
                </div>
                {backupMsg && (
                  <p
                    className={`text-xs ${
                      backupMsg.type === 'err' ? 'text-[#DC2626]' : 'text-[#16A34A]'
                    }`}
                  >
                    {backupMsg.text}
                  </p>
                )}
              </div>

              <form
                onSubmit={handleSaveProfile}
                noValidate
                className="bg-white border border-[#E4E2EC] rounded-xl p-6 space-y-4"
              >
                <h2 className="font-display text-base font-semibold text-[#1C1B22]">
                  Profile Details
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#1C1B22] mb-1">
                      Display Name
                    </label>
                    <input
                      type="text"
                      value={profileName}
                      onChange={(e) => {
                        setProfileName(e.target.value);
                        setProfileMsg(null);
                      }}
                      className="w-full px-3 py-2 text-sm border border-[#E4E2EC] rounded-lg focus:outline-none focus:border-[#6D4AFF]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#1C1B22] mb-1">Email</label>
                    <input
                      type="email"
                      disabled
                      value={user.email}
                      className="w-full px-3 py-2 text-sm bg-[#FAFAFC] text-[#6E6B7D] border border-[#E4E2EC] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#1C1B22] mb-1">Role</label>
                    <input
                      type="text"
                      value={profileRole}
                      onChange={(e) => setProfileRole(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#E4E2EC] rounded-lg focus:outline-none focus:border-[#6D4AFF]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#1C1B22] mb-1">
                      Organization
                    </label>
                    <input
                      type="text"
                      value={profileOrg}
                      onChange={(e) => setProfileOrg(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#E4E2EC] rounded-lg focus:outline-none focus:border-[#6D4AFF]"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2">
                  <span
                    className={`text-xs ${
                      profileMsg?.type === 'err' ? 'text-[#DC2626]' : 'text-[#16A34A]'
                    }`}
                  >
                    {profileMsg?.text ?? ''}
                  </span>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-medium text-white bg-[#6D4AFF] hover:bg-[#5B38E5] rounded-lg cursor-pointer"
                  >
                    Save Profile
                  </button>
                </div>
              </form>

              <form
                onSubmit={handleChangePassword}
                noValidate
                className="bg-white border border-[#E4E2EC] rounded-xl p-6 space-y-4"
              >
                <h2 className="font-display text-base font-semibold text-[#1C1B22]">
                  Update Local Password
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#1C1B22] mb-1">
                      Current Password
                    </label>
                    <input
                      type="password"
                      required
                      value={currPass}
                      onChange={(e) => setCurrPass(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#E4E2EC] rounded-lg focus:outline-none focus:border-[#6D4AFF]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#1C1B22] mb-1">
                      New Password
                    </label>
                    <input
                      type="password"
                      required
                      value={nextPass}
                      onChange={(e) => setNextPass(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full px-3 py-2 text-sm border border-[#E4E2EC] rounded-lg focus:outline-none focus:border-[#6D4AFF]"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2">
                  <span
                    className={`text-xs ${
                      passMsg?.type === 'err' ? 'text-[#DC2626]' : 'text-[#16A34A]'
                    }`}
                  >
                    {passMsg?.text ?? ''}
                  </span>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-medium text-white bg-[#1C1B22] hover:bg-[#6D4AFF] rounded-lg cursor-pointer"
                  >
                    Change Password
                  </button>
                </div>
              </form>
            </div>
          )}
        </main>
      </div>

      {/* Create Board Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-[#1C1B22]/40 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white border border-[#E4E2EC] rounded-xl p-6">
            <h2 className="font-display text-lg font-bold text-[#1C1B22] mb-1">
              Create New Diagram Board
            </h2>
            <p className="text-xs text-[#6E6B7D] mb-5">
              Choose a diagram module, optional folder, and whether to pre-populate with starter
              nodes.
            </p>

            {createError && (
              <div
                role="alert"
                className="mb-4 px-3.5 py-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]"
              >
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateNewBoard} noValidate className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#1C1B22] mb-1">Board Title</label>
                <input
                  type="text"
                  autoFocus
                  value={newTitle}
                  onChange={(e) => {
                    setNewTitle(e.target.value);
                    setCreateError(null);
                  }}
                  placeholder="e.g. Q4 System Architecture"
                  className="w-full px-3.5 py-2 text-sm border border-[#E4E2EC] rounded-lg focus:outline-none focus:border-[#6D4AFF]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#1C1B22] mb-1">
                    Diagram Module
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as DiagramCategory)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#E4E2EC] rounded-lg focus:outline-none focus:border-[#6D4AFF]"
                  >
                    {DIAGRAM_MODULES.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1C1B22] mb-1">Folder</label>
                  <select
                    value={newFolderId}
                    onChange={(e) => setNewFolderId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#E4E2EC] rounded-lg focus:outline-none focus:border-[#6D4AFF]"
                  >
                    <option value="">Unfiled</option>
                    {folders.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-xs text-[#4A4858] cursor-pointer">
                <input
                  type="checkbox"
                  checked={useStarterTemplate}
                  onChange={(e) => setUseStarterTemplate(e.target.checked)}
                  className="rounded border-[#D4D0E5] text-[#6D4AFF]"
                />
                <span>Start with domain starter nodes (recommended)</span>
              </label>

              <div className="pt-3 border-t border-[#E4E2EC] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-xs font-medium text-[#4A4858] hover:text-[#1C1B22] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingBoard}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#6D4AFF] hover:bg-[#5B38E5] rounded-lg cursor-pointer disabled:opacity-60"
                >
                  {creatingBoard ? 'Creating...' : 'Create & Open Canvas'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* In-App Confirmation Dialog */}
      {confirmDialog && (
        <div className="fixed inset-0 z-50 bg-[#1C1B22]/45 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border border-[#E4E2EC] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#1C1B22]">
              {confirmDialog.title}
            </h2>
            <p className="text-xs text-[#4A4858] leading-relaxed">{confirmDialog.message}</p>
            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setConfirmDialog(null)}
                className="px-4 py-2 text-xs font-medium text-[#4A4858] hover:text-[#1C1B22] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={async () => {
                  setConfirmBusy(true);
                  try {
                    await confirmDialog.onConfirm();
                    setConfirmDialog(null);
                  } finally {
                    setConfirmBusy(false);
                  }
                }}
                className={`px-4 py-2 text-xs font-medium text-white rounded-lg cursor-pointer disabled:opacity-60 ${
                  confirmDialog.danger
                    ? 'bg-[#DC2626] hover:bg-[#B91C1C]'
                    : 'bg-[#6D4AFF] hover:bg-[#5B38E5]'
                }`}
              >
                {confirmBusy ? 'Working...' : confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
