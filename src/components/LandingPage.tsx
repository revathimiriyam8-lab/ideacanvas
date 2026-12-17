import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  FileCode2,
  GitBranch,
  History,
  Layers,
  LayoutGrid,
  Menu,
  MonitorPlay,
  ShieldAlert,
  X,
} from 'lucide-react';
import { DIAGRAM_MODULES } from '../data/diagramModules';
import { BUILT_IN_TEMPLATES } from '../data/templates';
import type { DiagramCategory } from '../types/ideacanvas';

interface LandingPageProps {
  onNavigateLogin: () => void;
  onNavigateRegister: () => void;
  onQuickDemoLogin: () => Promise<void>;
  onSelectTemplateIntent: (templateId: string) => void;
  isAuthenticated: boolean;
  onOpenDashboard: () => void;
}

type DemoMode = 'mind-map' | 'flowchart' | 'swot';
type AudienceKey = 'students' | 'teams' | 'developers' | 'professionals';

const AUDIENCE_CONTENT: Record<
  AudienceKey,
  {
    label: string;
    headline: string;
    summary: string;
    workflows: string[];
    recommendedModules: string;
  }
> = {
  students: {
    label: 'Students',
    headline: 'Turn dense lectures and research papers into visual memory maps',
    summary:
      'Organize thesis arguments, compare historical timelines, and map biological or technical concepts without fighting rigid word processors.',
    workflows: [
      'Synthesize textbook chapters into color-coded Mind Maps and Concept Maps',
      'Track semester milestones and exam study schedules on Timeline Diagrams',
      'Export crisp PNG and SVG graphics directly into lab reports and slide decks',
    ],
    recommendedModules: 'Mind Maps · Concept Maps · Timeline Diagrams',
  },
  teams: {
    label: 'Teams',
    headline: 'Run structured workshops, user journeys, and quarterly planning in one studio',
    summary:
      'Move seamlessly from sticky-note brainstorming to decision trees and presentation walkthroughs with local version snapshots.',
    workflows: [
      'Cluster sprint ideas with dot-voting counters on Brainstorming Boards',
      'Audit onboarding friction across stages on User Journey Maps',
      'Step through nodes sequentially in full-screen Presentation Mode',
    ],
    recommendedModules: 'Brainstorming Boards · User Journey Maps · SWOT Analysis',
  },
  developers: {
    label: 'Developers',
    headline: 'Document system flows, state machines, and architecture trade-offs fast',
    summary:
      'Snap clean orthogonal connectors onto an infinite grid, attach JSON schemas or screenshots, and export portable vector SVG files.',
    workflows: [
      'Model authentication gates, API branches, and error paths in Flowcharts',
      'Evaluate infrastructure trade-offs with branching Decision Trees',
      'Keep sensitive architecture diagrams 100% local in browser IndexedDB',
    ],
    recommendedModules: 'Flowcharts · Decision Trees · Process Diagrams',
  },
  professionals: {
    label: 'Professionals',
    headline: 'Present clear operational roadmaps and org structures to stakeholders',
    summary:
      'Standardize SOPs, map reporting hierarchies, and maintain auditable board revision snapshots with zero external vendor lock-in.',
    workflows: [
      'Build executive Organization Charts with role titles and department tags',
      'Evaluate market positioning in structured 2x2 SWOT Analysis matrices',
      'Capture timestamped version snapshots before every stakeholder review',
    ],
    recommendedModules: 'Organization Charts · Process Diagrams · SWOT Analysis',
  },
};

const FAQ_ITEMS = [
  {
    q: 'Where are my boards, comments, and templates stored?',
    a: 'All boards, folders, version snapshots, comments, and custom templates are stored locally in your browser using IndexedDB and LocalStorage. Nothing is transmitted to external servers or third-party AI APIs.',
  },
  {
    q: 'Is local authentication suitable for enterprise production security?',
    a: 'No. IdeaCanvas uses local browser-based demo authentication and session storage so visitors can test protected routes and multi-user profiles offline. It is clearly marked as non-production security.',
  },
  {
    q: 'What file formats can I export and re-import?',
    a: 'You can export any board to high-resolution PNG, standalone vector SVG, or portable .ideacanvas.json files. JSON files can be imported back into any workspace with all nodes, styles, and comments intact.',
  },
  {
