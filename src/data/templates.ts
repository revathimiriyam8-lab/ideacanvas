import type { Board, DiagramTemplate, Folder, StudioEdge, StudioNode } from '../types/ideacanvas';
import { storage } from '../lib/storage';

const BASE_TIME = 1770000000000;

function edge(
  id: string,
  source: string,
  target: string,
  label?: string,
  edgeKind: 'bezier' | 'smoothstep' | 'step' | 'straight' = 'bezier',
  dashed = false
): StudioEdge {
  return {
    id,
    source,
    target,
    type: 'studio',
    data: {
      label,
      edgeKind,
      strokeColor: '#6E6B7D',
      dashed,
      arrowEnd: true,
      arrowStart: false,
      animated: false,
    },
  };
}

export const BUILT_IN_TEMPLATES: DiagramTemplate[] = [
  {
    id: 'tpl_mind_map',
    title: 'Product Strategy Mind Map',
    description: 'Central strategic theme branching into user needs, architecture pillars, and GTM channels.',
    category: 'mind-map',
    createdAt: BASE_TIME,
    updatedAt: BASE_TIME,
    nodes: [
      {
        id: 'mm-root',
        type: 'studio',
        position: { x: 400, y: 240 },
        style: { width: 220, height: 76 },
        data: {
          label: 'Q3 Platform Vision',
          description: 'Unified local-first diagramming studio',
          nodeKind: 'concept',
          bgColor: '#6D4AFF',
          borderColor: '#5B38E5',
          textColor: '#FFFFFF',
          borderStyle: 'solid',
          borderWidth: 2,
          shape: 'pill',
          fontSize: 'lg',
          presentationOrder: 1,
        },
      },
      {
        id: 'mm-b1',
        type: 'studio',
        position: { x: 80, y: 90 },
        style: { width: 200, height: 68 },
        data: {
          label: 'Canvas Ergonomics',
          description: 'Zero-latency panning & snapping',
          nodeKind: 'concept',
          bgColor: '#EDE9FE',
          borderColor: '#6D4AFF',
          textColor: '#1C1B22',
          borderStyle: 'solid',
          borderWidth: 1.5,
          shape: 'rounded',
          presentationOrder: 2,
        },
      },
      {
        id: 'mm-b2',
        type: 'studio',
        position: { x: 80, y: 380 },
        style: { width: 200, height: 68 },
        data: {
          label: 'Template Library',
          description: '10 domain diagram modules',
          nodeKind: 'concept',
          bgColor: '#EDE9FE',
          borderColor: '#6D4AFF',
          textColor: '#1C1B22',
          borderStyle: 'solid',
          borderWidth: 1.5,
          shape: 'rounded',
          presentationOrder: 3,
        },
      },
      {
        id: 'mm-b3',
        type: 'studio',
        position: { x: 720, y: 90 },
        style: { width: 200, height: 68 },
        data: {
          label: 'Export Portability',
          description: 'PNG, SVG, and JSON roundtrip',
          nodeKind: 'concept',
          bgColor: '#EDE9FE',
          borderColor: '#6D4AFF',
          textColor: '#1C1B22',
          borderStyle: 'solid',
          borderWidth: 1.5,
          shape: 'rounded',
          presentationOrder: 4,
        },
      },
      {
        id: 'mm-b4',
        type: 'studio',
        position: { x: 720, y: 380 },
        style: { width: 200, height: 68 },
        data: {
          label: 'Team Review Mode',
