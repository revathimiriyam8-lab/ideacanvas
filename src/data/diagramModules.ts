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
