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
