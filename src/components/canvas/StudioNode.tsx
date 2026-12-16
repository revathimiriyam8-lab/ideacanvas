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
