import type { Edge, Node } from '@xyflow/react';

export type DiagramCategory =
  | 'mind-map'
  | 'flowchart'
  | 'process'
  | 'org-chart'
  | 'concept-map'
  | 'user-journey'
  | 'decision-tree'
  | 'swot'
  | 'brainstorm'
  | 'timeline';

export type CanvasNodeKind =
  | 'concept'
  | 'process'
  | 'decision'
  | 'terminal'
  | 'sticky'
  | 'image'
  | 'group'
  | 'org-member'
  | 'timeline-milestone'
  | 'swot-card'
  | 'journey-stage';

export interface CanvasNodeData extends Record<string, unknown> {
  label: string;
  description?: string;
  nodeKind: CanvasNodeKind;
  bgColor: string;
  borderColor: string;
  textColor: string;
  borderStyle: 'solid' | 'dashed' | 'dotted';
  borderWidth: number;
  shape?: 'rounded' | 'pill' | 'diamond' | 'rectangle' | 'sticky';
  fontSize?: 'sm' | 'md' | 'lg';
  imageUrl?: string;
  attachmentName?: string;
  roleTitle?: string;
  department?: string;
  phase?: string;
  swotType?: 'strength' | 'weakness' | 'opportunity' | 'threat';
  sentiment?: 'positive' | 'neutral' | 'friction';
  votes?: number;
  presentationOrder?: number;
}

export type StudioNode = Node<CanvasNodeData, string>;
