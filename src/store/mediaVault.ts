import { useEffect, useState } from 'react';
import type { AttachmentRef } from '../types/growth';
import { makeId } from '../utils/dates';

const DB_NAME = 'radaa_hq_media_v1';
const DB_VERSION = 1;
const STORE_NAME = 'media';
const MAX_FILE_BYTES = 25 * 1024 * 1024; // 25 MB safety limit per file

export interface StoredMediaRecord {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  width?: number;
  height?: number;
  category?: string;
  createdAt: string;
  blob: Blob;
}

export interface SerializedMediaEntry {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  width?: number;
  height?: number;
  category?: string;
  createdAt: string;
  dataUrl: string;
}

export interface MediaVaultStats {
  count: number;
  totalBytes: number;
}

const memoryFallbackStore = new Map<string, StoredMediaRecord>();
const objectUrlCache = new Map<string, string>();

let dbPromise: Promise<IDBDatabase | null> | null = null;

function notifyMediaChanged(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('radaa:media-changed'));
  }
}

function openMediaDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('createdAt', 'createdAt', { unique: false });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        dbPromise = null;
        resolve(null);
      };
      request.onblocked = () => resolve(null);
    } catch {
      dbPromise = null;
      resolve(null);
    }
  });

  return dbPromise;
}

async function optimizeImageIfNeeded(
  file: File
): Promise<{ blob: Blob; mimeType: string; width?: number; height?: number }> {
  const mime = file.type || 'application/octet-stream';
  const isRaster = mime === 'image/jpeg' || mime === 'image/png' || mime === 'image/webp';
  if (!isRaster || typeof document === 'undefined') {
    return { blob: file, mimeType: mime };
  }

  return new Promise((resolve) => {
    const tempUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const origW = img.naturalWidth || img.width;
      const origH = img.naturalHeight || img.height;
      URL.revokeObjectURL(tempUrl);

      const maxDim = 1600;
      const needsResize = origW > maxDim || origH > maxDim;
      const needsCompress = file.size > 450 * 1024;

      if (!needsResize && !needsCompress) {
        resolve({ blob: file, mimeType: mime, width: origW, height: origH });
        return;
      }

      const scale = needsResize ? Math.min(maxDim / origW, maxDim / origH, 1) : 1;
      const targetW = Math.max(1, Math.round(origW * scale));
      const targetH = Math.max(1, Math.round(origH * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({ blob: file, mimeType: mime, width: origW, height: origH });
        return;
      }
      ctx.drawImage(img, 0, 0, targetW, targetH);

      const outType = mime === 'image/png' ? 'image/webp' : mime === 'image/webp' ? 'image/webp' : 'image/jpeg';
      canvas.toBlob(
        (outBlob) => {
          if (outBlob && outBlob.size < file.size) {
            resolve({ blob: outBlob, mimeType: outType, width: targetW, height: targetH });
          } else {
            resolve({ blob: file, mimeType: mime, width: origW, height: origH });
          }
        },
        outType,
        0.84
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(tempUrl);
      resolve({ blob: file, mimeType: mime });
    };
    img.src = tempUrl;
  });
}

function guessMimeFromName(name: string): string {
  const lower = name.toLowerCase();
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.csv')) return 'text/csv';
  if (lower.endsWith('.txt') || lower.endsWith('.md')) return 'text/plain';
  if (lower.endsWith('.mp4')) return 'video/mp4';
  if (lower.endsWith('.mp3') || lower.endsWith('.m4a')) return 'audio/mpeg';
  return 'application/octet-stream';
}

export async function saveMediaFile(
  file: File,
  options?: { category?: string }
): Promise<{ ok: true; ref: AttachmentRef } | { ok: false; error: string }> {
  if (file.size > MAX_FILE_BYTES) {
    return { ok: false, error: `"${file.name}" exceeds the 25 MB per-file limit.` };
  }

  const normalizedMime = file.type || guessMimeFromName(file.name);
  const optimized = await optimizeImageIfNeeded(
    file.type ? file : new File([file], file.name, { type: normalizedMime })
  );

  const id = makeId('med');
  const createdAt = new Date().toISOString();
  const record: StoredMediaRecord = {
    id,
    name: file.name || `attachment-${id}`,
    mimeType: optimized.mimeType,
    size: optimized.blob.size,
    width: optimized.width,
    height: optimized.height,
    category: options?.category,
    createdAt,
    blob: optimized.blob,
  };

  memoryFallbackStore.set(id, record);
  const url = URL.createObjectURL(record.blob);
  objectUrlCache.set(id, url);

  const db = await openMediaDb();
  if (db) {
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      // Fallback remains populated in memoryFallbackStore
    }
  }

  notifyMediaChanged();

  return {
    ok: true,
    ref: {
      id: record.id,
      name: record.name,
      mimeType: record.mimeType,
      size: record.size,
      width: record.width,
      height: record.height,
      createdAt: record.createdAt,
    },
  };
}

export async function getMediaRecord(id: string): Promise<StoredMediaRecord | null> {
  const mem = memoryFallbackStore.get(id);
  if (mem) return mem;

  const db = await openMediaDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => {
        const rec = (req.result as StoredMediaRecord | undefined) ?? null;
        if (rec) memoryFallbackStore.set(rec.id, rec);
        resolve(rec);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function listAllMediaRecords(): Promise<StoredMediaRecord[]> {
  const db = await openMediaDb();
  if (!db) {
    return Array.from(memoryFallbackStore.values()).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        const list = ((req.result as StoredMediaRecord[] | undefined) ?? []).map((r) => {
          memoryFallbackStore.set(r.id, r);
          return r;
        });
        list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        resolve(list);
      };
      req.onerror = () =>
        resolve(
          Array.from(memoryFallbackStore.values()).sort((a, b) =>
            b.createdAt.localeCompare(a.createdAt)
          )
        );
    } catch {
      resolve(Array.from(memoryFallbackStore.values()));
    }
  });
}

