import React from 'react';
import {
  AlignCenterHorizontal,
  AlignStartHorizontal,
  AlignEndHorizontal,
  AlignStartVertical,
  BoxSelect,
  Copy,
  GitFork,
  Trash2,
} from 'lucide-react';
import { DIAGRAM_MODULES } from '../../data/diagramModules';
import type {
  CanvasEdgeData,
  CanvasNodeData,
  DiagramCategory,
  StudioEdge,
  StudioNode,
} from '../../types/ideacanvas';

interface CanvasPropertiesPanelProps {
  selectedNodes: StudioNode[];
  selectedEdge: StudioEdge | null;
  category: DiagramCategory;
  gridEnabled: boolean;
  snapToGrid: boolean;
  gridSize: number;
  boardTitle: string;
  boardDescription: string;
  onUpdateNodeData: (nodeId: string, patch: Partial<CanvasNodeData>) => void;
  onBatchUpdateNodes: (nodeIds: string[], patch: Partial<CanvasNodeData>) => void;
  onUpdateEdgeData: (edgeId: string, patch: Partial<CanvasEdgeData>) => void;
  onAlignNodes: (mode: 'left' | 'center' | 'right' | 'top' | 'distribute-h') => void;
  onGroupSelected: () => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onAddMindMapBranch: (parentNode: StudioNode) => void;
  onChangeBoardMeta: (patch: {
    title?: string;
    description?: string;
    category?: DiagramCategory;
    gridEnabled?: boolean;
    snapToGrid?: boolean;
    gridSize?: number;
  }) => void;
}

const COLOR_SWATCHES = [
  { name: 'Crisp White', bg: '#FFFFFF', border: '#D4D0E5', text: '#1C1B22' },
  { name: 'Soft Lavender', bg: '#EDE9FE', border: '#6D4AFF', text: '#1C1B22' },
  { name: 'Studio Violet', bg: '#6D4AFF', border: '#5B38E5', text: '#FFFFFF' },
  { name: 'Deep Graphite', bg: '#1C1B22', border: '#1C1B22', text: '#FFFFFF' },
  { name: 'Warm Sticky', bg: '#FEF9C3', border: '#EAB308', text: '#1C1B22' },
  { name: 'Emerald Tint', bg: '#ECFDF5', border: '#10B981', text: '#1C1B22' },
  { name: 'Crimson Tint', bg: '#FEF2F2', border: '#EF4444', text: '#1C1B22' },
];

export const CanvasPropertiesPanel: React.FC<CanvasPropertiesPanelProps> = ({
  selectedNodes,
  selectedEdge,
  category,
  gridEnabled,
  snapToGrid,
  gridSize,
  boardTitle,
  boardDescription,
  onUpdateNodeData,
  onBatchUpdateNodes,
  onUpdateEdgeData,
  onAlignNodes,
  onGroupSelected,
  onDuplicateSelected,
  onDeleteSelected,
  onAddMindMapBranch,
  onChangeBoardMeta,
}) => {
  // Multi-select inspector
  if (selectedNodes.length > 1) {
    const ids = selectedNodes.map((n) => n.id);
    return (
      <aside className="w-72 shrink-0 bg-white border-l border-[#E4E2EC] p-4 overflow-y-auto space-y-5">
        <div>
          <h3 className="font-display text-sm font-semibold text-[#1C1B22]">
            {selectedNodes.length} Nodes Selected
          </h3>
          <p className="text-xs text-[#6E6B7D]">Align, group, or apply shared styling.</p>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-medium text-[#4A4858]">Alignment & Layout</div>
          <div className="grid grid-cols-5 gap-1.5">
