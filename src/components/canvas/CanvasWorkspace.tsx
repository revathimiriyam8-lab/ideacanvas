import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  addEdge,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type EdgeTypes,
  type NodeTypes,
} from '@xyflow/react';
import {
  ArrowLeft,
  BookmarkPlus,
  ChevronLeft,
  ChevronRight,
  Download,
  History,
  ImagePlus,
  Maximize2,
  MessageSquare,
  MonitorPlay,
  PanelLeft,
  Plus,
  Redo2,
  Save,
  Search,
  SlidersHorizontal,
  Square,
  StickyNote,
  Undo2,
  X,
} from 'lucide-react';
import { DIAGRAM_MODULES, getModuleSpec } from '../../data/diagramModules';
import { cloneEdges, cloneNodes } from '../../data/templates';
import { exportBoardToJson, exportBoardToPng, exportBoardToSvg } from '../../lib/exportImport';
import type {
  Board,
  BoardComment,
  BoardVersion,
  CanvasEdgeData,
  CanvasNodeData,
  DiagramCategory,
  DiagramTemplate,
  StudioEdge,
  StudioNode,
  UserProfile,
} from '../../types/ideacanvas';
import { CanvasPropertiesPanel } from './CanvasPropertiesPanel';
import { StudioEdgeComponent } from './StudioEdge';
import { StudioNodeComponent } from './StudioNode';

interface CanvasWorkspaceProps {
  mode: 'board' | 'template';
  user: UserProfile;
  board?: Board;
  template?: DiagramTemplate;
  onSaveBoard?: (board: Board) => Promise<void>;
  onSaveCustomTemplate: (template: DiagramTemplate) => Promise<void>;
  onBackToDashboard: () => void;
}

const nodeTypes: NodeTypes = {
  studio: StudioNodeComponent,
};

const edgeTypes: EdgeTypes = {
  studio: StudioEdgeComponent,
};

interface HistorySnapshot {
  nodes: StudioNode[];
  edges: StudioEdge[];
}

const CanvasEditorInner: React.FC<CanvasWorkspaceProps> = ({
  mode,
  user,
  board,
  template,
  onSaveBoard,
  onSaveCustomTemplate,
  onBackToDashboard,
}) => {
  const reactFlow = useReactFlow();
  const canvasWrapperRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  const initialNodes = useMemo(
    () => cloneNodes(mode === 'board' ? board?.nodes ?? [] : template?.nodes ?? []),
    [mode, board?.id, template?.id]
  );
  const initialEdges = useMemo(
    () => cloneEdges(mode === 'board' ? board?.edges ?? [] : template?.edges ?? []),
    [mode, board?.id, template?.id]
  );

  const [nodes, setNodes, onNodesChange] = useNodesState<StudioNode>(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<StudioEdge>(initialEdges);

  const [title, setTitle] = useState(
    mode === 'board' ? board?.title ?? 'Untitled Board' : template?.title ?? 'Custom Template'
  );
  const [description, setDescription] = useState(
    mode === 'board' ? board?.description ?? '' : template?.description ?? ''
  );
  const [category, setCategory] = useState<DiagramCategory>(
    mode === 'board' ? board?.category ?? 'mind-map' : template?.category ?? 'mind-map'
  );
  const [gridEnabled, setGridEnabled] = useState(board?.gridEnabled ?? true);
  const [snapToGrid, setSnapToGrid] = useState(board?.snapToGrid ?? true);
  const [gridSize, setGridSize] = useState(board?.gridSize ?? 16);
  const [viewportState, setViewportState] = useState(
    board?.viewport ?? { x: 40, y: 40, zoom: 0.9 }
  );

  const [comments, setComments] = useState<BoardComment[]>(board?.comments ?? []);
  const [versions, setVersions] = useState<BoardVersion[]>(board?.versions ?? []);

  const [undoStack, setUndoStack] = useState<HistorySnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<HistorySnapshot[]>([]);

  const [sideDrawer, setSideDrawer] = useState<'none' | 'comments' | 'history'>('none');
  const [mobilePaletteOpen, setMobilePaletteOpen] = useState(false);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [boardSearch, setBoardSearch] = useState('');
  const [newCommentText, setNewCommentText] = useState('');
  const [newVersionLabel, setNewVersionLabel] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving'>('saved');

  const [presenting, setPresenting] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2600);
  }, []);

  const pushHistorySnapshot = useCallback(
    (prevNodes: StudioNode[], prevEdges: StudioEdge[]) => {
      setUndoStack((stack) => [
        ...stack.slice(-29),
        { nodes: cloneNodes(prevNodes), edges: cloneEdges(prevEdges) },
      ]);
      setRedoStack([]);
    },
    []
  );

  const buildBoardSnapshot = useCallback((): Board | null => {
    if (mode !== 'board' || !board) return null;
    const cleanNodes = nodes.map((n) => {
      const { _commentCount, _isPresentationFocus, ...restData } = n.data as CanvasNodeData & {
        _commentCount?: number;
        _isPresentationFocus?: boolean;
      };
      return { ...n, data: restData as CanvasNodeData };
    });
    return {
      ...board,
      title: title.trim() || 'Untitled Board',
      description,
