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
      </aside>
    );
  }

  // Single node inspector
  if (selectedNodes.length === 1) {
    const node = selectedNodes[0];
    const d = node.data;
    return (
      <aside className="w-72 shrink-0 bg-white border-l border-[#E4E2EC] p-4 overflow-y-auto space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-semibold text-[#1C1B22]">Node Properties</h3>
          <span className="text-[11px] font-mono-tabular text-[#6E6B7D] capitalize">
            {d.nodeKind}
          </span>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#4A4858] mb-1">Label</label>
          <input
            type="text"
            value={d.label}
            onChange={(e) => onUpdateNodeData(node.id, { label: e.target.value })}
            className="w-full px-3 py-1.5 text-sm border border-[#E4E2EC] rounded-lg focus:outline-none focus:border-[#6D4AFF]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#4A4858] mb-1">
            Notes / Description
          </label>
          <textarea
            rows={2}
            value={d.description ?? ''}
            onChange={(e) => onUpdateNodeData(node.id, { description: e.target.value })}
            placeholder="Optional supporting detail"
            className="w-full px-3 py-1.5 text-xs border border-[#E4E2EC] rounded-lg focus:outline-none focus:border-[#6D4AFF] resize-none"
          />
        </div>

        {d.nodeKind === 'org-member' && (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-[#4A4858] mb-1">Role</label>
              <input
                type="text"
                value={d.roleTitle ?? ''}
                onChange={(e) => onUpdateNodeData(node.id, { roleTitle: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs border border-[#E4E2EC] rounded-md"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#4A4858] mb-1">
                Department
              </label>
              <input
                type="text"
                value={d.department ?? ''}
                onChange={(e) => onUpdateNodeData(node.id, { department: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs border border-[#E4E2EC] rounded-md"
              />
            </div>
          </div>
        )}

        {(d.nodeKind === 'timeline-milestone' || d.nodeKind === 'journey-stage') && (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-[#4A4858] mb-1">
                Phase / Date
              </label>
              <input
                type="text"
                value={d.phase ?? ''}
                onChange={(e) => onUpdateNodeData(node.id, { phase: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs border border-[#E4E2EC] rounded-md"
              />
            </div>
            {d.nodeKind === 'journey-stage' && (
              <div>
                <label className="block text-[11px] font-medium text-[#4A4858] mb-1">
                  Sentiment
                </label>
                <select
                  value={d.sentiment ?? 'neutral'}
                  onChange={(e) =>
                    onUpdateNodeData(node.id, {
                      sentiment: e.target.value as 'positive' | 'neutral' | 'friction',
                    })
                  }
                  className="w-full px-2 py-1.5 text-xs border border-[#E4E2EC] rounded-md bg-white"
                >
                  <option value="positive">Positive</option>
                  <option value="neutral">Neutral</option>
                  <option value="friction">Friction</option>
                </select>
              </div>
            )}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-[#4A4858] mb-1.5">Color Presets</label>
          <div className="flex flex-wrap gap-2">
            {COLOR_SWATCHES.map((sw) => (
              <button
                key={sw.name}
                type="button"
                onClick={() =>
                  onUpdateNodeData(node.id, {
                    bgColor: sw.bg,
                    borderColor: sw.border,
                    textColor: sw.text,
                  })
                }
                className={`w-6 h-6 rounded-md border cursor-pointer ${
                  d.bgColor === sw.bg ? 'ring-2 ring-offset-1 ring-[#6D4AFF]' : ''
                }`}
                style={{ backgroundColor: sw.bg, borderColor: sw.border }}
                title={sw.name}
              />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="block text-[11px] text-[#6E6B7D] mb-1">Fill</label>
            <input
              type="color"
              value={d.bgColor || '#FFFFFF'}
              onChange={(e) => onUpdateNodeData(node.id, { bgColor: e.target.value })}
              className="w-full h-8 rounded border border-[#E4E2EC] cursor-pointer"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#6E6B7D] mb-1">Border</label>
            <input
              type="color"
              value={d.borderColor || '#D4D0E5'}
              onChange={(e) => onUpdateNodeData(node.id, { borderColor: e.target.value })}
              className="w-full h-8 rounded border border-[#E4E2EC] cursor-pointer"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#6E6B7D] mb-1">Text</label>
            <input
              type="color"
              value={d.textColor || '#1C1B22'}
              onChange={(e) => onUpdateNodeData(node.id, { textColor: e.target.value })}
              className="w-full h-8 rounded border border-[#E4E2EC] cursor-pointer"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-medium text-[#4A4858] mb-1">Shape</label>
            <select
              value={d.shape ?? 'rounded'}
              onChange={(e) =>
                onUpdateNodeData(node.id, {
                  shape: e.target.value as CanvasNodeData['shape'],
                })
              }
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E4E2EC] rounded-md"
            >
              <option value="rounded">Rounded</option>
              <option value="rectangle">Sharp</option>
              <option value="pill">Pill</option>
              <option value="diamond">Diamond</option>
              <option value="sticky">Sticky</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4A4858] mb-1">Border Style</label>
            <select
              value={d.borderStyle ?? 'solid'}
              onChange={(e) =>
                onUpdateNodeData(node.id, {
                  borderStyle: e.target.value as CanvasNodeData['borderStyle'],
                })
              }
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E4E2EC] rounded-md"
            >
              <option value="solid">Solid</option>
              <option value="dashed">Dashed</option>
              <option value="dotted">Dotted</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-medium text-[#4A4858] mb-1">Font Size</label>
            <select
              value={d.fontSize ?? 'md'}
              onChange={(e) =>
                onUpdateNodeData(node.id, { fontSize: e.target.value as 'sm' | 'md' | 'lg' })
              }
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E4E2EC] rounded-md"
            >
              <option value="sm">Small</option>
              <option value="md">Medium</option>
              <option value="lg">Large</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4A4858] mb-1">Slide Order</label>
            <input
              type="number"
              min={0}
              value={d.presentationOrder ?? ''}
              placeholder="Auto"
              onChange={(e) =>
                onUpdateNodeData(node.id, {
                  presentationOrder: e.target.value ? Number(e.target.value) : undefined,
                })
              }
              className="w-full px-2.5 py-1.5 text-xs border border-[#E4E2EC] rounded-md font-mono-tabular"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-[#E4E2EC] space-y-2">
          <button
            type="button"
            onClick={() => onAddMindMapBranch(node)}
            className="w-full py-2 px-3 rounded-lg bg-[#F5F3FF] hover:bg-[#EDE9FE] text-xs font-medium text-[#4C2CE0] flex items-center justify-center gap-2 cursor-pointer"
          >
            <GitFork className="w-3.5 h-3.5" />
            <span>Add Connected Branch</span>
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onDuplicateSelected}
              className="py-2 px-2 rounded-lg border border-[#E4E2EC] hover:border-[#6D4AFF] text-xs font-medium text-[#1C1B22] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Duplicate</span>
            </button>
            <button
              type="button"
              onClick={onDeleteSelected}
              className="py-2 px-2 rounded-lg bg-[#FEF2F2] hover:bg-[#FEE2E2] text-xs font-medium text-[#DC2626] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          </div>
        </div>
      </aside>
    );
  }

  // Edge inspector
  if (selectedEdge) {
    const ed = selectedEdge.data ?? {};
    return (
      <aside className="w-72 shrink-0 bg-white border-l border-[#E4E2EC] p-4 overflow-y-auto space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-semibold text-[#1C1B22]">
            Connector Properties
          </h3>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#4A4858] mb-1">
            Connector Label
          </label>
          <input
            type="text"
            value={ed.label ?? ''}
            onChange={(e) => onUpdateEdgeData(selectedEdge.id, { label: e.target.value })}
            placeholder="e.g. Yes, Enables, Phase 2"
            className="w-full px-3 py-1.5 text-sm border border-[#E4E2EC] rounded-lg focus:outline-none focus:border-[#6D4AFF]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#4A4858] mb-1">Routing Path</label>
          <select
            value={ed.edgeKind ?? 'bezier'}
            onChange={(e) =>
              onUpdateEdgeData(selectedEdge.id, {
                edgeKind: e.target.value as CanvasEdgeData['edgeKind'],
              })
            }
            className="w-full px-3 py-1.5 text-xs bg-white border border-[#E4E2EC] rounded-lg"
          >
            <option value="bezier">Curved Bezier</option>
            <option value="smoothstep">Rounded Orthogonal</option>
            <option value="step">Sharp Step</option>
            <option value="straight">Straight Line</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#4A4858] mb-1">Stroke Color</label>
          <div className="flex items-center gap-2">
            {['#6E6B7D', '#6D4AFF', '#1C1B22', '#10B981', '#EF4444'].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onUpdateEdgeData(selectedEdge.id, { strokeColor: c })}
                className={`w-6 h-6 rounded-full cursor-pointer ${
                  (ed.strokeColor ?? '#6E6B7D') === c ? 'ring-2 ring-offset-1 ring-[#6D4AFF]' : ''
                }`}
                style={{ backgroundColor: c }}
                aria-label={`Edge color ${c}`}
              />
            ))}
          </div>
        </div>

        <div className="space-y-2 pt-1">
          <label className="flex items-center gap-2 text-xs text-[#1C1B22] cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(ed.dashed)}
              onChange={(e) => onUpdateEdgeData(selectedEdge.id, { dashed: e.target.checked })}
            />
            <span>Dashed line</span>
          </label>
          <label className="flex items-center gap-2 text-xs text-[#1C1B22] cursor-pointer">
            <input
              type="checkbox"
              checked={ed.arrowEnd !== false}
              onChange={(e) => onUpdateEdgeData(selectedEdge.id, { arrowEnd: e.target.checked })}
            />
            <span>Target directional arrow</span>
          </label>
          <label className="flex items-center gap-2 text-xs text-[#1C1B22] cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(ed.arrowStart)}
              onChange={(e) => onUpdateEdgeData(selectedEdge.id, { arrowStart: e.target.checked })}
            />
            <span>Source directional arrow</span>
          </label>
        </div>

        <div className="pt-3 border-t border-[#E4E2EC]">
          <button
            type="button"
            onClick={onDeleteSelected}
            className="w-full py-2 px-3 rounded-lg bg-[#FEF2F2] hover:bg-[#FEE2E2] text-xs font-medium text-[#DC2626] flex items-center justify-center gap-2 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Remove Connector</span>
          </button>
        </div>
      </aside>
    );
  }

  // Board Canvas Settings Inspector (Default when nothing selected)
  return (
    <aside className="w-72 shrink-0 bg-white border-l border-[#E4E2EC] p-4 overflow-y-auto space-y-5">
      <div>
        <h3 className="font-display text-sm font-semibold text-[#1C1B22]">Board Properties</h3>
        <p className="text-xs text-[#6E6B7D]">
          Click any node or connector to edit its style, or double-click a node to rename inline.
        </p>
      </div>

      <div>
        <label className="block text-xs font-medium text-[#4A4858] mb-1">Title</label>
        <input
          type="text"
          value={boardTitle}
          onChange={(e) => onChangeBoardMeta({ title: e.target.value })}
          className="w-full px-3 py-1.5 text-sm border border-[#E4E2EC] rounded-lg focus:outline-none focus:border-[#6D4AFF]"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-[#4A4858] mb-1">Description</label>
        <textarea
          rows={2}
          value={boardDescription}
          onChange={(e) => onChangeBoardMeta({ description: e.target.value })}
          className="w-full px-3 py-1.5 text-xs border border-[#E4E2EC] rounded-lg focus:outline-none focus:border-[#6D4AFF] resize-none"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-[#4A4858] mb-1">Diagram Module</label>
        <select
          value={category}
          onChange={(e) => onChangeBoardMeta({ category: e.target.value as DiagramCategory })}
          className="w-full px-3 py-2 text-xs bg-white border border-[#E4E2EC] rounded-lg"
        >
          {DIAGRAM_MODULES.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </div>

      <div className="pt-3 border-t border-[#E4E2EC] space-y-3">
        <div className="text-xs font-semibold text-[#1C1B22]">Grid & Snapping</div>
        <label className="flex items-center justify-between text-xs text-[#4A4858] cursor-pointer">
          <span>Show Dot Grid</span>
          <input
            type="checkbox"
            checked={gridEnabled}
            onChange={(e) => onChangeBoardMeta({ gridEnabled: e.target.checked })}
          />
        </label>
        <label className="flex items-center justify-between text-xs text-[#4A4858] cursor-pointer">
          <span>Snap to Grid</span>
          <input
            type="checkbox"
            checked={snapToGrid}
            onChange={(e) => onChangeBoardMeta({ snapToGrid: e.target.checked })}
          />
        </label>
        <div className="flex items-center justify-between text-xs text-[#4A4858]">
          <span>Grid Increment</span>
          <select
            value={gridSize}
            onChange={(e) => onChangeBoardMeta({ gridSize: Number(e.target.value) })}
            className="px-2 py-1 text-xs bg-white border border-[#E4E2EC] rounded font-mono-tabular"
          >
            <option value={8}>8 px</option>
            <option value={16}>16 px</option>
            <option value={24}>24 px</option>
          </select>
        </div>
      </div>

      <div className="pt-3 border-t border-[#E4E2EC] space-y-1.5 text-[11px] text-[#6E6B7D]">
        <div className="font-semibold text-[#4A4858]">Keyboard Shortcuts</div>
        <div className="flex justify-between">
          <span>Undo / Redo</span>
          <span className="font-mono-tabular">Ctrl+Z / Ctrl+Y</span>
        </div>
        <div className="flex justify-between">
          <span>Duplicate Node</span>
          <span className="font-mono-tabular">Ctrl+D</span>
        </div>
        <div className="flex justify-between">
          <span>Multi-Select</span>
          <span className="font-mono-tabular">Shift + Drag</span>
        </div>
        <div className="flex justify-between">
          <span>Delete Selection</span>
          <span className="font-mono-tabular">Del / Backspace</span>
        </div>
      </div>
    </aside>
  );
};
