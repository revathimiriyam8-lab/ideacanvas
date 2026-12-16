import type { CanvasNodeKind, DiagramCategory } from '../types/ideacanvas';

export interface DiagramModuleSpec {
  id: DiagramCategory;
  name: string;
  shortName: string;
  description: string;
  useCase: string;
  defaultEdgeKind: 'bezier' | 'smoothstep' | 'step' | 'straight';
  palettePresets: Array<{
    label: string;
    nodeKind: CanvasNodeKind;
    bgColor: string;
    borderColor: string;
    textColor: string;
    shape?: 'rounded' | 'pill' | 'diamond' | 'rectangle' | 'sticky';
    defaultLabel: string;
    roleTitle?: string;
    department?: string;
    phase?: string;
    swotType?: 'strength' | 'weakness' | 'opportunity' | 'threat';
    sentiment?: 'positive' | 'neutral' | 'friction';
  }>;
}

export const DIAGRAM_MODULES: DiagramModuleSpec[] = [
  {
    id: 'mind-map',
    name: 'Mind Maps',
    shortName: 'Mind Map',
    description: 'Branching radial hierarchies for structuring research, books, and product strategy.',
    useCase: 'Curriculum planning, product ideation, and synthesis.',
    defaultEdgeKind: 'bezier',
    palettePresets: [
      {
        label: 'Central Topic',
        nodeKind: 'concept',
        bgColor: '#6D4AFF',
        borderColor: '#5B38E5',
        textColor: '#FFFFFF',
        shape: 'pill',
        defaultLabel: 'Core Theme',
      },
      {
        label: 'Primary Branch',
        nodeKind: 'concept',
        bgColor: '#EDE9FE',
        borderColor: '#6D4AFF',
        textColor: '#1C1B22',
        shape: 'rounded',
        defaultLabel: 'Branch Idea',
      },
      {
        label: 'Sub-Topic',
        nodeKind: 'concept',
        bgColor: '#FFFFFF',
        borderColor: '#D4D0E5',
        textColor: '#1C1B22',
        shape: 'rounded',
        defaultLabel: 'Supporting Detail',
      },
    ],
  },
  {
    id: 'flowchart',
    name: 'Flowcharts',
    shortName: 'Flowchart',
    description: 'Logic paths with terminal states, operational steps, and branching decision diamonds.',
    useCase: 'Application logic, onboarding paths, and QA triage.',
    defaultEdgeKind: 'smoothstep',
    palettePresets: [
      {
        label: 'Start / End',
        nodeKind: 'terminal',
        bgColor: '#1C1B22',
        borderColor: '#1C1B22',
        textColor: '#FFFFFF',
        shape: 'pill',
        defaultLabel: 'Start Flow',
      },
      {
        label: 'Action Step',
        nodeKind: 'process',
        bgColor: '#FFFFFF',
        borderColor: '#6D4AFF',
        textColor: '#1C1B22',
        shape: 'rectangle',
        defaultLabel: 'Execute Task',
      },
      {
        label: 'Decision Gate',
        nodeKind: 'decision',
        bgColor: '#F5F3FF',
        borderColor: '#6D4AFF',
        textColor: '#1C1B22',
        shape: 'diamond',
        defaultLabel: 'Condition Met?',
      },
    ],
  },
  {
    id: 'process',
    name: 'Process Diagrams',
    shortName: 'Process',
    description: 'Cross-functional workflows, handoff stages, and operational pipelines.',
    useCase: 'SOP documentation, sprint pipelines, and compliance.',
    defaultEdgeKind: 'smoothstep',
    palettePresets: [
      {
        label: 'Stage Container',
        nodeKind: 'group',
        bgColor: '#F5F3FF',
        borderColor: '#C4B5FD',
        textColor: '#1C1B22',
        shape: 'rectangle',
        defaultLabel: 'Phase Container',
      },
      {
        label: 'Process Step',
        nodeKind: 'process',
        bgColor: '#FFFFFF',
        borderColor: '#9E99B3',
        textColor: '#1C1B22',
        shape: 'rounded',
        defaultLabel: 'Review & Approve',
      },
      {
        label: 'Milestone Gate',
        nodeKind: 'terminal',
        bgColor: '#EDE9FE',
        borderColor: '#6D4AFF',
        textColor: '#3B28A8',
        shape: 'rounded',
        defaultLabel: 'Sign-off Complete',
      },
    ],
  },
  {
    id: 'org-chart',
    name: 'Organization Charts',
    shortName: 'Org Chart',
    description: 'Hierarchical team structures with role titles, departments, and reporting lines.',