export async function deleteMediaRecord(id: string): Promise<void> {
  memoryFallbackStore.delete(id);
  const cached = objectUrlCache.get(id);
  if (cached) {
    URL.revokeObjectURL(cached);
    objectUrlCache.delete(id);
  }

  const db = await openMediaDb();
  if (db) {
    try {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {
      // Ignore IndexedDB delete error
    }
  }
  notifyMediaChanged();
}

export async function getMediaVaultStats(): Promise<MediaVaultStats> {
  const all = await listAllMediaRecords();
  return {
    count: all.length,
    totalBytes: all.reduce((sum, item) => sum + (item.size || item.blob.size || 0), 0),
  };
}

export async function downloadMediaRecord(id: string, fallbackName?: string): Promise<boolean> {
  const rec = await getMediaRecord(id);
  if (!rec) return false;
  const url = URL.createObjectURL(rec.blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = rec.name || fallbackName || 'attachment';
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not encode media blob.'));
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const parts = dataUrl.split(',');
  if (parts.length < 2) return new Blob([]);
  const metaMatch = parts[0].match(/data:(.*?)(;base64)?$/i);
  const mime = metaMatch?.[1] || 'application/octet-stream';
  const isBase64 = Boolean(metaMatch?.[2]);
  if (!isBase64) {
    return new Blob([decodeURIComponent(parts[1])], { type: mime });
  }
  const binary = atob(parts[1]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export async function exportMediaAsEntries(): Promise<SerializedMediaEntry[]> {
  const all = await listAllMediaRecords();
  const entries: SerializedMediaEntry[] = [];
  for (const rec of all) {
    try {
      const dataUrl = await blobToDataUrl(rec.blob);
      entries.push({
        id: rec.id,
        name: rec.name,
        mimeType: rec.mimeType,
        size: rec.size,
        width: rec.width,
        height: rec.height,
        category: rec.category,
        createdAt: rec.createdAt,
        dataUrl,
      });
    } catch {
      // Skip unreadable entry
    }
  }
  return entries;
}

export async function importMediaFromEntries(entries: unknown): Promise<number> {
  if (!Array.isArray(entries)) return 0;
  let restored = 0;
  const db = await openMediaDb();

  for (const raw of entries) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Partial<SerializedMediaEntry>;
    if (typeof item.id !== 'string' || typeof item.dataUrl !== 'string' || !item.dataUrl.startsWith('data:')) {
      continue;
    }
    try {
      const blob = await dataUrlToBlob(item.dataUrl);
      const record: StoredMediaRecord = {
        id: item.id,
        name: typeof item.name === 'string' ? item.name : 'attachment',
        mimeType: typeof item.mimeType === 'string' ? item.mimeType : blob.type || 'application/octet-stream',
        size: typeof item.size === 'number' ? item.size : blob.size,
        width: typeof item.width === 'number' ? item.width : undefined,
        height: typeof item.height === 'number' ? item.height : undefined,
        category: typeof item.category === 'string' ? item.category : undefined,
        createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
        blob,
      };
      memoryFallbackStore.set(record.id, record);
      objectUrlCache.set(record.id, URL.createObjectURL(record.blob));
      if (db) {
        await new Promise<void>((resolve) => {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).put(record);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        });
      }
      restored += 1;
    } catch {
      // Skip malformed item
    }
  }

  if (restored > 0) notifyMediaChanged();
  return restored;
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function isImageMime(mimeType: string): boolean {
  return mimeType.startsWith('image/');
}

export function useMediaUrl(id?: string | null): string | null {
  const [url, setUrl] = useState<string | null>(() => (id ? objectUrlCache.get(id) ?? null : null));

  useEffect(() => {
    if (!id) {
      setUrl(null);
      return;
    }
    const existing = objectUrlCache.get(id);
    if (existing) {
      setUrl(existing);
      return;
    }
    let cancelled = false;
    getMediaRecord(id).then((rec) => {
      if (cancelled || !rec) return;
      let nextUrl = objectUrlCache.get(id);
      if (!nextUrl) {
        nextUrl = URL.createObjectURL(rec.blob);
        objectUrlCache.set(id, nextUrl);
      }
      setUrl(nextUrl);
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  return url;
}

export function useMediaVaultList(): {
  records: StoredMediaRecord[];
  stats: MediaVaultStats;
  loading: boolean;
} {
  const [records, setRecords] = useState<StoredMediaRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const refresh = () => {
      listAllMediaRecords().then((list) => {
        if (!cancelled) {
          setRecords(list);
          setLoading(false);
        }
      });
    };

    refresh();
    window.addEventListener('radaa:media-changed', refresh);
    return () => {
      cancelled = true;
      window.removeEventListener('radaa:media-changed', refresh);
    };
  }, []);

  const stats: MediaVaultStats = {
    count: records.length,
    totalBytes: records.reduce((sum, r) => sum + (r.size || r.blob.size || 0), 0),
  };

  return { records, stats, loading };
}
