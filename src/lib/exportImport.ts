import { toPng } from 'html-to-image';
import type { Board, DiagramCategory, DiagramTemplate, Folder, UserProfile } from '../types/ideacanvas';

function sanitizeFileName(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'ideacanvas-board'
  );
}

function triggerDownload(blobOrDataUrl: string | Blob, filename: string): void {
  const link = document.createElement('a');
  let objectUrl: string | null = null;
  if (typeof blobOrDataUrl === 'string') {
    link.href = blobOrDataUrl;
  } else {
    objectUrl = URL.createObjectURL(blobOrDataUrl);
    link.href = objectUrl;
  }
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  if (objectUrl) {
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  }
}

export function exportBoardToJson(board: Board): void {
  const payload = {
    schema: 'ideacanvas.board.v1',
    exportedAt: new Date().toISOString(),
    board: {
      title: board.title,
      description: board.description,
      category: board.category,
      nodes: board.nodes,
      edges: board.edges,
      viewport: board.viewport,
      gridEnabled: board.gridEnabled,
      snapToGrid: board.snapToGrid,
      gridSize: board.gridSize,
      comments: board.comments,
      versions: board.versions,
    },
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  triggerDownload(blob, `${sanitizeFileName(board.title)}.ideacanvas.json`);
}

export function exportWorkspaceBackup(
  user: UserProfile,
  boards: Board[],
  folders: Folder[],
  customTemplates: DiagramTemplate[]
): void {
  const payload = {
    schema: 'ideacanvas.workspace-backup.v1',
    exportedAt: new Date().toISOString(),
    profile: {
      name: user.name,
      email: user.email,
      role: user.role,
      organization: user.organization,
    },
    folders,
    boards,
    customTemplates,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const datePart = new Date().toISOString().slice(0, 10);
  triggerDownload(blob, `ideacanvas-backup-${datePart}.json`);
}

export function parseWorkspaceBackup(
  rawText: string,
  userId: string
): { boards: Board[]; folders: Folder[]; customTemplates: DiagramTemplate[] } {
  const parsed = JSON.parse(rawText) as {
    schema?: string;
    boards?: Board[];
    folders?: Folder[];
    customTemplates?: DiagramTemplate[];
  };

  if (parsed.schema !== 'ideacanvas.workspace-backup.v1' || !Array.isArray(parsed.boards)) {
    throw new Error('Invalid workspace backup file. Expected an IdeaCanvas backup JSON.');
  }

  const now = Date.now();
  const folderIdMap = new Map<string, string>();

  const folders: Folder[] = (Array.isArray(parsed.folders) ? parsed.folders : []).map((f) => {
    const newId = `fld_${crypto.randomUUID().slice(0, 8)}`;
    folderIdMap.set(f.id, newId);
    return {
      ...f,
      id: newId,
      userId,
      createdAt: f.createdAt ?? now,
    };
  });

  const boards: Board[] = parsed.boards
    .filter((b) => Array.isArray(b.nodes) && Array.isArray(b.edges))
    .map((b) => ({
      ...b,
      id: `brd_${crypto.randomUUID().slice(0, 10)}`,
      userId,
      folderId: b.folderId ? folderIdMap.get(b.folderId) ?? null : null,
      comments: Array.isArray(b.comments) ? b.comments : [],
      versions: Array.isArray(b.versions) ? b.versions : [],
      updatedAt: b.updatedAt ?? now,
      createdAt: b.createdAt ?? now,
    }));

  const customTemplates: DiagramTemplate[] = (
    Array.isArray(parsed.customTemplates) ? parsed.customTemplates : []
  )
    .filter((t) => Array.isArray(t.nodes) && Array.isArray(t.edges))
    .map((t) => ({
      ...t,
      id: `ctpl_${crypto.randomUUID().slice(0, 8)}`,
      isCustom: true,
      userId,
      updatedAt: t.updatedAt ?? now,
      createdAt: t.createdAt ?? now,
    }));

  return { boards, folders, customTemplates };
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildVectorSvgFromBoard(board: Board): string {
  const nodes = board.nodes;
  const edges = board.edges;

  if (nodes.length === 0) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450"><rect width="800" height="450" fill="#FAFAFC"/><text x="400" y="225" text-anchor="middle" fill="#6E6B7D" font-family="sans-serif" font-size="16">${escapeXml(board.title)} (Empty Canvas)</text></svg>`;
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const nodeBoxes = new Map<string, { x: number; y: number; w: number; h: number }>();

  for (const node of nodes) {
    const w = Number(node.style?.width ?? node.measured?.width ?? 200);
    const h = Number(node.style?.height ?? node.measured?.height ?? 76);
    const x = node.position.x;
    const y = node.position.y;
    nodeBoxes.set(node.id, { x, y, w, h });
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x + w);
    maxY = Math.max(maxY, y + h);
  }

  const padding = 48;
  const vbX = minX - padding;
  const vbY = minY - padding;
  const vbW = Math.max(400, maxX - minX + padding * 2);
  const vbH = Math.max(300, maxY - minY + padding * 2);

  const sortedNodes = [...nodes].sort((a, b) => {
    const aGroup = a.data.nodeKind === 'group' ? 0 : 1;
    const bGroup = b.data.nodeKind === 'group' ? 0 : 1;
    return aGroup - bGroup;
  });

  const edgeSvg = edges
    .map((e) => {
      const src = nodeBoxes.get(e.source);
      const tgt = nodeBoxes.get(e.target);
      if (!src || !tgt) return '';
      const x1 = src.x + src.w / 2;
      const y1 = src.y + src.h / 2;
      const x2 = tgt.x + tgt.w / 2;
      const y2 = tgt.y + tgt.h / 2;
      const stroke = e.data?.strokeColor ?? '#6E6B7D';
      const dash = e.data?.dashed ? 'stroke-dasharray="6 4"' : '';
      const midX = (x1 + x2) / 2;
      const midY = (y1 + y2) / 2;
      const label = e.data?.label
        ? `<rect x="${midX - 42}" y="${midY - 11}" width="84" height="22" rx="6" fill="#FFFFFF" stroke="#E4E2EC"/><text x="${midX}" y="${midY + 4}" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#1C1B22">${escapeXml(e.data.label)}</text>`
        : '';
      return `<path d="M ${x1} ${y1} L ${x2} ${y2}" stroke="${escapeXml(stroke)}" stroke-width="2" fill="none" ${dash} marker-end="url(#ic-arrow)"/>${label}`;
    })
    .join('\n');

  const nodeSvg = sortedNodes
    .map((n) => {
      const box = nodeBoxes.get(n.id)!;
      const bg = n.data.bgColor ?? '#FFFFFF';
      const border = n.data.borderColor ?? '#D4D0E5';
      const text = n.data.textColor ?? '#1C1B22';
      const rx = n.data.shape === 'pill' ? box.h / 2 : n.data.shape === 'rectangle' ? 4 : 12;
      const dash = n.data.borderStyle === 'dashed' ? 'stroke-dasharray="6 4"' : '';
      const labelY = n.data.nodeKind === 'group' ? box.y + 24 : box.y + box.h / 2 + (n.data.description ? -4 : 4);
      const labelX = n.data.nodeKind === 'group' ? box.x + 16 : box.x + box.w / 2;
      const anchor = n.data.nodeKind === 'group' ? 'start' : 'middle';
      const desc =
        n.data.description && n.data.nodeKind !== 'group'
          ? `<text x="${box.x + box.w / 2}" y="${box.y + box.h / 2 + 16}" text-anchor="middle" font-family="sans-serif" font-size="11" opacity="0.78" fill="${escapeXml(text)}">${escapeXml(n.data.description.slice(0, 44))}</text>`
          : '';
      return `<g>
        <rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" rx="${rx}" fill="${escapeXml(bg)}" stroke="${escapeXml(border)}" stroke-width="${n.data.borderWidth ?? 1.5}" ${dash}/>
        <text x="${labelX}" y="${labelY}" text-anchor="${anchor}" font-family="sans-serif" font-weight="600" font-size="13" fill="${escapeXml(text)}">${escapeXml(n.data.label.slice(0, 42))}</text>
        ${desc}
      </g>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(vbW)}" height="${Math.round(vbH)}" viewBox="${Math.round(vbX)} ${Math.round(vbY)} ${Math.round(vbW)} ${Math.round(vbH)}">
  <defs>
    <marker id="ic-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#6E6B7D"/>
    </marker>
  </defs>
  <rect x="${vbX}" y="${vbY}" width="${vbW}" height="${vbH}" fill="#FAFAFC"/>
  ${edgeSvg}
  ${nodeSvg}
</svg>`;
}

export function exportBoardToSvg(board: Board): void {
  const svgString = buildVectorSvgFromBoard(board);
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  triggerDownload(blob, `${sanitizeFileName(board.title)}.svg`);
}

export async function exportBoardToPng(board: Board, canvasElement: HTMLElement | null): Promise<void> {
  if (canvasElement) {
    try {
      const dataUrl = await toPng(canvasElement, {
        backgroundColor: '#FAFAFC',
        pixelRatio: 2,
        filter: (node) => {
          if (!(node instanceof HTMLElement)) return true;
          return !node.classList.contains('react-flow__controls') && !node.classList.contains('react-flow__minimap');
        },
      });
      triggerDownload(dataUrl, `${sanitizeFileName(board.title)}.png`);
      return;
    } catch {
      // Fallback to SVG-to-Canvas rasterization
    }
  }

  const svg = buildVectorSvgFromBoard(board);
  const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  await new Promise<void>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width * 2;
      canvas.height = img.height * 2;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.scale(2, 2);
        ctx.drawImage(img, 0, 0);
        triggerDownload(canvas.toDataURL('image/png'), `${sanitizeFileName(board.title)}.png`);
      }
      URL.revokeObjectURL(url);
      resolve();
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to render PNG export.'));
    };
    img.src = url;
  });
}

