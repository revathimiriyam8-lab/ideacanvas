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

export interface CanvasEdgeData extends Record<string, unknown> {
  label?: string;
  edgeKind?: 'bezier' | 'smoothstep' | 'step' | 'straight';
  strokeColor?: string;
  dashed?: boolean;
  arrowEnd?: boolean;
  arrowStart?: boolean;
  animated?: boolean;
}

export type StudioEdge = Edge<CanvasEdgeData>;

export interface BoardComment {
  id: string;
  nodeId?: string;
  authorName: string;
  authorEmail: string;
  text: string;
  resolved: boolean;
  createdAt: number;
}

export interface BoardVersion {
  id: string;
  label: string;
  createdAt: number;
  authorName: string;
  nodes: StudioNode[];
  edges: StudioEdge[];
}

export interface Folder {
  id: string;
  userId: string;
  name: string;
  color: string;
  createdAt: number;
}

export interface Board {
  id: string;
  userId: string;
  title: string;
  description: string;
  category: DiagramCategory;
  folderId: string | null;
  isFavorite: boolean;
  isDeleted: boolean;
  deletedAt: number | null;
  nodes: StudioNode[];
  edges: StudioEdge[];
  viewport: { x: number; y: number; zoom: number };
  gridEnabled: boolean;
  snapToGrid: boolean;
  gridSize: number;
  comments: BoardComment[];
  versions: BoardVersion[];
  createdAt: number;
  updatedAt: number;
}

export interface DiagramTemplate {
  id: string;
  title: string;
  description: string;
  category: DiagramCategory;
  isCustom?: boolean;
  userId?: string;
  nodes: StudioNode[];
  edges: StudioEdge[];
  createdAt: number;
  updatedAt: number;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: string;
  organization: string;
  avatarColor: string;
  createdAt: number;
}

export interface AuthSession {
  userId: string;
  email: string;
  isDemo: boolean;
  createdAt: number;
  expiresAt: number;
}

export type AppRoute =
  | { view: 'landing' }
  | { view: 'login' }
  | { view: 'register' }
  | { view: 'dashboard'; tab?: 'all' | 'recent' | 'favorites' | 'templates' | 'trash' | 'settings' }
  | { view: 'canvas'; boardId: string }
  | { view: 'template-editor'; templateId: string };
