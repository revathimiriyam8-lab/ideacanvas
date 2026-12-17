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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        handleDuplicateSelected();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        handleDeleteSelected();
      } else if (presenting && (e.key === 'ArrowRight' || e.key === ' ')) {
        e.preventDefault();
        setSlideIndex((i) => Math.min(Math.max(0, nodes.length - 1), i + 1));
      } else if (presenting && e.key === 'ArrowLeft') {
        e.preventDefault();
        setSlideIndex((i) => Math.max(0, i - 1));
      } else if (presenting && e.key === 'Escape') {
        setPresenting(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo, handleDuplicateSelected, handleDeleteSelected, presenting, nodes.length]);

  const moduleSpec = useMemo(() => getModuleSpec(category), [category]);

  const onConnect = useCallback(
    (connection: Connection) => {
      pushHistorySnapshot(nodes, edges);
      const newEdge: StudioEdge = {
        ...connection,
        id: `e_${crypto.randomUUID().slice(0, 8)}`,
        type: 'studio',
        data: {
          edgeKind: moduleSpec.defaultEdgeKind,
          strokeColor: '#6E6B7D',
          arrowEnd: true,
          arrowStart: false,
          dashed: false,
        },
      };
      setEdges((eds) => addEdge(newEdge, eds));
    },
    [nodes, edges, pushHistorySnapshot, moduleSpec.defaultEdgeKind, setEdges]
  );

  const addNodeAtPosition = useCallback(
    (
      preset: {
        nodeKind: CanvasNodeData['nodeKind'];
        bgColor: string;
        borderColor: string;
        textColor: string;
        shape?: CanvasNodeData['shape'];
        defaultLabel: string;
        roleTitle?: string;
        department?: string;
        phase?: string;
        swotType?: CanvasNodeData['swotType'];
        sentiment?: CanvasNodeData['sentiment'];
        imageUrl?: string;
        attachmentName?: string;
      },
      position?: { x: number; y: number }
    ) => {
      pushHistorySnapshot(nodes, edges);
      const pos =
        position ??
        reactFlow.screenToFlowPosition({
          x: window.innerWidth * 0.5,
          y: window.innerHeight * 0.45,
        });

      const isGroup = preset.nodeKind === 'group';
      const isSticky = preset.nodeKind === 'sticky';
      const isImage = preset.nodeKind === 'image';
      const isDiamond = preset.shape === 'diamond' || preset.nodeKind === 'decision';

      const newNode: StudioNode = {
        id: `n_${crypto.randomUUID().slice(0, 8)}`,
        type: 'studio',
        position: {
          x: Math.round(pos.x / gridSize) * gridSize + (nodes.length % 4) * 16,
          y: Math.round(pos.y / gridSize) * gridSize + (nodes.length % 4) * 16,
        },
        zIndex: isGroup ? -1 : 1,
        style: {
          width: isGroup ? 320 : isImage ? 240 : isDiamond ? 180 : 200,
          height: isGroup ? 220 : isImage ? 190 : isSticky ? 105 : isDiamond ? 94 : 72,
        },
        data: {
          label: preset.defaultLabel,
          nodeKind: preset.nodeKind,
          bgColor: preset.bgColor,
          borderColor: preset.borderColor,
          textColor: preset.textColor,
          borderStyle: isGroup ? 'dashed' : 'solid',
          borderWidth: 1.5,
          shape: preset.shape ?? 'rounded',
          roleTitle: preset.roleTitle,
          department: preset.department,
          phase: preset.phase,
          swotType: preset.swotType,
          sentiment: preset.sentiment,
          votes: isSticky ? 0 : undefined,
          imageUrl: preset.imageUrl,
          attachmentName: preset.attachmentName,
        },
      };

      setNodes((nds) => [
        ...nds.map((n) => ({ ...n, selected: false })),
        { ...newNode, selected: true },
      ]);
    },
    [nodes, edges, pushHistorySnapshot, reactFlow, gridSize, setNodes]
  );

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const raw = e.dataTransfer.getData('application/ideacanvas-preset');
      if (!raw) return;
      const preset = JSON.parse(raw);
      const pos = reactFlow.screenToFlowPosition({ x: e.clientX, y: e.clientY });
      addNodeAtPosition(preset, pos);
    },
    [reactFlow, addNodeAtPosition]
  );

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      showToast('Image must be smaller than 4 MB for local browser storage.');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (result) {
        addNodeAtPosition({
          nodeKind: 'image',
          bgColor: '#FFFFFF',
          borderColor: '#D4D0E5',
          textColor: '#1C1B22',
          shape: 'rounded',
          defaultLabel: file.name.replace(/\.[^.]+$/, ''),
          imageUrl: result,
          attachmentName: file.name,
        });
      }
    };
    reader.onerror = () => {
      showToast('Failed to read image file.');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleUpdateNodeData = (nodeId: string, patch: Partial<CanvasNodeData>) => {
    setNodes((nds) =>
      nds.map((n) => (n.id === nodeId ? { ...n, data: { ...n.data, ...patch } } : n))
    );
  };

  const handleBatchUpdateNodes = (nodeIds: string[], patch: Partial<CanvasNodeData>) => {
    pushHistorySnapshot(nodes, edges);
    const idSet = new Set(nodeIds);
    setNodes((nds) =>
      nds.map((n) => (idSet.has(n.id) ? { ...n, data: { ...n.data, ...patch } } : n))
    );
  };

  const handleUpdateEdgeData = (edgeId: string, patch: Partial<CanvasEdgeData>) => {
    setEdges((eds) =>
      eds.map((e) => (e.id === edgeId ? { ...e, data: { ...e.data, ...patch } } : e))
    );
  };

  const handleAlignNodes = (modeAlign: 'left' | 'center' | 'right' | 'top' | 'distribute-h') => {
    if (selectedNodes.length < 2) return;
    pushHistorySnapshot(nodes, edges);
    const ids = new Set(selectedNodes.map((n) => n.id));

    if (modeAlign === 'distribute-h') {
      const sorted = [...selectedNodes].sort((a, b) => a.position.x - b.position.x);
      const firstX = sorted[0].position.x;
      const lastX = sorted[sorted.length - 1].position.x;
      const step = (lastX - firstX) / Math.max(1, sorted.length - 1);
      const posMap = new Map(sorted.map((n, idx) => [n.id, firstX + idx * step]));
      setNodes((nds) =>
        nds.map((n) =>
          posMap.has(n.id) ? { ...n, position: { ...n.position, x: posMap.get(n.id)! } } : n
        )
      );
      return;
    }

    const minX = Math.min(...selectedNodes.map((n) => n.position.x));
    const maxRight = Math.max(
      ...selectedNodes.map((n) => n.position.x + Number(n.style?.width ?? 200))
    );
    const centerX = (minX + maxRight) / 2;
    const minY = Math.min(...selectedNodes.map((n) => n.position.y));

    setNodes((nds) =>
      nds.map((n) => {
        if (!ids.has(n.id)) return n;
        const w = Number(n.style?.width ?? 200);
        if (modeAlign === 'left') return { ...n, position: { ...n.position, x: minX } };
        if (modeAlign === 'center')
          return { ...n, position: { ...n.position, x: centerX - w / 2 } };
        if (modeAlign === 'right')
          return { ...n, position: { ...n.position, x: maxRight - w } };
        return { ...n, position: { ...n.position, y: minY } };
      })
    );
  };

  const handleGroupSelected = () => {
    if (selectedNodes.length < 2) return;
    pushHistorySnapshot(nodes, edges);
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const n of selectedNodes) {
      const w = Number(n.style?.width ?? 200);
      const h = Number(n.style?.height ?? 72);
      minX = Math.min(minX, n.position.x);
      minY = Math.min(minY, n.position.y);
      maxX = Math.max(maxX, n.position.x + w);
      maxY = Math.max(maxY, n.position.y + h);
    }
    const groupNode: StudioNode = {
      id: `grp_${crypto.randomUUID().slice(0, 8)}`,
      type: 'studio',
      position: { x: minX - 24, y: minY - 44 },
      zIndex: -1,
      style: { width: maxX - minX + 48, height: maxY - minY + 68 },
      data: {
        label: 'Grouped Section',
        nodeKind: 'group',
        bgColor: '#F5F3FF',
        borderColor: '#C4B5FD',
        textColor: '#1C1B22',
        borderStyle: 'dashed',
        borderWidth: 1.5,
        shape: 'rectangle',
      },
    };
    setNodes((nds) => [groupNode, ...nds]);
    showToast('Wrapped selection in a group container.');
  };

  const handleAddMindMapBranch = (parentNode: StudioNode) => {
    pushHistorySnapshot(nodes, edges);
    const childId = `n_${crypto.randomUUID().slice(0, 8)}`;
    const childNode: StudioNode = {
      id: childId,
      type: 'studio',
      position: {
        x: parentNode.position.x + 260,
        y: parentNode.position.y + (nodes.length % 3) * 56 - 40,
      },
      style: { width: 190, height: 68 },
      data: {
        label: 'New Branch Concept',
        nodeKind: 'concept',
        bgColor: '#EDE9FE',
        borderColor: '#6D4AFF',
        textColor: '#1C1B22',
        borderStyle: 'solid',
        borderWidth: 1.5,
        shape: 'rounded',
      },
    };
    const newEdge: StudioEdge = {
      id: `e_${crypto.randomUUID().slice(0, 8)}`,
      source: parentNode.id,
      target: childId,
      type: 'studio',
      data: {
        edgeKind: moduleSpec.defaultEdgeKind,
        strokeColor: '#6E6B7D',
        arrowEnd: true,
      },
    };
    setNodes((nds) => [
      ...nds.map((n) => ({ ...n, selected: false })),
      { ...childNode, selected: true },
    ]);
    setEdges((eds) => [...eds, newEdge]);
  };

  const presentationSlides = useMemo(() => {
    return [...nodes]
      .filter((n) => n.data.nodeKind !== 'group')
      .sort((a, b) => {
        const ao = a.data.presentationOrder ?? 999;
        const bo = b.data.presentationOrder ?? 999;
        if (ao !== bo) return ao - bo;
        return a.position.x - b.position.x || a.position.y - b.position.y;
      });
  }, [nodes]);

  const activeSlideNode = presenting ? presentationSlides[slideIndex] ?? null : null;

  useEffect(() => {
    if (!presenting || !activeSlideNode) return;
    const w = Number(activeSlideNode.style?.width ?? 200);
    const h = Number(activeSlideNode.style?.height ?? 72);
    reactFlow.setCenter(activeSlideNode.position.x + w / 2, activeSlideNode.position.y + h / 2, {
      zoom: 1.35,
      duration: 450,
    });
  }, [presenting, activeSlideNode, reactFlow]);

  const commentCountMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of comments) {
      if (c.nodeId && !c.resolved) {
        map[c.nodeId] = (map[c.nodeId] ?? 0) + 1;
      }
    }
    return map;
  }, [comments]);

  const enrichedNodes = useMemo(
    () =>
      nodes.map((n) => ({
        ...n,
        data: {
          ...n.data,
          _commentCount: commentCountMap[n.id] ?? 0,
          _isPresentationFocus: activeSlideNode?.id === n.id,
        },
      })),
    [nodes, commentCountMap, activeSlideNode]
  );

  const searchMatches = useMemo(() => {
    const q = boardSearch.trim().toLowerCase();
    if (!q) return [];
    return nodes.filter(
      (n) =>
        n.data.label.toLowerCase().includes(q) ||
        (n.data.description && n.data.description.toLowerCase().includes(q))
    );
  }, [boardSearch, nodes]);

  const focusNodeInViewport = (node: StudioNode) => {
    const w = Number(node.style?.width ?? 200);
    const h = Number(node.style?.height ?? 72);
    setNodes((nds) => nds.map((n) => ({ ...n, selected: n.id === node.id })));
    reactFlow.setCenter(node.position.x + w / 2, node.position.y + h / 2, {
      zoom: 1.15,
      duration: 350,
    });
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCommentText.trim()) return;
    const targetNode = selectedNodes[0];
    const comment: BoardComment = {
      id: `cmt_${crypto.randomUUID().slice(0, 8)}`,
      nodeId: targetNode?.id,
      authorName: user.name,
      authorEmail: user.email,
      text: newCommentText.trim(),
      resolved: false,
      createdAt: Date.now(),
    };
    setComments((prev) => [comment, ...prev]);
    setNewCommentText('');
  };

  const handleSaveSnapshot = (e: React.FormEvent) => {
    e.preventDefault();
    const label =
      newVersionLabel.trim() || `Checkpoint ${versions.length + 1} (${nodes.length} nodes)`;
    const snap: BoardVersion = {
      id: `ver_${crypto.randomUUID().slice(0, 8)}`,
      label,
      createdAt: Date.now(),
      authorName: user.name,
      nodes: cloneNodes(nodes),
      edges: cloneEdges(edges),
    };
    setVersions((prev) => [snap, ...prev]);
    setNewVersionLabel('');
    showToast(`Saved snapshot "${label}".`);
  };

  const handleRestoreVersion = (ver: BoardVersion) => {
    pushHistorySnapshot(nodes, edges);
    setNodes(cloneNodes(ver.nodes));
    setEdges(cloneEdges(ver.edges));
    showToast(`Restored "${ver.label}".`);
  };

  const handleSaveTemplateAction = async () => {
    if (mode === 'template' && title.trim().length < 2) {
      showToast('Please enter a template title (at least 2 characters).');
      return;
    }
    const now = Date.now();
    const cleanNodes = cloneNodes(
      nodes.map((n) => {
        const { _commentCount, _isPresentationFocus, ...restData } = n.data as CanvasNodeData & {
          _commentCount?: number;
          _isPresentationFocus?: boolean;
        };
        return { ...n, selected: false, data: restData as CanvasNodeData };
      })
    );
    const tpl: DiagramTemplate = {
      id:
        mode === 'template' && template?.isCustom
          ? template.id
          : `ctpl_${crypto.randomUUID().slice(0, 8)}`,
      title: mode === 'template' ? title.trim() : `${title.trim() || 'Untitled'} Template`,
      description: description || 'Custom template saved from IdeaCanvas Studio',
      category,
      isCustom: true,
      userId: user.id,
      nodes: cleanNodes,
      edges: cloneEdges(edges),
      createdAt: mode === 'template' && template ? template.createdAt : now,
      updatedAt: now,
    };
    await onSaveCustomTemplate(tpl);
    showToast(
      mode === 'template'
        ? 'Template changes saved to Gallery.'
        : 'Saved board as a reusable Custom Template.'
    );
  };

  const currentBoardForExport: Board = {
    id: board?.id ?? template?.id ?? 'export',
    userId: user.id,
    title,
    description,
    category,
    folderId: board?.folderId ?? null,
    isFavorite: board?.isFavorite ?? false,
    isDeleted: false,
    deletedAt: null,
    nodes,
    edges,
    viewport: reactFlow.getViewport(),
    gridEnabled,
    snapToGrid,
    gridSize,
    comments,
    versions,
    createdAt: board?.createdAt ?? Date.now(),
    updatedAt: Date.now(),
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-[#FAFAFC] overflow-hidden">
      {/* Top Studio Toolbar */}
      {!presenting && (
        <header className="h-14 px-3 sm:px-4 bg-white border-b border-[#E4E2EC] flex items-center justify-between gap-2 sm:gap-3 shrink-0 z-20">
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={async () => {
                await flushBoardSave();
                onBackToDashboard();
              }}
              className="p-2 rounded-lg text-[#4A4858] hover:text-[#1C1B22] hover:bg-[#F5F3FF] cursor-pointer"
              title="Back to Dashboard"
              aria-label="Back to Dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setMobilePaletteOpen((v) => !v);
                setMobileInspectorOpen(false);
              }}
              className={`lg:hidden p-2 rounded-lg border cursor-pointer ${
                mobilePaletteOpen
                  ? 'bg-[#EDE9FE] border-[#6D4AFF] text-[#4C2CE0]'
                  : 'bg-white border-[#E4E2EC] text-[#4A4858]'
              }`}
              title="Toggle node tools"
              aria-label="Toggle node tools"
            >
              <PanelLeft className="w-4 h-4" />
            </button>

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="font-display text-sm font-bold text-[#1C1B22] bg-transparent border border-transparent hover:border-[#E4E2EC] focus:border-[#6D4AFF] focus:bg-white rounded-md px-2 py-1 focus:outline-none min-w-[110px] sm:min-w-[140px] max-w-[160px] sm:max-w-[260px] truncate"
              aria-label="Board title"
            />

            <span className="hidden xl:inline text-xs text-[#6E6B7D]">
              {mode === 'template' ? 'Template Editor' : moduleSpec.shortName}
            </span>
            {mode === 'board' && (
              <span className="hidden md:inline text-[11px] text-[#6E6B7D] font-mono-tabular">
                {saveStatus === 'saving' ? 'Saving...' : 'Saved locally'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              className="p-2 rounded-lg text-[#4A4858] hover:bg-[#F5F3FF] disabled:opacity-35 cursor-pointer"
              title="Undo (Ctrl+Z)"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              className="p-2 rounded-lg text-[#4A4858] hover:bg-[#F5F3FF] disabled:opacity-35 cursor-pointer"
              title="Redo (Ctrl+Y)"
            >
              <Redo2 className="w-4 h-4" />
            </button>
            <div className="hidden sm:block w-px h-5 bg-[#E4E2EC] mx-1" />
            <button
              type="button"
              onClick={() => reactFlow.fitView({ duration: 300, padding: 0.2 })}
              className="hidden sm:inline-flex p-2 rounded-lg text-[#4A4858] hover:bg-[#F5F3FF] cursor-pointer"
              title="Fit diagram to screen"
            >
              <Maximize2 className="w-4 h-4" />
            </button>

            <div className="relative hidden md:block ml-2">
              <Search className="w-3.5 h-3.5 text-[#6E6B7D] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={boardSearch}
                onChange={(e) => setBoardSearch(e.target.value)}
                placeholder="Find node..."
                className="pl-8 pr-3 py-1.5 text-xs bg-[#FAFAFC] border border-[#E4E2EC] rounded-lg w-36 xl:w-44 focus:outline-none focus:border-[#6D4AFF]"
              />
              {boardSearch.trim() && (
                <div className="absolute left-0 top-full mt-1 w-60 bg-white border border-[#E4E2EC] rounded-lg shadow-lg z-40 max-h-56 overflow-y-auto">
                  {searchMatches.length === 0 ? (
                    <div className="px-3 py-2 text-xs text-[#6E6B7D]">No matching nodes</div>
                  ) : (
                    searchMatches.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          focusNodeInViewport(m);
                          setBoardSearch('');
                        }}
                        className="w-full px-3 py-2 text-left text-xs hover:bg-[#F5F3FF] border-b last:border-b-0 border-[#E4E2EC] cursor-pointer"
                      >
                        <div className="font-medium text-[#1C1B22] truncate">{m.data.label}</div>
                        {m.data.description && (
                          <div className="text-[11px] text-[#6E6B7D] truncate">
                            {m.data.description}
                          </div>
                        )}
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {mode === 'board' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMobileInspectorOpen(false);
                    setSideDrawer((d) => (d === 'comments' ? 'none' : 'comments'));
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    sideDrawer === 'comments'
                      ? 'bg-[#EDE9FE] border-[#6D4AFF] text-[#4C2CE0]'
                      : 'bg-white border-[#E4E2EC] text-[#1C1B22] hover:border-[#6D4AFF]'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Comments</span>
                  <span className="font-mono-tabular">({comments.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileInspectorOpen(false);
                    setSideDrawer((d) => (d === 'history' ? 'none' : 'history'));
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    sideDrawer === 'history'
                      ? 'bg-[#EDE9FE] border-[#6D4AFF] text-[#4C2CE0]'
                      : 'bg-white border-[#E4E2EC] text-[#1C1B22] hover:border-[#6D4AFF]'
                  }`}
                >
                  <History className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">History</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => {
                if (presentationSlides.length === 0) {
                  showToast('Add at least one node to start Presentation Mode.');
                  return;
                }
                setSlideIndex(0);
                setPresenting(true);
              }}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-lg bg-[#1C1B22] hover:bg-[#3F3D4B] text-white transition-colors cursor-pointer"
              title="Presentation Mode"
            >
              <MonitorPlay className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Present</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileInspectorOpen((v) => !v);
                setMobilePaletteOpen(false);
                setSideDrawer('none');
              }}
              className={`lg:hidden p-2 rounded-lg border cursor-pointer ${
                mobileInspectorOpen
                  ? 'bg-[#EDE9FE] border-[#6D4AFF] text-[#4C2CE0]'
                  : 'bg-white border-[#E4E2EC] text-[#4A4858]'
              }`}
              title="Toggle properties inspector"
              aria-label="Toggle properties inspector"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>

            {mode === 'template' ? (
              <button
                type="button"
                onClick={handleSaveTemplateAction}
                className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 text-xs font-medium rounded-lg bg-[#6D4AFF] hover:bg-[#5B38E5] text-white transition-colors cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Save Template</span>
              </button>
            ) : (
              <div ref={exportMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setShowExportMenu((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 text-xs font-medium rounded-lg bg-[#6D4AFF] hover:bg-[#5B38E5] text-white transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Export</span>
                </button>
                {showExportMenu && (
                  <div className="absolute right-0 top-full mt-1.5 w-52 bg-white border border-[#E4E2EC] rounded-xl shadow-lg py-1.5 z-50">
                    <button
                      type="button"
                      onClick={async () => {
                        setShowExportMenu(false);
                        await exportBoardToPng(currentBoardForExport, canvasWrapperRef.current);
                        showToast('Exported PNG image.');
                      }}
                      className="w-full px-4 py-2 text-left text-xs text-[#1C1B22] hover:bg-[#F5F3FF] cursor-pointer"
                    >
                      Export as PNG Image
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowExportMenu(false);
                        exportBoardToSvg(currentBoardForExport);
                        showToast('Exported vector SVG.');
                      }}
                      className="w-full px-4 py-2 text-left text-xs text-[#1C1B22] hover:bg-[#F5F3FF] cursor-pointer"
                    >
                      Export as Vector SVG
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowExportMenu(false);
                        exportBoardToJson(currentBoardForExport);
                        showToast('Exported IdeaCanvas JSON.');
                      }}
                      className="w-full px-4 py-2 text-left text-xs text-[#1C1B22] hover:bg-[#F5F3FF] cursor-pointer"
                    >
                      Export as JSON Bundle
                    </button>
                    <div className="my-1 border-t border-[#E4E2EC]" />
                    <button
                      type="button"
                      onClick={() => {
                        setShowExportMenu(false);
                        void handleSaveTemplateAction();
                      }}
                      className="w-full px-4 py-2 text-left text-xs font-medium text-[#6D4AFF] hover:bg-[#F5F3FF] flex items-center gap-2 cursor-pointer"
                    >
                      <BookmarkPlus className="w-3.5 h-3.5" />
                      <span>Save as Custom Template</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </header>
      )}

      {/* Workspace Body */}
      <div className="flex-1 flex min-h-0 relative">
        {!presenting && (
          <aside
            className={`${
              mobilePaletteOpen
                ? 'fixed inset-y-14 left-0 z-30 flex shadow-xl'
                : 'hidden'
            } lg:static lg:flex lg:shadow-none w-56 shrink-0 bg-white border-r border-[#E4E2EC] p-3 overflow-y-auto flex-col space-y-5`}
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold text-[#6E6B7D]">Active Module</span>
                <button
                  type="button"
                  onClick={() => setMobilePaletteOpen(false)}
                  className="lg:hidden p-1 rounded text-[#6E6B7D] hover:bg-[#F5F3FF] cursor-pointer"
                  aria-label="Close palette"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as DiagramCategory)}
                className="w-full px-2.5 py-1.5 text-xs font-medium bg-[#FAFAFC] border border-[#E4E2EC] rounded-lg text-[#1C1B22]"
                aria-label="Diagram module switcher"
              >
                {DIAGRAM_MODULES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="text-[11px] font-semibold text-[#6E6B7D] mb-2">
                {moduleSpec.shortName} Nodes (Drag or Click)
              </div>
              <div className="space-y-2">
                {moduleSpec.palettePresets.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData(
                        'application/ideacanvas-preset',
                        JSON.stringify(preset)
                      );
                      e.dataTransfer.effectAllowed = 'move';
                    }}
                    onClick={() => {
                      addNodeAtPosition(preset);
                      setMobilePaletteOpen(false);
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-[#E4E2EC] hover:border-[#6D4AFF] bg-[#FAFAFC] hover:bg-[#F5F3FF] text-left flex items-center justify-between gap-2 transition-colors cursor-grab active:cursor-grabbing"
                  >
                    <span className="text-xs font-medium text-[#1C1B22] truncate">
                      {preset.label}
                    </span>
                    <Plus className="w-3.5 h-3.5 text-[#6D4AFF] shrink-0" />
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-[#E4E2EC]">
              <div className="text-[11px] font-semibold text-[#6E6B7D] mb-2">
                Universal Blocks
              </div>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    addNodeAtPosition({
                      nodeKind: 'sticky',
                      bgColor: '#FEF9C3',
                      borderColor: '#EAB308',
                      textColor: '#1C1B22',
                      shape: 'sticky',
                      defaultLabel: 'Sticky Note Idea',
                    });
                    setMobilePaletteOpen(false);
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E2EC] hover:border-[#6D4AFF] text-xs font-medium text-[#1C1B22] flex items-center gap-2 cursor-pointer"
                >
                  <StickyNote className="w-3.5 h-3.5 text-[#D97706]" />
                  <span>Sticky Note</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    addNodeAtPosition({
                      nodeKind: 'group',
                      bgColor: '#F5F3FF',
                      borderColor: '#C4B5FD',
                      textColor: '#1C1B22',
                      shape: 'rectangle',
                      defaultLabel: 'Group Container',
                    });
                    setMobilePaletteOpen(false);
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E2EC] hover:border-[#6D4AFF] text-xs font-medium text-[#1C1B22] flex items-center gap-2 cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5 text-[#6D4AFF]" />
                  <span>Group Container</span>
                </button>

                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E2EC] hover:border-[#6D4AFF] text-xs font-medium text-[#1C1B22] flex items-center gap-2 cursor-pointer"
                >
                  <ImagePlus className="w-3.5 h-3.5 text-[#1C1B22]" />
                  <span>Attach Image</span>
                </button>
              </div>
            </div>
          </aside>
        )}

        {/* Infinite Canvas Viewport */}
        <div ref={canvasWrapperRef} className="flex-1 h-full relative bg-[#FAFAFC]">
          <ReactFlow
            nodes={enrichedNodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeDragStart={() => pushHistorySnapshot(nodes, edges)}
            onSelectionDragStart={() => pushHistorySnapshot(nodes, edges)}
            onConnect={onConnect}
            onDrop={onDrop}
            onDragOver={onDragOver}
            onMoveEnd={(_ev, vp) => setViewportState(vp)}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            snapToGrid={snapToGrid}
            snapGrid={[gridSize, gridSize]}
            defaultViewport={mode === 'board' && board?.viewport ? board.viewport : undefined}
            fitView={!(mode === 'board' && board?.viewport && initialNodes.length > 0)}
            deleteKeyCode={null}
            multiSelectionKeyCode="Shift"
            selectionOnDrag={false}
            panOnDrag
          >
            {gridEnabled && (
              <Background
                variant={BackgroundVariant.Dots}
                gap={gridSize}
                size={1.25}
                color="#D4D0E5"
              />
            )}
            <Controls position="bottom-left" />
            <MiniMap
              position="bottom-right"
              className="hidden sm:block"
              nodeColor={(n) => (n.data?.bgColor as string) || '#EDE9FE'}
              maskColor="rgba(250, 250, 252, 0.72)"
            />
          </ReactFlow>

          {nodes.length === 0 && !presenting && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
              <div className="pointer-events-auto max-w-sm bg-white/95 border border-[#E4E2EC] rounded-xl p-5 text-center shadow-xs">
                <h3 className="font-display text-sm font-semibold text-[#1C1B22] mb-1">
                  Empty {moduleSpec.shortName} Canvas
                </h3>
                <p className="text-xs text-[#6E6B7D] mb-4">
                  Click or drag presets from the left tools panel to start mapping ideas.
                </p>
                {moduleSpec.palettePresets[0] && (
                  <button
                    type="button"
                    onClick={() => addNodeAtPosition(moduleSpec.palettePresets[0])}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#6D4AFF] hover:bg-[#5B38E5] rounded-lg cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add {moduleSpec.palettePresets[0].label}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {presenting && (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-40 bg-[#1C1B22] text-white px-5 py-3 rounded-xl shadow-xl flex items-center gap-5 border border-white/15">
              <div className="min-w-[160px]">
                <div className="text-[11px] text-[#C4B5FD] font-mono-tabular">
                  Slide {slideIndex + 1} of {presentationSlides.length}
                </div>
                <div className="text-sm font-semibold truncate max-w-[260px]">
                  {activeSlideNode?.data.label ?? title}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
                  disabled={slideIndex === 0}
                  className="p-2 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 cursor-pointer"
                  title="Previous node"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSlideIndex((i) => Math.min(presentationSlides.length - 1, i + 1))
                  }
                  disabled={slideIndex >= presentationSlides.length - 1}
                  className="p-2 rounded-lg bg-[#6D4AFF] hover:bg-[#5B38E5] disabled:opacity-35 cursor-pointer"
                  title="Next node"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPresenting(false)}
                  className="ml-2 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium cursor-pointer"
                >
                  Exit
                </button>
              </div>
            </div>
          )}

          {toast && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-[#1C1B22] text-white text-xs font-medium shadow-md">
              {toast}
            </div>
          )}
        </div>

        {/* Comments or Version History Drawer */}
        {!presenting && sideDrawer !== 'none' && (
          <aside className="fixed inset-y-14 right-0 z-30 lg:static w-80 max-w-[90vw] shrink-0 bg-white border-l border-[#E4E2EC] flex flex-col shadow-xl lg:shadow-none">
            <div className="h-12 px-4 border-b border-[#E4E2EC] flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-[#1C1B22]">
                {sideDrawer === 'comments' ? 'Board Comments & Notes' : 'Version Snapshots'}
              </h3>
              <button
                type="button"
                onClick={() => setSideDrawer('none')}
                className="p-1 rounded hover:bg-[#F5F3FF] text-[#6E6B7D] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {sideDrawer === 'comments' && (
              <div className="flex-1 flex flex-col min-h-0">
                <form
                  onSubmit={handleAddComment}
                  className="p-4 border-b border-[#E4E2EC] space-y-2.5"
                >
                  <div className="text-[11px] text-[#6E6B7D]">
                    {selectedNodes[0]
                      ? `Anchored to node: "${selectedNodes[0].data.label}"`
                      : 'General board annotation (select a node to anchor)'}
                  </div>
                  <textarea
                    rows={2}
                    value={newCommentText}
                    onChange={(e) => setNewCommentText(e.target.value)}
                    placeholder="Write a review comment or decision note..."
                    className="w-full px-3 py-2 text-xs border border-[#E4E2EC] rounded-lg focus:outline-none focus:border-[#6D4AFF] resize-none"
                  />
                  <button
                    type="submit"
                    className="w-full py-1.5 text-xs font-medium text-white bg-[#6D4AFF] hover:bg-[#5B38E5] rounded-lg cursor-pointer"
                  >
                    Post Comment
                  </button>
                </form>

                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {comments.length === 0 ? (
                    <div className="text-xs text-[#6E6B7D] text-center py-8">
                      No comments on this board yet.
                    </div>
                  ) : (
                    comments.map((c) => {
                      const anchoredNode = c.nodeId
                        ? nodes.find((n) => n.id === c.nodeId)
                        : null;
                      return (
                        <div
                          key={c.id}
                          className={`p-3 rounded-lg border text-xs space-y-1.5 ${
                            c.resolved
                              ? 'bg-[#FAFAFC] border-[#E4E2EC] opacity-70'
                              : 'bg-white border-[#E4E2EC]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#1C1B22]">{c.authorName}</span>
                            <span className="text-[11px] text-[#6E6B7D] font-mono-tabular">
                              {new Date(c.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          {anchoredNode && (
                            <button
                              type="button"
                              onClick={() => focusNodeInViewport(anchoredNode)}
                              className="text-[11px] text-[#6D4AFF] hover:underline block truncate cursor-pointer"
                            >
                              On: {anchoredNode.data.label}
                            </button>
                          )}
                          <p className="text-[#4A4858] leading-relaxed">{c.text}</p>
                          <div className="pt-1 flex items-center justify-between text-[11px]">
                            <button
                              type="button"
                              onClick={() =>
                                setComments((prev) =>
                                  prev.map((item) =>
                                    item.id === c.id ? { ...item, resolved: !item.resolved } : item
                                  )
                                )
                              }
                              className="text-[#4A4858] hover:text-[#6D4AFF] cursor-pointer"
                            >
                              {c.resolved ? 'Reopen' : 'Mark Resolved'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setComments((prev) => prev.filter((item) => item.id !== c.id))
                              }
                              className="text-[#DC2626] hover:underline cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {sideDrawer === 'history' && (
              <div className="flex-1 flex flex-col min-h-0">
                <form
                  onSubmit={handleSaveSnapshot}
                  className="p-4 border-b border-[#E4E2EC] space-y-2.5"
                >
                  <input
                    type="text"
                    value={newVersionLabel}
                    onChange={(e) => setNewVersionLabel(e.target.value)}
                    placeholder="Snapshot name (e.g. Pre-Review v2)"
                    className="w-full px-3 py-2 text-xs border border-[#E4E2EC] rounded-lg focus:outline-none focus:border-[#6D4AFF]"
                  />
                  <button
                    type="submit"
                    className="w-full py-1.5 text-xs font-medium text-white bg-[#1C1B22] hover:bg-[#6D4AFF] rounded-lg cursor-pointer"
                  >
                    Save Version Snapshot
                  </button>
                </form>

                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {versions.map((ver) => (
                    <div
                      key={ver.id}
                      className="p-3 rounded-lg border border-[#E4E2EC] bg-[#FAFAFC] space-y-1.5"
                    >
                      <div className="text-xs font-semibold text-[#1C1B22]">{ver.label}</div>
                      <div className="text-[11px] text-[#6E6B7D] font-mono-tabular">
                        {ver.nodes.length} nodes · {new Date(ver.createdAt).toLocaleString()}
                      </div>
                      <div className="pt-1 flex items-center justify-between">
                        <span className="text-[11px] text-[#6E6B7D]">By {ver.authorName}</span>
                        <button
                          type="button"
                          onClick={() => handleRestoreVersion(ver)}
                          className="px-2.5 py-1 rounded bg-white border border-[#E4E2EC] hover:border-[#6D4AFF] text-[11px] font-medium text-[#1C1B22] cursor-pointer"
                        >
                          Restore
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </aside>
        )}

        {!presenting && (
          <div
            className={`${
              mobileInspectorOpen
                ? 'fixed inset-y-14 right-0 z-30 flex shadow-xl'
                : 'hidden'
            } lg:static lg:flex lg:shadow-none h-full`}
          >
            <CanvasPropertiesPanel
              selectedNodes={selectedNodes}
              selectedEdge={selectedEdge}
              category={category}
              gridEnabled={gridEnabled}
              snapToGrid={snapToGrid}
              gridSize={gridSize}
              boardTitle={title}
              boardDescription={description}
              onUpdateNodeData={handleUpdateNodeData}
              onBatchUpdateNodes={handleBatchUpdateNodes}
              onUpdateEdgeData={handleUpdateEdgeData}
              onAlignNodes={handleAlignNodes}
              onGroupSelected={handleGroupSelected}
              onDuplicateSelected={handleDuplicateSelected}
              onDeleteSelected={handleDeleteSelected}
              onAddMindMapBranch={handleAddMindMapBranch}
              onChangeBoardMeta={(patch) => {
                if (patch.title !== undefined) setTitle(patch.title);
                if (patch.description !== undefined) setDescription(patch.description);
                if (patch.category !== undefined) setCategory(patch.category);
                if (patch.gridEnabled !== undefined) setGridEnabled(patch.gridEnabled);
                if (patch.snapToGrid !== undefined) setSnapToGrid(patch.snapToGrid);
                if (patch.gridSize !== undefined) setGridSize(patch.gridSize);
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export const CanvasWorkspace: React.FC<CanvasWorkspaceProps> = (props) => {
  return (
    <ReactFlowProvider>
      <CanvasEditorInner {...props} />
    </ReactFlowProvider>
  );
};