const VALID_CATEGORIES = new Set<DiagramCategory>([
  'mind-map',
  'flowchart',
  'process',
  'org-chart',
  'concept-map',
  'user-journey',
  'decision-tree',
  'swot',
  'brainstorm',
  'timeline',
]);

export function parseImportedBoardJson(rawText: string, userId: string): Board {
  const parsed = JSON.parse(rawText) as {
    board?: Partial<Board>;
  } & Partial<Board>;

  const source: Partial<Board> = parsed.board ?? parsed;
  if (!Array.isArray(source.nodes) || !Array.isArray(source.edges)) {
    throw new Error('Invalid IdeaCanvas file: missing nodes or edges array.');
  }

  const now = Date.now();
  const category: DiagramCategory =
    source.category && VALID_CATEGORIES.has(source.category) ? source.category : 'mind-map';

  return {
    id: `brd_${crypto.randomUUID().slice(0, 10)}`,
    userId,
    title: `${(source.title || 'Imported Board').trim()}`,
    description: source.description || 'Imported from IdeaCanvas JSON file',
    category,
    folderId: null,
    isFavorite: false,
    isDeleted: false,
    deletedAt: null,
    nodes: source.nodes,
    edges: source.edges,
    viewport: source.viewport ?? { x: 40, y: 40, zoom: 0.9 },
    gridEnabled: source.gridEnabled ?? true,
    snapToGrid: source.snapToGrid ?? true,
    gridSize: source.gridSize ?? 16,
    comments: Array.isArray(source.comments) ? source.comments : [],
    versions:
      Array.isArray(source.versions) && source.versions.length > 0
        ? source.versions
        : [
            {
              id: `ver_${crypto.randomUUID().slice(0, 8)}`,
              label: 'Imported Snapshot',
              createdAt: now,
              authorName: 'File Import',
              nodes: source.nodes,
              edges: source.edges,
            },
          ],
    createdAt: now,
    updatedAt: now,
  };
}
