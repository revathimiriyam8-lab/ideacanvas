import React from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  getSmoothStepPath,
  getStraightPath,
  type EdgeProps,
} from '@xyflow/react';
import type { CanvasEdgeData, StudioEdge as StudioEdgeType } from '../../types/ideacanvas';

export const StudioEdgeComponent: React.FC<
  EdgeProps<StudioEdgeType> & { data?: CanvasEdgeData }
> = ({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  selected,
  data,
}) => {
  const kind = data?.edgeKind ?? 'bezier';
  const stroke = selected ? '#6D4AFF' : data?.strokeColor || '#6E6B7D';

  const [edgePath, labelX, labelY] =
    kind === 'straight'
      ? getStraightPath({ sourceX, sourceY, targetX, targetY })
      : kind === 'smoothstep' || kind === 'step'
        ? getSmoothStepPath({
            sourceX,
            sourceY,
            sourcePosition,
            targetX,
            targetY,
            targetPosition,
            borderRadius: kind === 'step' ? 0 : 12,
          })
        : getBezierPath({
            sourceX,
            sourceY,
            sourcePosition,
            targetX,
            targetY,
            targetPosition,
          });

  const arrowEndId = `arrow-end-${id}`;
  const arrowStartId = `arrow-start-${id}`;

  return (
    <>
      <defs>
        {data?.arrowEnd !== false && (
          <marker
