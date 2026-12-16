import React, { useEffect, useRef, useState } from 'react';
import { Handle, NodeResizer, Position, type NodeProps } from '@xyflow/react';
import { MessageSquare, ThumbsUp } from 'lucide-react';
import type { CanvasNodeData, StudioNode as StudioNodeType } from '../../types/ideacanvas';

export interface StudioNodeExtraProps {
  onInlineEditLabel?: (id: string, label: string) => void;
  onIncrementVote?: (id: string) => void;
  commentCountMap?: Record<string, number>;
  activePresentationNodeId?: string | null;
}

export const StudioNodeComponent: React.FC<
  NodeProps<StudioNodeType> & { data: CanvasNodeData }
> = ({ id, data, selected }) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(data.label);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setDraft(data.label);
  }, [data.label]);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const commitEdit = () => {
    setEditing(false);
    const trimmed = draft.trim();
    if (trimmed && trimmed !== data.label) {
      window.dispatchEvent(
        new CustomEvent('ideacanvas:node-label-commit', {
          detail: { id, label: trimmed },
        })
      );
    } else {
      setDraft(data.label);
    }
  };

  const isGroup = data.nodeKind === 'group';
  const isDiamond = data.shape === 'diamond' || data.nodeKind === 'decision';
  const isSticky = data.shape === 'sticky' || data.nodeKind === 'sticky';
  const isPill = data.shape === 'pill';

  const radiusClass = isPill
    ? 'rounded-full'
    : data.shape === 'rectangle'
      ? 'rounded-md'
      : 'rounded-xl';

  const fontSizeClass =
    data.fontSize === 'lg' ? 'text-base' : data.fontSize === 'sm' ? 'text-xs' : 'text-sm';

  const commentCount =
    typeof data._commentCount === 'number' ? (data._commentCount as number) : 0;
  const isPresentationFocus = Boolean(data._isPresentationFocus);

  if (isDiamond) {
    return (
      <div
        className={`relative w-full h-full flex items-center justify-center ${
          isPresentationFocus ? 'ring-4 ring-[#6D4AFF]/35 rounded-xl' : ''
        }`}
        onDoubleClick={() => setEditing(true)}
      >
        <NodeResizer
          isVisible={Boolean(selected)}
          minWidth={130}
          minHeight={76}
          lineStyle={{ borderColor: '#6D4AFF' }}
          handleStyle={{
            width: 8,
            height: 8,
            borderRadius: 2,
            backgroundColor: '#6D4AFF',
            border: '1px solid #FFFFFF',
          }}
        />
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <polygon
            points="50,2 98,50 50,98 2,50"
            fill={data.bgColor || '#F5F3FF'}
            stroke={selected ? '#6D4AFF' : data.borderColor || '#6D4AFF'}
            strokeWidth={selected ? 2.5 : data.borderWidth || 1.5}
            strokeDasharray={
              data.borderStyle === 'dashed'
                ? '5 3'
                : data.borderStyle === 'dotted'
                  ? '2 2'
                  : undefined
            }
          />
        </svg>

        <Handle type="target" position={Position.Top} id="t" />
        <Handle type="target" position={Position.Left} id="l" />
        <Handle type="source" position={Position.Right} id="r" />
        <Handle type="source" position={Position.Bottom} id="b" />

        <div
          className="relative z-10 px-6 text-center max-w-[85%]"
          style={{ color: data.textColor || '#1C1B22' }}
        >
          {editing ? (
            <textarea
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commitEdit}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  commitEdit();
                }
                if (e.key === 'Escape') {
                  setDraft(data.label);
                  setEditing(false);
                }
              }}
              className="w-full bg-white/90 text-[#1C1B22] text-xs font-semibold text-center rounded p-1 border border-[#6D4AFF] focus:outline-none resize-none"
              rows={2}
            />
          ) : (
            <div className="text-xs font-semibold leading-snug">{data.label}</div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      onDoubleClick={() => setEditing(true)}
      className={`relative w-full h-full transition-shadow ${radiusClass} ${
        isGroup ? 'flex flex-col justify-start p-3.5' : 'flex flex-col justify-center px-4 py-3'
      } ${isSticky ? 'shadow-md' : 'shadow-xs'} ${
