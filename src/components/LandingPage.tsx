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
    q: 'Can I customize templates or create my own?',
    a: 'Yes. Every workspace includes a dedicated Template Editor where you can modify existing layouts or save any active board as a reusable custom template.',
  },
];

function MiniSchematic({ category }: { category: DiagramCategory }) {
  switch (category) {
    case 'mind-map':
      return (
        <svg viewBox="0 0 220 110" className="w-full h-28" aria-hidden="true">
          <path d="M110 55 C85 55, 75 28, 46 28" stroke="#A78BFA" strokeWidth="1.75" fill="none" />
          <path d="M110 55 C85 55, 75 82, 46 82" stroke="#A78BFA" strokeWidth="1.75" fill="none" />
          <path d="M110 55 C135 55, 145 28, 174 28" stroke="#A78BFA" strokeWidth="1.75" fill="none" />
          <path d="M110 55 C135 55, 145 82, 174 82" stroke="#A78BFA" strokeWidth="1.75" fill="none" />
          <rect x="78" y="42" width="64" height="26" rx="13" fill="#6D4AFF" />
          <rect x="14" y="18" width="44" height="20" rx="6" fill="#EDE9FE" stroke="#6D4AFF" strokeWidth="1.2" />
          <rect x="14" y="72" width="44" height="20" rx="6" fill="#FFFFFF" stroke="#D4D0E5" strokeWidth="1.2" />
          <rect x="162" y="18" width="44" height="20" rx="6" fill="#EDE9FE" stroke="#6D4AFF" strokeWidth="1.2" />
          <rect x="162" y="72" width="44" height="20" rx="6" fill="#FFFFFF" stroke="#D4D0E5" strokeWidth="1.2" />
        </svg>
      );
    case 'flowchart':
    case 'decision-tree':
      return (
        <svg viewBox="0 0 220 110" className="w-full h-28" aria-hidden="true">
          <path d="M110 26 L110 42" stroke="#6E6B7D" strokeWidth="1.5" />
          <path d="M88 60 L54 60 L54 78" stroke="#6E6B7D" strokeWidth="1.5" fill="none" />
          <path d="M132 60 L166 60 L166 78" stroke="#6E6B7D" strokeWidth="1.5" fill="none" />
          <rect x="82" y="8" width="56" height="18" rx="9" fill="#1C1B22" />
          <polygon points="110,40 136,60 110,80 84,60" fill="#F5F3FF" stroke="#6D4AFF" strokeWidth="1.5" />
          <rect x="26" y="78" width="56" height="20" rx="5" fill="#FFFFFF" stroke="#D4D0E5" strokeWidth="1.2" />
          <rect x="138" y="78" width="56" height="20" rx="5" fill="#EDE9FE" stroke="#6D4AFF" strokeWidth="1.2" />
        </svg>
      );
    case 'swot':
      return (
        <svg viewBox="0 0 220 110" className="w-full h-28" aria-hidden="true">
          <rect x="22" y="10" width="84" height="42" rx="6" fill="#ECFDF5" stroke="#6EE7B7" strokeWidth="1.2" />
          <rect x="114" y="10" width="84" height="42" rx="6" fill="#FFFBEB" stroke="#FCD34D" strokeWidth="1.2" />
          <rect x="22" y="58" width="84" height="42" rx="6" fill="#F5F3FF" stroke="#C4B5FD" strokeWidth="1.2" />
          <rect x="114" y="58" width="84" height="42" rx="6" fill="#FEF2F2" stroke="#FCA5A5" strokeWidth="1.2" />
          <rect x="30" y="24" width="52" height="12" rx="3" fill="#FFFFFF" />
          <rect x="122" y="24" width="52" height="12" rx="3" fill="#FFFFFF" />
          <rect x="30" y="72" width="52" height="12" rx="3" fill="#FFFFFF" />
          <rect x="122" y="72" width="52" height="12" rx="3" fill="#FFFFFF" />
        </svg>
      );
    case 'org-chart':
      return (
        <svg viewBox="0 0 220 110" className="w-full h-28" aria-hidden="true">
          <path d="M110 32 L110 50 M50 50 L170 50 M50 50 L50 68 M110 50 L110 68 M170 50 L170 68" stroke="#6E6B7D" strokeWidth="1.5" fill="none" />
          <rect x="82" y="12" width="56" height="22" rx="5" fill="#1C1B22" />
          <rect x="24" y="68" width="52" height="24" rx="5" fill="#EDE9FE" stroke="#6D4AFF" strokeWidth="1.2" />
          <rect x="84" y="68" width="52" height="24" rx="5" fill="#FFFFFF" stroke="#D4D0E5" strokeWidth="1.2" />
          <rect x="144" y="68" width="52" height="24" rx="5" fill="#FFFFFF" stroke="#D4D0E5" strokeWidth="1.2" />
        </svg>
      );
    case 'timeline':
      return (
        <svg viewBox="0 0 220 110" className="w-full h-28" aria-hidden="true">
          <line x1="20" y1="55" x2="200" y2="55" stroke="#6D4AFF" strokeWidth="2" />
          <circle cx="44" cy="55" r="5" fill="#6D4AFF" />
          <circle cx="110" cy="55" r="5" fill="#6D4AFF" />
          <circle cx="176" cy="55" r="5" fill="#1C1B22" />
          <rect x="20" y="20" width="48" height="24" rx="5" fill="#FFFFFF" stroke="#D4D0E5" strokeWidth="1.2" />
          <rect x="86" y="66" width="48" height="24" rx="5" fill="#EDE9FE" stroke="#6D4AFF" strokeWidth="1.2" />
          <rect x="152" y="20" width="48" height="24" rx="5" fill="#1C1B22" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 220 110" className="w-full h-28" aria-hidden="true">
          <rect x="16" y="18" width="54" height="72" rx="6" fill="#F5F3FF" stroke="#C4B5FD" strokeDasharray="4 3" />
          <rect x="84" y="18" width="54" height="72" rx="6" fill="#F8F7FC" stroke="#D4D0E5" strokeDasharray="4 3" />
          <rect x="152" y="18" width="54" height="72" rx="6" fill="#F5F3FF" stroke="#C4B5FD" strokeDasharray="4 3" />
          <rect x="23" y="34" width="40" height="18" rx="4" fill="#FFFFFF" stroke="#6D4AFF" strokeWidth="1.2" />
          <rect x="91" y="54" width="40" height="18" rx="4" fill="#EDE9FE" stroke="#6D4AFF" strokeWidth="1.2" />
          <rect x="159" y="34" width="40" height="18" rx="4" fill="#1C1B22" />
        </svg>
      );
  }
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onNavigateLogin,
  onNavigateRegister,
  onQuickDemoLogin,
  onSelectTemplateIntent,
  isAuthenticated,
  onOpenDashboard,
}) => {
  const [demoMode, setDemoMode] = useState<DemoMode>('mind-map');
  const [activePulseStep, setActivePulseStep] = useState<number>(0);
  const [selectedDemoNode, setSelectedDemoNode] = useState<string>('Central Concept');
  const [audience, setAudience] = useState<AudienceKey>('teams');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActivePulseStep((prev) => (prev + 1) % 4);
    }, 1600);
    return () => window.clearInterval(timer);
  }, []);

  const handleDemoClick = async () => {
    setDemoError(null);
    setDemoLoading(true);
    try {
      await onQuickDemoLogin();
    } catch (err) {
      setDemoError(err instanceof Error ? err.message : 'Could not launch demo workspace.');
    } finally {
      setDemoLoading(false);
    }
  };

  const activeAudience = AUDIENCE_CONTENT[audience];

  return (
    <div className="min-h-screen bg-[#FAFAFC] text-[#1C1B22]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#FAFAFC]/92 backdrop-blur-md border-b border-[#E4E2EC]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-[#1C1B22] whitespace-nowrap shrink-0"
          >
            IdeaCanvas
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#4A4858]">
            <a
              href="#features"
              className="hover:text-[#1C1B22] transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#templates"
              className="hover:text-[#1C1B22] transition-colors whitespace-nowrap shrink-0"
            >
              Templates
            </a>
            <a
              href="#use-cases"
              className="hover:text-[#1C1B22] transition-colors whitespace-nowrap shrink-0"
            >
              Use Cases
            </a>
            <a
              href="#faq"
              className="hover:text-[#1C1B22] transition-colors whitespace-nowrap shrink-0"
            >
              FAQ
            </a>
            {!isAuthenticated && (
              <button
                type="button"
                onClick={onNavigateLogin}
                className="hover:text-[#6D4AFF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Log In
              </button>
            )}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={isAuthenticated ? onOpenDashboard : onNavigateRegister}
              className="px-4 py-2 text-sm font-medium text-white bg-[#6D4AFF] hover:bg-[#5B38E5] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isAuthenticated ? 'Open Studio' : 'Get Started'}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 rounded-lg border border-[#E4E2EC] text-[#1C1B22] hover:bg-[#F5F3FF] cursor-pointer"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E4E2EC] bg-white px-6 py-4 space-y-3">
            <div className="flex flex-col space-y-2 text-sm font-medium text-[#4A4858]">
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 hover:text-[#1C1B22]"
              >
                Features
              </a>
              <a
                href="#templates"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 hover:text-[#1C1B22]"
              >
                Templates
              </a>
              <a
                href="#use-cases"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 hover:text-[#1C1B22]"
              >
                Use Cases
              </a>
              <a
                href="#faq"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 hover:text-[#1C1B22]"
              >
                FAQ
              </a>
            </div>
            {!isAuthenticated && (
              <div className="pt-2 border-t border-[#E4E2EC] flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onNavigateLogin();
                  }}
                  className="flex-1 py-2 text-xs font-medium text-[#1C1B22] border border-[#E4E2EC] rounded-lg cursor-pointer"
                >
                  Log In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onNavigateRegister();
                  }}
                  className="flex-1 py-2 text-xs font-medium text-white bg-[#6D4AFF] rounded-lg cursor-pointer"
                >
                  Get Started
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-6 pt-14 pb-20 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-center">
              <p className="text-xs font-medium tracking-wide text-[#6D4AFF] mb-4">
                Visual Thinking Studio · Local-First Architecture
              </p>
              <h1
                className="font-display font-bold tracking-tight text-[#1C1B22] leading-[1.08] mb-6"
                style={{ fontSize: 'clamp(2.25rem, 3.6vw, 3.35rem)', textWrap: 'balance' }}
              >
                Think Visually. Connect Ideas. Build Better Concepts.
              </h1>
              <p className="text-base text-[#4A4858] leading-relaxed mb-8 max-w-xl">
                IdeaCanvas combines an infinite pannable canvas, ten domain-specific diagramming
                modules, local version history, and presentation walkthroughs in one quiet lavender
                and graphite workspace.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={isAuthenticated ? onOpenDashboard : onNavigateRegister}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#6D4AFF] hover:bg-[#5B38E5] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{isAuthenticated ? 'Enter Workspace' : 'Get Started Free'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleDemoClick}
                  disabled={demoLoading}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#1C1B22] bg-white border border-[#E4E2EC] hover:border-[#6D4AFF] hover:bg-[#F5F3FF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{demoLoading ? 'Preparing Studio...' : 'Launch Demo Workspace'}</span>
                </button>
              </div>

              {demoError && (
                <div
                  role="alert"
                  className="mt-4 px-3.5 py-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]"
                >
                  {demoError}
                </div>
              )}

              <div className="mt-8 pt-6 border-t border-[#E4E2EC] flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#6E6B7D]">
                <span>10 Diagram Modules</span>
                <span aria-hidden="true">·</span>
                <span>IndexedDB Persistence</span>
                <span aria-hidden="true">·</span>
                <span>PNG, SVG & JSON Export</span>
              </div>
            </div>

            {/* Interactive Animated Diagram Demonstration */}
            <div className="lg:col-span-7 flex flex-col bg-white border border-[#E4E2EC] rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-[#E4E2EC] bg-[#F8F7FC] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1 p-1 bg-[#EDE9FE]/70 rounded-lg">
                  {(
                    [
                      { id: 'mind-map', label: 'Mind Map' },
                      { id: 'flowchart', label: 'Flowchart' },
                      { id: 'swot', label: 'SWOT Matrix' },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => {
                        setDemoMode(mode.id);
                        setSelectedDemoNode(
                          mode.id === 'mind-map'
                            ? 'Product Concept'
                            : mode.id === 'flowchart'
                              ? 'Validate Input'
                              : 'Strengths Quadrant'
                        );
                      }}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        demoMode === mode.id
                          ? 'bg-white text-[#1C1B22] shadow-xs'
                          : 'text-[#4A4858] hover:text-[#1C1B22]'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
                <span className="text-xs text-[#6E6B7D] font-mono-tabular">
                  Selected: {selectedDemoNode}
                </span>
              </div>

              <div
                className="relative flex-1 min-h-[340px] p-4 flex items-center justify-center"
                style={{
                  backgroundImage: 'radial-gradient(#D4D0E5 1px, transparent 1px)',
                  backgroundSize: '20px 20px',
                }}
              >
                {demoMode === 'mind-map' && (
                  <svg viewBox="0 0 600 320" className="w-full max-w-[580px] h-auto">
                    <defs>
                      <marker
                        id="hero-arrow"
                        viewBox="0 0 10 10"
                        refX="8"
                        refY="5"
                        markerWidth="5"
                        markerHeight="5"
                        orient="auto"
                      >
                        <path d="M0 1 L10 5 L0 9 z" fill="#6D4AFF" />
                      </marker>
                    </defs>
                    {[
                      { d: 'M300 160 C235 160, 210 75, 165 75', idx: 0 },
                      { d: 'M300 160 C235 160, 210 245, 165 245', idx: 1 },
                      { d: 'M300 160 C365 160, 390 75, 435 75', idx: 2 },
                      { d: 'M300 160 C365 160, 390 245, 435 245', idx: 3 },
                    ].map((path) => {
                      const active = activePulseStep === path.idx;
                      return (
                        <g key={path.idx}>
                          <path
                            d={path.d}
                            fill="none"
                            stroke={active ? '#6D4AFF' : '#C4B5FD'}
                            strokeWidth={active ? 2.5 : 1.75}
                            strokeDasharray={active ? '6 4' : undefined}
                            markerEnd="url(#hero-arrow)"
                            className="transition-all duration-300"
                          />
                        </g>
                      );
                    })}

                    <g
                      className="cursor-pointer"
                      onClick={() => setSelectedDemoNode('Product Concept')}
                    >
                      <rect
                        x="220"
                        y="132"
                        width="160"
                        height="56"
                        rx="28"
                        fill="#6D4AFF"
                        stroke="#5B38E5"
                        strokeWidth="2"
                      />
                      <text
                        x="300"
                        y="165"
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="13"
                        fontWeight="600"
                      >
                        Product Concept
                      </text>
                    </g>

                    {[
                      { x: 25, y: 48, title: 'User Research', sub: '14 interviews', idx: 0 },
                      { x: 25, y: 218, title: 'Canvas Engine', sub: 'Snap & Resize', idx: 1 },
                      { x: 435, y: 48, title: 'System Flows', sub: 'Logic gates', idx: 2 },
                      { x: 435, y: 218, title: 'Vector Export', sub: 'PNG · SVG · JSON', idx: 3 },
                    ].map((node) => {
                      const active = activePulseStep === node.idx;
                      return (
                        <g
                          key={node.title}
                          className="cursor-pointer"
                          onClick={() => setSelectedDemoNode(node.title)}
                        >
                          <rect
                            x={node.x}
                            y={node.y}
                            width="142"
                            height="54"
                            rx="10"
                            fill={active ? '#F5F3FF' : '#FFFFFF'}
                            stroke={active ? '#6D4AFF' : '#D4D0E5'}
                            strokeWidth={active ? 2 : 1.5}
                            className="transition-all duration-300"
                          />
                          <text
                            x={node.x + 71}
                            y={node.y + 24}
                            textAnchor="middle"
                            fill="#1C1B22"
                            fontSize="12.5"
                            fontWeight="600"
                          >
                            {node.title}
                          </text>
                          <text
                            x={node.x + 71}
                            y={node.y + 41}
                            textAnchor="middle"
                            fill="#6E6B7D"
                            fontSize="10.5"
                          >
                            {node.sub}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                )}

                {demoMode === 'flowchart' && (
                  <svg viewBox="0 0 600 320" className="w-full max-w-[580px] h-auto">
                    <path
                      d="M300 62 L300 100"
                      stroke={activePulseStep === 0 ? '#6D4AFF' : '#9E99B3'}
                      strokeWidth="2"
                      fill="none"
                    />
                    <path
                      d="M238 145 L145 145 L145 210"
                      stroke={activePulseStep === 1 ? '#6D4AFF' : '#9E99B3'}
                      strokeWidth="2"
                      fill="none"
                    />
                    <path
                      d="M362 145 L455 145 L455 210"
                      stroke={activePulseStep === 2 ? '#6D4AFF' : '#9E99B3'}
                      strokeWidth="2"
                      fill="none"
                    />
                    <path
                      d="M145 266 L145 288 L455 288 L455 266"
                      stroke={activePulseStep === 3 ? '#6D4AFF' : '#D4D0E5'}
                      strokeDasharray="5 4"
                      strokeWidth="1.75"
                      fill="none"
                    />

                    <g
                      className="cursor-pointer"
                      onClick={() => setSelectedDemoNode('Start Request')}
                    >
                      <rect x="225" y="18" width="150" height="44" rx="22" fill="#1C1B22" />
                      <text
                        x="300"
                        y="45"
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="12.5"
                        fontWeight="600"
                      >
                        Start Request
                      </text>
                    </g>

                    <g
                      className="cursor-pointer"
                      onClick={() => setSelectedDemoNode('Validate Input')}
                    >
                      <polygon
                        points="300,100 365,145 300,190 235,145"
                        fill={activePulseStep === 0 ? '#EDE9FE' : '#F5F3FF'}
                        stroke="#6D4AFF"
                        strokeWidth="2"
                      />
                      <text
                        x="300"
                        y="149"
                        textAnchor="middle"
                        fill="#1C1B22"
                        fontSize="12"
                        fontWeight="600"
                      >
                        Valid Schema?
                      </text>
                    </g>

                    <g
                      className="cursor-pointer"
                      onClick={() => setSelectedDemoNode('Prompt Correction')}
                    >
                      <rect
                        x="65"
                        y="210"
                        width="160"
                        height="56"
                        rx="8"
                        fill={activePulseStep === 1 ? '#FEF2F2' : '#FFFFFF'}
                        stroke={activePulseStep === 1 ? '#EF4444' : '#D4D0E5'}
                        strokeWidth="1.75"
                      />
                      <text
                        x="145"
                        y="242"
                        textAnchor="middle"
                        fill="#1C1B22"
                        fontSize="12.5"
                        fontWeight="600"
                      >
                        Prompt Correction
                      </text>
                    </g>

                    <g
                      className="cursor-pointer"
                      onClick={() => setSelectedDemoNode('Commit to IndexedDB')}
                    >
                      <rect
                        x="375"
                        y="210"
                        width="160"
                        height="56"
                        rx="8"
                        fill={activePulseStep === 2 ? '#EDE9FE' : '#FFFFFF'}
                        stroke="#6D4AFF"
                        strokeWidth="1.75"
                      />
                      <text
                        x="455"
                        y="242"
                        textAnchor="middle"
                        fill="#1C1B22"
                        fontSize="12.5"
                        fontWeight="600"
                      >
                        Commit to IndexedDB
                      </text>
                    </g>
                  </svg>
                )}

                {demoMode === 'swot' && (
                  <div className="grid grid-cols-2 gap-3 w-full max-w-[540px]">
                    {[
                      {
                        title: 'Strengths',
                        item: 'Infinite pan/zoom canvas with local speed',
                        bg: 'bg-[#ECFDF5]',
                        border: 'border-[#6EE7B7]',
                        idx: 0,
                      },
                      {
                        title: 'Weaknesses',
                        item: 'Browser-scoped storage requires JSON export',
                        bg: 'bg-[#FFFBEB]',
                        border: 'border-[#FCD34D]',
                        idx: 1,
                      },
                      {
                        title: 'Opportunities',
                        item: 'Offline-first teams in regulated industries',
                        bg: 'bg-[#F5F3FF]',
                        border: 'border-[#C4B5FD]',
                        idx: 2,
                      },
                      {
                        title: 'Threats',
                        item: 'Legacy suites with heavy subscription lock-in',
                        bg: 'bg-[#FEF2F2]',
                        border: 'border-[#FCA5A5]',
                        idx: 3,
                      },
                    ].map((q) => (
                      <button
                        key={q.title}
                        type="button"
                        onClick={() => setSelectedDemoNode(`${q.title} Quadrant`)}
                        className={`text-left p-4 rounded-lg border transition-transform duration-200 cursor-pointer ${q.bg} ${q.border} ${
                          activePulseStep === q.idx ? 'ring-2 ring-[#6D4AFF]' : ''
                        }`}
                      >
                        <div className="text-xs font-semibold text-[#1C1B22] mb-2">{q.title}</div>
                        <div className="bg-white border border-[#E4E2EC] rounded-md p-2.5 text-xs text-[#4A4858]">
                          {q.item}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Features Asymmetric Bento Grid */}
        <section id="features" className="border-t border-[#E4E2EC] bg-white py-20">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl mb-12">
              <h2
                className="font-display text-3xl font-bold tracking-tight text-[#1C1B22] mb-3"
                style={{ textWrap: 'balance' }}
              >
                Built for serious visual modeling, from first sketch to final walkthrough
              </h2>
              <p className="text-[#4A4858] text-base">
                Every control on the canvas is tactile, keyboard-accessible, and backed by instant
                local persistence.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2 p-7 rounded-xl border border-[#E4E2EC] bg-[#FAFAFC]">
                <div className="flex items-center gap-3 text-sm font-semibold text-[#6D4AFF] mb-3">
                  <LayoutGrid className="w-4 h-4" />
                  <span>01. Infinite Canvas Engine</span>
                </div>
                <h3 className="font-display text-xl font-semibold text-[#1C1B22] mb-2">
                  Precision grid snapping, multi-select, resizing, and rich node blocks
                </h3>
                <p className="text-sm text-[#4A4858] leading-relaxed mb-5">
                  Drag and drop concepts, decision diamonds, sticky notes, image attachments, and
                  grouped containers. Edit text inline, customize colors and border styles, align
                  multi-selected nodes, and step backward or forward with full Undo/Redo history.
                </p>
                <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#6E6B7D]">
                  <span>Pan & Zoom Viewport</span>
                  <span aria-hidden="true">·</span>
                  <span>Snap-to-Grid Guides</span>
                  <span aria-hidden="true">·</span>
                  <span>Directional Arrows & Labels</span>
                  <span aria-hidden="true">·</span>
                  <span>Image Attachments</span>
                </div>
              </div>

              <div className="p-7 rounded-xl border border-[#E4E2EC] bg-[#F5F3FF]/50">
                <div className="flex items-center gap-3 text-sm font-semibold text-[#6D4AFF] mb-3">
                  <GitBranch className="w-4 h-4" />
                  <span>02. Ten Diagram Modules</span>
                </div>
                <h3 className="font-display text-xl font-semibold text-[#1C1B22] mb-2">
                  Domain presets for every thinking style
                </h3>
                <p className="text-sm text-[#4A4858] leading-relaxed">
                  Switch smoothly between Mind Maps, Flowcharts, Org Charts, SWOT matrices, User
                  Journeys, and Timelines with tailored node palettes.
                </p>
              </div>

              <div className="p-7 rounded-xl border border-[#E4E2EC] bg-white">
                <div className="flex items-center gap-3 text-sm font-semibold text-[#6D4AFF] mb-3">
                  <MonitorPlay className="w-4 h-4" />
                  <span>03. Presentation Mode</span>
                </div>
                <h3 className="font-display text-xl font-semibold text-[#1C1B22] mb-2">
                  Node-by-node slide walkthroughs
                </h3>
                <p className="text-sm text-[#4A4858] leading-relaxed">
                  Turn any dense diagram into an interactive guided presentation that smoothly pans
                  and zooms the camera to each numbered step.
                </p>
              </div>

              <div className="p-7 rounded-xl border border-[#E4E2EC] bg-white">
                <div className="flex items-center gap-3 text-sm font-semibold text-[#6D4AFF] mb-3">
                  <History className="w-4 h-4" />
                  <span>04. Version Snapshots & Notes</span>
                </div>
                <h3 className="font-display text-xl font-semibold text-[#1C1B22] mb-2">
                  Checkpoint and restore anytime
                </h3>
                <p className="text-sm text-[#4A4858] leading-relaxed">
                  Save named version snapshots in IndexedDB, restore prior states in one click, and
                  attach node-anchored review comments.
                </p>
              </div>

              <div className="p-7 rounded-xl border border-[#E4E2EC] bg-white">
                <div className="flex items-center gap-3 text-sm font-semibold text-[#6D4AFF] mb-3">
                  <FileCode2 className="w-4 h-4" />
                  <span>05. PNG, SVG & JSON Portability</span>
                </div>
                <h3 className="font-display text-xl font-semibold text-[#1C1B22] mb-2">
                  Zero-lock-in exports and file import
                </h3>
                <p className="text-sm text-[#4A4858] leading-relaxed">
                  Export crisp vector SVG diagrams, high-DPI PNG images, or portable JSON bundles
                  that re-import into any workspace.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Template Previews — All 10 Diagram Modules */}
        <section id="templates" className="border-t border-[#E4E2EC] bg-[#FAFAFC] py-20">
          <div className="max-w-7xl mx-auto px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <h2
                  className="font-display text-3xl font-bold tracking-tight text-[#1C1B22] mb-2"
                  style={{ textWrap: 'balance' }}
                >
                  Ten specialized diagramming modules ready to edit
                </h2>
                <p className="text-sm text-[#4A4858]">
                  Click any template below to open it inside your authenticated IdeaCanvas studio.
                </p>
              </div>
              <div className="text-xs text-[#6E6B7D] font-mono-tabular">
                10 Interactive Templates
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
              {DIAGRAM_MODULES.map((mod) => {
                const tpl = BUILT_IN_TEMPLATES.find((t) => t.category === mod.id);
                return (
                  <div
                    key={mod.id}
                    className="group bg-white border border-[#E4E2EC] hover:border-[#6D4AFF] rounded-xl p-4 flex flex-col justify-between transition-colors"
                  >
                    <div>
                      <div className="bg-[#FAFAFC] border border-[#E4E2EC] rounded-lg mb-3 overflow-hidden">
                        <MiniSchematic category={mod.id} />
                      </div>
                      <h3 className="font-display text-sm font-semibold text-[#1C1B22] mb-1">
                        {mod.name}
                      </h3>
                      <p className="text-xs text-[#6E6B7D] leading-relaxed mb-4">
                        {mod.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => tpl && onSelectTemplateIntent(tpl.id)}
                      className="w-full py-2 px-3 text-xs font-medium text-[#1C1B22] bg-[#F5F3FF] hover:bg-[#6D4AFF] hover:text-white rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Use {mod.shortName}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Audience Benefits */}
        <section id="use-cases" className="border-t border-[#E4E2EC] bg-white py-20">
          <div className="max-w-7xl mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-5">
                <h2
                  className="font-display text-3xl font-bold tracking-tight text-[#1C1B22] mb-4"
                  style={{ textWrap: 'balance' }}
                >
                  Designed for how students, teams, developers, and professionals think
                </h2>
                <p className="text-sm text-[#4A4858] leading-relaxed mb-6">
                  Select a discipline to inspect how IdeaCanvas structures daily visual work.
                </p>

                <div className="flex flex-wrap gap-2">
                  {(Object.keys(AUDIENCE_CONTENT) as AudienceKey[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setAudience(key)}
                      className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        audience === key
                          ? 'bg-[#1C1B22] text-white'
                          : 'bg-[#F5F3FF] text-[#4A4858] hover:text-[#1C1B22]'
                      }`}
                    >
                      {AUDIENCE_CONTENT[key].label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-7 bg-[#FAFAFC] border border-[#E4E2EC] rounded-xl p-7">
                <div className="flex items-center gap-2 text-xs text-[#6D4AFF] font-medium mb-2">
                  <Layers className="w-4 h-4" />
                  <span>{activeAudience.recommendedModules}</span>
                </div>
                <h3 className="font-display text-2xl font-semibold text-[#1C1B22] mb-3">
                  {activeAudience.headline}
                </h3>
                <p className="text-sm text-[#4A4858] leading-relaxed mb-6">
                  {activeAudience.summary}
                </p>
                <ul className="space-y-3 border-t border-[#E4E2EC] pt-5">
                  {activeAudience.workflows.map((item, idx) => (
                    <li key={item} className="flex items-start gap-3 text-sm text-[#1C1B22]">
                      <span className="font-mono-tabular text-xs font-semibold text-[#6D4AFF] mt-0.5">
                        0{idx + 1}.
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section id="faq" className="border-t border-[#E4E2EC] bg-[#FAFAFC] py-20">
          <div className="max-w-4xl mx-auto px-6">
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#1C1B22] mb-8">
              Frequently Asked Questions
            </h2>
            <div className="divide-y divide-[#E4E2EC] border border-[#E4E2EC] bg-white rounded-xl overflow-hidden">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#FAFAFC] transition-colors cursor-pointer"
                    >
                      <span className="font-display text-sm font-semibold text-[#1C1B22]">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#6E6B7D] shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-6 pb-5 text-sm text-[#4A4858] leading-relaxed">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-8 p-4 rounded-xl border border-[#E4E2EC] bg-white flex items-start gap-3 text-xs text-[#4A4858]">
              <ShieldAlert className="w-4 h-4 text-[#6D4AFF] shrink-0 mt-0.5" />
              <p>
                <strong>Local Demo Authentication Notice:</strong> IdeaCanvas runs entirely in your
                browser using IndexedDB and LocalStorage with zero external API keys or servers.
                Local accounts are designed for studio prototyping and offline workflows, not
                production enterprise security.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#E4E2EC] bg-white py-10">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <span className="font-display font-bold text-[#1C1B22]">IdeaCanvas</span>
            <span className="text-xs text-[#6E6B7D]">Visual Thinking Studio</span>
          </div>
          <div className="flex items-center gap-6 text-xs text-[#4A4858]">
            <a href="#features" className="hover:text-[#1C1B22]">
              Features
            </a>
            <a href="#templates" className="hover:text-[#1C1B22]">
              Templates
            </a>
            <a href="#use-cases" className="hover:text-[#1C1B22]">
              Use Cases
            </a>
            <button
              type="button"
              onClick={onNavigateLogin}
              className="hover:text-[#6D4AFF] cursor-pointer"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={onNavigateRegister}
              className="hover:text-[#6D4AFF] cursor-pointer"
            >
              Create Account
            </button>
          </div>
          <p className="text-xs text-[#6E6B7D]">Local-First Studio · 2026</p>
        </div>
      </footer>
    </div>
  );
};
