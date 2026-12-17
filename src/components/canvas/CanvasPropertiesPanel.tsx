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
            <button
              type="button"
              onClick={() => onAlignNodes('left')}
              className="p-2 rounded border border-[#E4E2EC] hover:border-[#6D4AFF] flex justify-center cursor-pointer"
              title="Align Left"
            >
              <AlignStartHorizontal className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onAlignNodes('center')}
              className="p-2 rounded border border-[#E4E2EC] hover:border-[#6D4AFF] flex justify-center cursor-pointer"
              title="Align Center"
            >
              <AlignCenterHorizontal className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onAlignNodes('right')}
              className="p-2 rounded border border-[#E4E2EC] hover:border-[#6D4AFF] flex justify-center cursor-pointer"
              title="Align Right"
            >
              <AlignEndHorizontal className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onAlignNodes('top')}
              className="p-2 rounded border border-[#E4E2EC] hover:border-[#6D4AFF] flex justify-center cursor-pointer"
              title="Align Top"
            >
              <AlignStartVertical className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onAlignNodes('distribute-h')}
              className="p-2 rounded border border-[#E4E2EC] hover:border-[#6D4AFF] text-[10px] font-mono-tabular flex justify-center items-center cursor-pointer"
              title="Distribute Horizontally"
            >
              Dist
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-medium text-[#4A4858]">Batch Color Preset</div>
          <div className="flex flex-wrap gap-2">
            {COLOR_SWATCHES.map((sw) => (
              <button
                key={sw.name}
                type="button"
                onClick={() =>
                  onBatchUpdateNodes(ids, {
                    bgColor: sw.bg,
                    borderColor: sw.border,
                    textColor: sw.text,
                  })
                }
                className="w-6 h-6 rounded-md border cursor-pointer"
                style={{ backgroundColor: sw.bg, borderColor: sw.border }}
                title={sw.name}
              />
            ))}
          </div>
        </div>

        <div className="pt-3 border-t border-[#E4E2EC] space-y-2">
          <button
            type="button"
            onClick={onGroupSelected}
            className="w-full py-2 px-3 rounded-lg bg-[#F5F3FF] hover:bg-[#EDE9FE] text-xs font-medium text-[#4C2CE0] flex items-center justify-center gap-2 cursor-pointer"
          >
            <BoxSelect className="w-3.5 h-3.5" />
            <span>Wrap in Group Container</span>
          </button>
          <button
            type="button"
            onClick={onDuplicateSelected}
            className="w-full py-2 px-3 rounded-lg border border-[#E4E2EC] hover:border-[#6D4AFF] text-xs font-medium text-[#1C1B22] flex items-center justify-center gap-2 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Duplicate Selection</span>
          </button>
          <button
            type="button"
            onClick={onDeleteSelected}
            className="w-full py-2 px-3 rounded-lg bg-[#FEF2F2] hover:bg-[#FEE2E2] text-xs font-medium text-[#DC2626] flex items-center justify-center gap-2 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Selection</span>
          </button>
        </div>
