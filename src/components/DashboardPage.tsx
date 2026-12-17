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
