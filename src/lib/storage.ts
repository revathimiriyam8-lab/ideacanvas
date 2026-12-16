import type { Board, DiagramTemplate, Folder, UserProfile } from '../types/ideacanvas';

const DB_NAME = 'ideacanvas_studio_db';
const DB_VERSION = 1;

const STORES = {
  BOARDS: 'boards',
  FOLDERS: 'folders',
  TEMPLATES: 'templates',
  USERS: 'users',
} as const;

type StoreName = (typeof STORES)[keyof typeof STORES];

let dbPromise: Promise<IDBDatabase> | null = null;

function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      dbPromise = null;
      reject(new Error('IndexedDB is unavailable in this browser context.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORES.BOARDS)) {
        const boardStore = db.createObjectStore(STORES.BOARDS, { keyPath: 'id' });
        boardStore.createIndex('userId', 'userId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.FOLDERS)) {
        const folderStore = db.createObjectStore(STORES.FOLDERS, { keyPath: 'id' });
        folderStore.createIndex('userId', 'userId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.TEMPLATES)) {
        db.createObjectStore(STORES.TEMPLATES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.USERS)) {
        const userStore = db.createObjectStore(STORES.USERS, { keyPath: 'id' });
        userStore.createIndex('email', 'email', { unique: true });
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onclose = () => {
        dbPromise = null;
      };
      resolve(db);
    };
    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('Failed to open IndexedDB'));
    };
  });

  return dbPromise;
}

function lsRead<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(`ic_${key}`);
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    return [];
  }
}

function lsWrite<T>(key: string, items: T[]): void {
  try {
    localStorage.setItem(`ic_${key}`, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors in fallback mirror
  }
}

async function getAllFromStore<T>(storeName: StoreName): Promise<T[]> {
  try {
    const db = await openDatabase();
    return await new Promise<T[]>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as T[]) ?? []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return lsRead<T>(storeName);
  }
}

async function putInStore<T extends { id: string }>(storeName: StoreName, item: T): Promise<void> {
  // Always keep lightweight fallback mirror synced for resilience
  const current = lsRead<T>(storeName);
  const idx = current.findIndex((i) => i.id === item.id);
  if (idx >= 0) {
    current[idx] = item;
  } else {
    current.push(item);
  }
  lsWrite(storeName, current);

  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const req = store.put(item);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Already persisted to localStorage fallback
  }
}

async function deleteFromStore(storeName: StoreName, id: string): Promise<void> {
  const current = lsRead<{ id: string }>(storeName).filter((i) => i.id !== id);
  lsWrite(storeName, current);

  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Already removed from localStorage fallback
  }
}

export const storage = {
  // Users
  async getUsers(): Promise<UserProfile[]> {
    return getAllFromStore<UserProfile>(STORES.USERS);
  },
  async getUserByEmail(email: string): Promise<UserProfile | undefined> {
    const normalized = email.trim().toLowerCase();
    const users = await getAllFromStore<UserProfile>(STORES.USERS);
    return users.find((u) => u.email.toLowerCase() === normalized);
  },
  async getUserById(id: string): Promise<UserProfile | undefined> {
    const users = await getAllFromStore<UserProfile>(STORES.USERS);
    return users.find((u) => u.id === id);
  },
  async saveUser(user: UserProfile): Promise<void> {
    await putInStore(STORES.USERS, user);
  },

  // Boards
  async getBoardsForUser(userId: string): Promise<Board[]> {
    const all = await getAllFromStore<Board>(STORES.BOARDS);
    return all
      .filter((b) => b.userId === userId)
      .sort((a, b) => b.updatedAt - a.updatedAt);
  },
  async getBoardById(id: string): Promise<Board | undefined> {
    const all = await getAllFromStore<Board>(STORES.BOARDS);
    return all.find((b) => b.id === id);
  },
  async saveBoard(board: Board): Promise<void> {
    await putInStore(STORES.BOARDS, board);
  },
  async deleteBoardPermanently(id: string): Promise<void> {
    await deleteFromStore(STORES.BOARDS, id);
  },

  // Folders
  async getFoldersForUser(userId: string): Promise<Folder[]> {
    const all = await getAllFromStore<Folder>(STORES.FOLDERS);
    return all
      .filter((f) => f.userId === userId)
      .sort((a, b) => a.createdAt - b.createdAt);
  },
  async saveFolder(folder: Folder): Promise<void> {
    await putInStore(STORES.FOLDERS, folder);
  },
  async deleteFolder(id: string): Promise<void> {
    await deleteFromStore(STORES.FOLDERS, id);
  },

  // Custom Templates
  async getCustomTemplates(): Promise<DiagramTemplate[]> {
    const all = await getAllFromStore<DiagramTemplate>(STORES.TEMPLATES);
    return all.sort((a, b) => b.updatedAt - a.updatedAt);
  },
  async saveCustomTemplate(template: DiagramTemplate): Promise<void> {
    await putInStore(STORES.TEMPLATES, template);
  },
  async deleteCustomTemplate(id: string): Promise<void> {
    await deleteFromStore(STORES.TEMPLATES, id);
  },
};
