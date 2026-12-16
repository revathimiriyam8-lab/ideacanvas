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

