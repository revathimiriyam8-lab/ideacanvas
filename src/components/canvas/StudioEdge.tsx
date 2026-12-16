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
            id={arrowEndId}
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill={stroke} />
          </marker>
        )}
        {data?.arrowStart && (
          <marker
            id={arrowStartId}
            viewBox="0 0 10 10"
            refX="1.5"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto"
          >
            <path d="M 9 1.5 L 0 5 L 9 8.5 z" fill={stroke} />
          </marker>
        )}
      </defs>

      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={data?.arrowEnd !== false ? `url(#${arrowEndId})` : undefined}
        markerStart={data?.arrowStart ? `url(#${arrowStartId})` : undefined}
        style={{
          stroke,
          strokeWidth: selected ? 2.5 : 1.75,
          strokeDasharray: data?.dashed ? '6 4' : undefined,
        }}
      />

      {data?.label && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              pointerEvents: 'all',
            }}
            className={`px-2 py-0.5 rounded-md text-[11px] font-medium bg-white border ${
              selected ? 'border-[#6D4AFF] text-[#6D4AFF]' : 'border-[#E4E2EC] text-[#1C1B22]'
            } shadow-xs`}
          >
            {data.label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
};
