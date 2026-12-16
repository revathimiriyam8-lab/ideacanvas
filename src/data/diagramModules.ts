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
    useCase: 'Headcount planning, team directories, and restructuring.',
    defaultEdgeKind: 'step',
    palettePresets: [
      {
        label: 'Executive Lead',
        nodeKind: 'org-member',
        bgColor: '#1C1B22',
        borderColor: '#1C1B22',
        textColor: '#FFFFFF',
        shape: 'rounded',
        defaultLabel: 'Jordan Mercer',
        roleTitle: 'VP of Product',
        department: 'Executive',
      },
      {
        label: 'Department Lead',
        nodeKind: 'org-member',
        bgColor: '#F5F3FF',
        borderColor: '#6D4AFF',
        textColor: '#1C1B22',
        shape: 'rounded',
        defaultLabel: 'Priya Nair',
        roleTitle: 'Engineering Manager',
        department: 'Platform',
      },
      {
        label: 'Team Member',
        nodeKind: 'org-member',
        bgColor: '#FFFFFF',
        borderColor: '#D4D0E5',
        textColor: '#1C1B22',
        shape: 'rounded',
        defaultLabel: 'Lucas Chen',
        roleTitle: 'Senior Designer',
        department: 'Design Systems',
      },
    ],
  },
  {
    id: 'concept-map',
    name: 'Concept Maps',
    shortName: 'Concept Map',
    description: 'Relational knowledge graphs linking domain entities with explicit verb predicates.',
    useCase: 'Academic synthesis, domain modeling, and ontology mapping.',
    defaultEdgeKind: 'bezier',
    palettePresets: [
      {
        label: 'Domain Anchor',
        nodeKind: 'concept',
        bgColor: '#EDE9FE',
        borderColor: '#6D4AFF',
        textColor: '#1C1B22',
        shape: 'rounded',
        defaultLabel: 'Core Concept',
      },
      {
        label: 'Related Entity',
        nodeKind: 'concept',
        bgColor: '#FFFFFF',
        borderColor: '#6E6B7D',
        textColor: '#1C1B22',
        shape: 'rounded',
        defaultLabel: 'Linked Mechanism',
      },
      {
        label: 'Evidence Note',
        nodeKind: 'sticky',
        bgColor: '#FEF9C3',
        borderColor: '#EAB308',
        textColor: '#1C1B22',
        shape: 'sticky',
        defaultLabel: 'Key Observation',
      },
    ],
  },
  {
    id: 'user-journey',
    name: 'User Journey Maps',
    shortName: 'User Journey',
    description: 'End-to-end customer touchpoints tracking actions, sentiment, and friction points.',
    useCase: 'UX discovery, onboarding audits, and service design.',
    defaultEdgeKind: 'smoothstep',
    palettePresets: [
      {
        label: 'Positive Step',
        nodeKind: 'journey-stage',
        bgColor: '#ECFDF5',
        borderColor: '#10B981',
        textColor: '#1C1B22',
        shape: 'rounded',
        defaultLabel: 'Instant Workspace Setup',
        phase: 'Onboarding',
        sentiment: 'positive',
      },
      {
        label: 'Neutral Step',
        nodeKind: 'journey-stage',
        bgColor: '#FFFFFF',
        borderColor: '#9E99B3',
        textColor: '#1C1B22',
        shape: 'rounded',
        defaultLabel: 'Evaluates Templates',
        phase: 'Activation',
        sentiment: 'neutral',
      },
      {
        label: 'Friction Point',
        nodeKind: 'journey-stage',
        bgColor: '#FEF2F2',
        borderColor: '#EF4444',
        textColor: '#1C1B22',
        shape: 'rounded',
        defaultLabel: 'Unclear Export Format',
        phase: 'Delivery',
        sentiment: 'friction',
      },
    ],
  },
  {
    id: 'decision-tree',
    name: 'Decision Trees',
    shortName: 'Decision Tree',
    description: 'Structured probability and trade-off branches leading to clear actionable outcomes.',
    useCase: 'Architecture trade-offs, pricing options, and risk triage.',
    defaultEdgeKind: 'smoothstep',
    palettePresets: [
      {
        label: 'Decision Node',
        nodeKind: 'decision',
        bgColor: '#EDE9FE',
        borderColor: '#6D4AFF',
        textColor: '#1C1B22',
        shape: 'diamond',
        defaultLabel: 'Evaluate Option',
      },
      {
        label: 'Branch Path',
        nodeKind: 'process',
        bgColor: '#FFFFFF',
        borderColor: '#6E6B7D',
        textColor: '#1C1B22',
        shape: 'rounded',
        defaultLabel: 'Criteria Evaluation',
