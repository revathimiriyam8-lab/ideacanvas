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
      category,
      gridEnabled,
      snapToGrid,
      gridSize,
      viewport: viewportState,
      nodes: cleanNodes,
      edges,
      comments,
      versions,
      updatedAt: Date.now(),
    };
  }, [
    mode,
    board,
    title,
    description,
    category,
    gridEnabled,
    snapToGrid,
    gridSize,
    viewportState,
    nodes,
    edges,
    comments,
    versions,
  ]);

  const latestPayloadRef = useRef<Board | null>(null);
  const dirtyRef = useRef(false);
  const hasMountedRef = useRef(false);

  useEffect(() => {
    latestPayloadRef.current = buildBoardSnapshot();
  }, [buildBoardSnapshot]);

  const flushBoardSave = useCallback(async () => {
    if (mode === 'board' && onSaveBoard && latestPayloadRef.current && dirtyRef.current) {
      dirtyRef.current = false;
      await onSaveBoard(latestPayloadRef.current);
      setSaveStatus('saved');
    }
  }, [mode, onSaveBoard]);

  useEffect(() => {
    if (mode !== 'board' || !board || !onSaveBoard) return;
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    dirtyRef.current = true;
    setSaveStatus('saving');
    const timer = window.setTimeout(() => {
      void flushBoardSave();
    }, 350);
    return () => window.clearTimeout(timer);
  }, [
    mode,
    board,
    onSaveBoard,
    title,
    description,
    category,
    gridEnabled,
    snapToGrid,
    gridSize,
    viewportState,
    nodes,
    edges,
    comments,
    versions,
    flushBoardSave,
  ]);

  // Flush pending changes on unmount or tab close
  useEffect(() => {
    const onBeforeUnload = () => {
      if (mode === 'board' && onSaveBoard && latestPayloadRef.current && dirtyRef.current) {
        dirtyRef.current = false;
        void onSaveBoard(latestPayloadRef.current);
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      onBeforeUnload();
    };
  }, [mode, onSaveBoard]);

  // Close export dropdown on outside click
  useEffect(() => {
    if (!showExportMenu) return;
    const handleOutsideClick = (ev: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(ev.target as Node)) {
        setShowExportMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [showExportMenu]);

  useEffect(() => {
    const onLabelCommit = (ev: Event) => {
      const { id, label } = (ev as CustomEvent<{ id: string; label: string }>).detail;
      pushHistorySnapshot(nodes, edges);
      setNodes((nds) =>
        nds.map((n) => (n.id === id ? { ...n, data: { ...n.data, label } } : n))
      );
    };
    const onVote = (ev: Event) => {
      const { id } = (ev as CustomEvent<{ id: string }>).detail;
      setNodes((nds) =>
        nds.map((n) =>
          n.id === id
            ? { ...n, data: { ...n.data, votes: (n.data.votes ?? 0) + 1 } }
            : n
        )
      );
    };
    window.addEventListener('ideacanvas:node-label-commit', onLabelCommit);
    window.addEventListener('ideacanvas:node-vote', onVote);
    return () => {
      window.removeEventListener('ideacanvas:node-label-commit', onLabelCommit);
      window.removeEventListener('ideacanvas:node-vote', onVote);
    };
  }, [nodes, edges, pushHistorySnapshot, setNodes]);

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, { nodes: cloneNodes(nodes), edges: cloneEdges(edges) }]);
    setUndoStack((u) => u.slice(0, -1));
    setNodes(prev.nodes);
    setEdges(prev.edges);
  }, [undoStack, nodes, edges, setNodes, setEdges]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, { nodes: cloneNodes(nodes), edges: cloneEdges(edges) }]);
    setRedoStack((r) => r.slice(0, -1));
    setNodes(next.nodes);
    setEdges(next.edges);
  }, [redoStack, nodes, edges, setNodes, setEdges]);

  const selectedNodes = useMemo(() => nodes.filter((n) => n.selected), [nodes]);
  const selectedEdge = useMemo(() => edges.find((e) => e.selected) ?? null, [edges]);

  const handleDuplicateSelected = useCallback(() => {
    if (selectedNodes.length === 0) return;
    pushHistorySnapshot(nodes, edges);
    const clones: StudioNode[] = selectedNodes.map((n) => ({
      ...JSON.parse(JSON.stringify(n)),
      id: `n_${crypto.randomUUID().slice(0, 8)}`,
      selected: true,
      position: { x: n.position.x + 32, y: n.position.y + 32 },
    }));
    setNodes((nds) => [...nds.map((n) => ({ ...n, selected: false })), ...clones]);
    showToast(`Duplicated ${clones.length} node(s).`);
  }, [selectedNodes, nodes, edges, pushHistorySnapshot, setNodes, showToast]);

  const handleDeleteSelected = useCallback(() => {
    const hasSelectedNodes = selectedNodes.length > 0;
    const hasSelectedEdges = edges.some((e) => e.selected);
    if (!hasSelectedNodes && !hasSelectedEdges) return;
    pushHistorySnapshot(nodes, edges);
    const removedIds = new Set(selectedNodes.map((n) => n.id));
    setNodes((nds) => nds.filter((n) => !removedIds.has(n.id)));
    setEdges((eds) =>
      eds.filter((e) => !e.selected && !removedIds.has(e.source) && !removedIds.has(e.target))
    );
  }, [selectedNodes, nodes, edges, pushHistorySnapshot, setNodes, setEdges]);

