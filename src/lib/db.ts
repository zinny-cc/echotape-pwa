"use client";

import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type {
  CollectionTone,
  Lesson,
  PetGameState,
  PracticeProgress,
  SavedWord,
  VocabCollection,
} from "./types";

export const DEFAULT_COLLECTION_ID = "default";

export const DEFAULT_COLLECTION: VocabCollection = {
  id: DEFAULT_COLLECTION_ID,
  name: "預設單字盒",
  tone: "sage",
  createdAt: 0,
};

interface EchoTapeDB extends DBSchema {
  savedWords: {
    key: string;
    value: SavedWord;
    indexes: { "by-savedAt": number };
  };
  progress: {
    key: string;
    value: PracticeProgress;
    indexes: { "by-lessonId": string; "by-lastPracticedAt": number };
  };
  customLessons: {
    key: string;
    value: Lesson;
  };
  collections: {
    key: string;
    value: VocabCollection;
    indexes: { "by-createdAt": number };
  };
}

const DB_NAME = "echotape-studio-db";
const DB_VERSION = 2;

const PET_STORAGE_KEY = "echotape_pet_state_v1";
const LS_WORDS_KEY = "meowtape_saved_words_v1";
const LS_COLLECTIONS_KEY = "meowtape_collections_v1";
const LS_DEFAULT_COL_DELETED_KEY = "meowtape_default_col_deleted_v1";
const LS_PROGRESS_KEY = "meowtape_progress_v1";
const LS_CUSTOM_KEY = "meowtape_custom_lessons_v1";

function isDefaultCollectionDeleted(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(LS_DEFAULT_COL_DELETED_KEY) === "1";
  } catch {
    return false;
  }
}

function setDefaultCollectionDeleted(deleted: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (deleted) {
      window.localStorage.setItem(LS_DEFAULT_COL_DELETED_KEY, "1");
    } else {
      window.localStorage.removeItem(LS_DEFAULT_COL_DELETED_KEY);
    }
  } catch {}
}

let dbPromise: Promise<IDBPDatabase<EchoTapeDB> | null> | null = null;
let memoryPetState: PetGameState | null = null;

function readLs<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLs<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors
  }
}

function ensureStores(db: IDBPDatabase<EchoTapeDB>) {
  if (!db.objectStoreNames.contains("savedWords")) {
    const wordStore = db.createObjectStore("savedWords", { keyPath: "id" });
    wordStore.createIndex("by-savedAt", "savedAt");
  }
  if (!db.objectStoreNames.contains("progress")) {
    const progressStore = db.createObjectStore("progress", { keyPath: "id" });
    progressStore.createIndex("by-lessonId", "lessonId");
    progressStore.createIndex("by-lastPracticedAt", "lastPracticedAt");
  }
  if (!db.objectStoreNames.contains("customLessons")) {
    db.createObjectStore("customLessons", { keyPath: "id" });
  }
  if (!db.objectStoreNames.contains("collections")) {
    const colStore = db.createObjectStore("collections", { keyPath: "id" });
    colStore.createIndex("by-createdAt", "createdAt");
  }
}

/**
 * Opens IndexedDB with a strict 700ms timeout and VersionError fallback so an
 * older tab holding an IndexedDB lock can NEVER freeze /vocab or word saving.
 * Returns null if IndexedDB is blocked or unavailable, seamlessly falling back to localStorage.
 */
function getDb(): Promise<IDBPDatabase<EchoTapeDB> | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (!dbPromise) {
    const openAttempt = openDB<EchoTapeDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        ensureStores(db);
      },
      blocking(_currentVersion, _blockedVersion, event) {
        (event.target as IDBDatabase | null)?.close();
        dbPromise = null;
      },
    }).catch(async (err) => {
      if (err && (err.name === "VersionError" || String(err).includes("VersionError"))) {
        return openDB<EchoTapeDB>(DB_NAME, undefined, {
          blocking(_currentVersion, _blockedVersion, event) {
            (event.target as IDBDatabase | null)?.close();
            dbPromise = null;
          },
        }).catch(() => null);
      }
      return null;
    });

    const timeout = new Promise<null>((resolve) =>
      window.setTimeout(() => resolve(null), 700)
    );

    dbPromise = Promise.race([openAttempt, timeout]);
  }
  return dbPromise;
}

// ============================ COLLECTIONS ============================

function sortCollections(cols: VocabCollection[]): VocabCollection[] {
  return [...cols].sort((a, b) => {
    const aHas = typeof a.order === "number" && Number.isFinite(a.order);
    const bHas = typeof b.order === "number" && Number.isFinite(b.order);
    if (aHas && bHas && a.order !== b.order) {
      return a.order! - b.order!;
    }
    if (aHas !== bHas) {
      return aHas ? -1 : 1;
    }
    if (a.id === DEFAULT_COLLECTION_ID && b.id !== DEFAULT_COLLECTION_ID) return -1;
    if (b.id === DEFAULT_COLLECTION_ID && a.id !== DEFAULT_COLLECTION_ID) return 1;
    return a.createdAt - b.createdAt;
  });
}

export async function getAllCollections(): Promise<VocabCollection[]> {
  const lsCols = readLs<VocabCollection[]>(LS_COLLECTIONS_KEY, []);
  const db = await getDb();
  let storedCols: VocabCollection[] = lsCols;
  if (db) {
    try {
      const idbCols = await db.getAllFromIndex("collections", "by-createdAt");
      const map = new Map<string, VocabCollection>();
      // Prefer localStorage copy when both exist so recent synchronous updates/reorders win
      for (const c of idbCols) map.set(c.id, c);
      for (const c of lsCols) map.set(c.id, c);
      storedCols = Array.from(map.values());
      writeLs(LS_COLLECTIONS_KEY, storedCols);
    } catch {}
  }

  const filtered = storedCols.filter((c) => c.id !== DEFAULT_COLLECTION_ID);
  if (isDefaultCollectionDeleted()) {
    return sortCollections(filtered);
  }

  const savedDefault = storedCols.find((c) => c.id === DEFAULT_COLLECTION_ID);
  const defaultCol: VocabCollection = savedDefault
    ? { ...DEFAULT_COLLECTION, ...savedDefault, id: DEFAULT_COLLECTION_ID }
    : { ...DEFAULT_COLLECTION, emoji: "📚" };
  return sortCollections([defaultCol, ...filtered]);
}

export async function reorderCollections(
  orderedIds: string[]
): Promise<VocabCollection[]> {
  const current = await getAllCollections();
  const byId = new Map<string, VocabCollection>(current.map((c) => [c.id, c]));
  const nextList: VocabCollection[] = [];
  const seen = new Set<string>();

  for (const id of orderedIds) {
    const item = byId.get(id);
    if (item && !seen.has(id)) {
      seen.add(id);
      nextList.push({ ...item, order: nextList.length });
    }
  }
  for (const item of current) {
    if (!seen.has(item.id)) {
      nextList.push({ ...item, order: nextList.length });
    }
  }

  writeLs(LS_COLLECTIONS_KEY, nextList);

  const db = await getDb();
  if (db) {
    try {
      const tx = db.transaction("collections", "readwrite");
      for (const col of nextList) {
        await tx.objectStore("collections").put(col);
      }
      await tx.done;
    } catch {}
  }

  return nextList;
}

export async function createCollection(
  name: string,
  tone: CollectionTone = "terracotta",
  emoji?: string
): Promise<VocabCollection> {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error("Collection name cannot be empty");
  }
  const existing = await getAllCollections();
  const hasManualOrder = existing.some(
    (c) => typeof c.order === "number" && Number.isFinite(c.order)
  );
  const maxOrder = existing.reduce(
    (max, c) =>
      typeof c.order === "number" && Number.isFinite(c.order)
        ? Math.max(max, c.order)
        : max,
    -1
  );
  const col: VocabCollection = {
    id: `col-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: trimmed,
    tone,
    emoji: emoji || "📌",
    order: hasManualOrder ? maxOrder + 1 : undefined,
    createdAt: Date.now(),
  };

  const lsCols = readLs<VocabCollection[]>(LS_COLLECTIONS_KEY, []);
  writeLs(LS_COLLECTIONS_KEY, [...lsCols.filter((c) => c.id !== col.id), col]);

  const db = await getDb();
  if (db) {
    try {
      await db.put("collections", col);
    } catch {}
  }
  return col;
}

export async function updateCollection(
  collectionId: string,
  patch: Partial<Pick<VocabCollection, "name" | "tone" | "emoji">>
): Promise<VocabCollection | null> {
  const all = await getAllCollections();
  const existing = all.find((c) => c.id === collectionId);
  if (!existing) return null;
  const updated: VocabCollection = {
    ...existing,
    ...patch,
    name: patch.name?.trim() || existing.name,
  };

  const lsCols = readLs<VocabCollection[]>(LS_COLLECTIONS_KEY, []);
  writeLs(LS_COLLECTIONS_KEY, [
    ...lsCols.filter((c) => c.id !== updated.id),
    updated,
  ]);

  const db = await getDb();
  if (db) {
    try {
      await db.put("collections", updated);
    } catch {}
  }
  return updated;
}

export async function deleteCollection(collectionId: string): Promise<void> {
  if (collectionId === DEFAULT_COLLECTION_ID) {
    setDefaultCollectionDeleted(true);
  }

  const lsCols = readLs<VocabCollection[]>(LS_COLLECTIONS_KEY, []);
  writeLs(
    LS_COLLECTIONS_KEY,
    lsCols.filter((c) => c.id !== collectionId)
  );
  // Keep all words safely preserved in "全部" (unassigned collectionId: "")
  const lsWords = readLs<SavedWord[]>(LS_WORDS_KEY, []);
  writeLs(
    LS_WORDS_KEY,
    lsWords.map((w) => {
      const wCol = w.collectionId ?? (isDefaultCollectionDeleted() ? "" : DEFAULT_COLLECTION_ID);
      return wCol === collectionId ? { ...w, collectionId: "" } : w;
    })
  );

  const db = await getDb();
  if (db) {
    try {
      const allWords = await db.getAll("savedWords");
      const tx = db.transaction(["savedWords", "collections"], "readwrite");
      for (const w of allWords) {
        const wCol = w.collectionId ?? (isDefaultCollectionDeleted() ? "" : DEFAULT_COLLECTION_ID);
        if (wCol === collectionId) {
          await tx.objectStore("savedWords").put({
            ...w,
            collectionId: "",
          });
        }
      }
      await tx.objectStore("collections").delete(collectionId);
      await tx.done;
    } catch {}
  }
}

// ============================ SAVED WORDS ============================

export async function getAllSavedWords(): Promise<SavedWord[]> {
  const lsWords = readLs<SavedWord[]>(LS_WORDS_KEY, []);
  const db = await getDb();
  let combined = lsWords;
  if (db) {
    try {
      const idbWords = await db.getAllFromIndex("savedWords", "by-savedAt");
      const map = new Map<string, SavedWord>();
      for (const w of idbWords) map.set(w.id.toLowerCase(), w);
      for (const w of lsWords) map.set(w.id.toLowerCase(), w);
      combined = Array.from(map.values()).sort((a, b) => a.savedAt - b.savedAt);
      writeLs(LS_WORDS_KEY, combined);
    } catch {}
  }
  const defaultDeleted = isDefaultCollectionDeleted();
  return combined
    .map((w) => ({
      ...w,
      collectionId:
        w.collectionId === undefined
          ? defaultDeleted
            ? ""
            : DEFAULT_COLLECTION_ID
          : defaultDeleted && w.collectionId === DEFAULT_COLLECTION_ID
          ? ""
          : w.collectionId,
    }))
    .sort((a, b) => b.savedAt - a.savedAt);
}

export async function saveWord(word: SavedWord): Promise<void> {
  const defaultDeleted = isDefaultCollectionDeleted();
  const normalized: SavedWord = {
    ...word,
    id: word.id.toLowerCase(),
    collectionId:
      word.collectionId !== undefined
        ? defaultDeleted && word.collectionId === DEFAULT_COLLECTION_ID
          ? ""
          : word.collectionId
        : defaultDeleted
        ? ""
        : DEFAULT_COLLECTION_ID,
  };
  const lsWords = readLs<SavedWord[]>(LS_WORDS_KEY, []);
  writeLs(LS_WORDS_KEY, [
    ...lsWords.filter((w) => w.id.toLowerCase() !== normalized.id),
    normalized,
  ]);

  const db = await getDb();
  if (db) {
    try {
      await db.put("savedWords", normalized);
    } catch {}
  }
}

export async function moveWordToCollection(
  wordId: string,
  collectionId: string
): Promise<SavedWord | null> {
  const key = wordId.toLowerCase();
  const all = await getAllSavedWords();
  const existing = all.find((w) => w.id.toLowerCase() === key);
  if (!existing) return null;
  const updated: SavedWord = { ...existing, collectionId };
  await saveWord(updated);
  return updated;
}

export async function deleteSavedWord(id: string): Promise<void> {
  const key = id.toLowerCase();
  const lsWords = readLs<SavedWord[]>(LS_WORDS_KEY, []);
  writeLs(
    LS_WORDS_KEY,
    lsWords.filter((w) => w.id.toLowerCase() !== key)
  );

  const db = await getDb();
  if (db) {
    try {
      await db.delete("savedWords", key);
    } catch {}
  }
}

export async function toggleWordMastered(id: string): Promise<SavedWord | null> {
  const key = id.toLowerCase();
  const all = await getAllSavedWords();
  const existing = all.find((w) => w.id.toLowerCase() === key);
  if (!existing) return null;
  const updated: SavedWord = { ...existing, mastered: !existing.mastered };
  await saveWord(updated);
  return updated;
}

export async function setWordMastered(
  id: string,
  mastered: boolean
): Promise<SavedWord | null> {
  const key = id.toLowerCase();
  const all = await getAllSavedWords();
  const existing = all.find((w) => w.id.toLowerCase() === key);
  if (!existing) return null;
  if (Boolean(existing.mastered) === mastered) return existing;
  const updated: SavedWord = { ...existing, mastered };
  await saveWord(updated);
  return updated;
}

export async function recordWordQuizResult(
  id: string,
  correct: boolean
): Promise<SavedWord | null> {
  const key = id.toLowerCase();
  const all = await getAllSavedWords();
  const existing = all.find((w) => w.id.toLowerCase() === key);
  if (!existing) return null;
  const updated: SavedWord = {
    ...existing,
    mastered: correct ? true : false,
    quizCount: (existing.quizCount ?? 0) + 1,
    wrongCount: (existing.wrongCount ?? 0) + (correct ? 0 : 1),
    lastQuizzedAt: Date.now(),
    lastResult: correct ? "correct" : "wrong",
  };
  await saveWord(updated);
  return updated;
}

export async function setWordsMasteredBatch(
  ids: string[],
  mastered: boolean
): Promise<SavedWord[]> {
  const targetKeys = new Set(ids.map((id) => id.toLowerCase()));
  if (targetKeys.size === 0) return getAllSavedWords();
  const all = await getAllSavedWords();
  for (const w of all) {
    if (targetKeys.has(w.id.toLowerCase()) && Boolean(w.mastered) !== mastered) {
      await saveWord({ ...w, mastered });
    }
  }
  return getAllSavedWords();
}

// ============================ PROGRESS ============================

export async function recordPracticeAttempt(
  lessonId: string,
  segmentId: string,
  score: number
): Promise<PracticeProgress> {
  const key = `${lessonId}:${segmentId}`;
  const all = await getAllProgress();
  const existing = all.find((p) => p.id === key);
  const next: PracticeProgress = {
    id: key,
    lessonId,
    segmentId,
    bestScore: existing ? Math.max(existing.bestScore, score) : score,
    attempts: (existing?.attempts ?? 0) + 1,
    lastPracticedAt: Date.now(),
  };

  writeLs(LS_PROGRESS_KEY, [...all.filter((p) => p.id !== key), next]);

  const db = await getDb();
  if (db) {
    try {
      await db.put("progress", next);
    } catch {}
  }
  return next;
}

export async function getLessonProgress(lessonId: string): Promise<PracticeProgress[]> {
  const all = await getAllProgress();
  return all.filter((p) => p.lessonId === lessonId);
}

export async function getAllProgress(): Promise<PracticeProgress[]> {
  const lsProg = readLs<PracticeProgress[]>(LS_PROGRESS_KEY, []);
  const db = await getDb();
  if (db) {
    try {
      const idbProg = await db.getAll("progress");
      const map = new Map<string, PracticeProgress>();
      for (const p of idbProg) map.set(p.id, p);
      for (const p of lsProg) map.set(p.id, p);
      const merged = Array.from(map.values());
      writeLs(LS_PROGRESS_KEY, merged);
      return merged;
    } catch {}
  }
  return lsProg;
}

// ============================ CUSTOM LESSONS ============================

export async function getCustomLessons(): Promise<Lesson[]> {
  const lsLessons = readLs<Lesson[]>(LS_CUSTOM_KEY, []);
  const db = await getDb();
  if (db) {
    try {
      const idbLessons = await db.getAll("customLessons");
      const map = new Map<string, Lesson>();
      for (const l of idbLessons) map.set(l.id, l);
      for (const l of lsLessons) map.set(l.id, l);
      const merged = Array.from(map.values());
      writeLs(LS_CUSTOM_KEY, merged);
      return merged;
    } catch {}
  }
  return lsLessons;
}

export async function getCustomLessonById(id: string): Promise<Lesson | undefined> {
  const all = await getCustomLessons();
  return all.find((l) => l.id === id);
}

export async function saveCustomLesson(lesson: Lesson): Promise<void> {
  const all = readLs<Lesson[]>(LS_CUSTOM_KEY, []);
  writeLs(LS_CUSTOM_KEY, [...all.filter((l) => l.id !== lesson.id), lesson]);
  const db = await getDb();
  if (db) {
    try {
      await db.put("customLessons", lesson);
    } catch {}
  }
}

export async function deleteCustomLesson(id: string): Promise<void> {
  const all = readLs<Lesson[]>(LS_CUSTOM_KEY, []);
  writeLs(
    LS_CUSTOM_KEY,
    all.filter((l) => l.id !== id)
  );
  const db = await getDb();
  if (db) {
    try {
      await db.delete("customLessons", id);
    } catch {}
  }
}

// ============================ PET STATE ============================

export async function getStoredPetState(): Promise<PetGameState | undefined> {
  if (typeof window === "undefined") return undefined;
  try {
    const raw = window.localStorage.getItem(PET_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PetGameState;
      if (parsed && parsed.cats?.verdi && parsed.cats?.porcini && parsed.daily) {
        memoryPetState = parsed;
        return parsed;
      }
    }
  } catch {
    // Fall back to in-memory state if storage is restricted
  }
  return memoryPetState ?? undefined;
}

export async function saveStoredPetState(state: PetGameState): Promise<void> {
  memoryPetState = state;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PET_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Keep in-memory state even if storage quota is restricted
  }
}

// ============================ FULL BACKUP / RESTORE ============================

const LS_READ_NEWS_KEY = "meowtape_read_news_v1";
const LS_MEMORIZED_EXPR_KEY = "meowtape_memorized_expr_v1";
const LS_ACCENT_KEY = "echotape_voice_accent";

export interface MeowTapeBackupV1 {
  app: "meowtape";
  version: 1;
  exportedAt: string;
  petState: PetGameState | null;
  savedWords: SavedWord[];
  collections: VocabCollection[];
  defaultCollectionDeleted: boolean;
  progress: PracticeProgress[];
  customLessons: Lesson[];
  readNewsIds: string[];
  memorizedExprIds: string[];
  voiceAccent: "us" | "uk";
}

export async function exportBackupSnapshot(): Promise<MeowTapeBackupV1> {
  const [petState, savedWords, collections, progress, customLessons] =
    await Promise.all([
      getStoredPetState(),
      getAllSavedWords(),
      getAllCollections(),
      getAllProgress(),
      getCustomLessons(),
    ]);

  const readNewsIds = readLs<string[]>(LS_READ_NEWS_KEY, []);
  const memorizedExprIds = readLs<string[]>(LS_MEMORIZED_EXPR_KEY, []);
  let voiceAccent: "us" | "uk" = "us";
  if (typeof window !== "undefined") {
    try {
      voiceAccent =
        window.localStorage.getItem(LS_ACCENT_KEY) === "uk" ? "uk" : "us";
    } catch {}
  }

  return {
    app: "meowtape",
    version: 1,
    exportedAt: new Date().toISOString(),
    petState: petState ?? null,
    savedWords,
    collections,
    defaultCollectionDeleted: isDefaultCollectionDeleted(),
    progress,
    customLessons,
    readNewsIds: Array.isArray(readNewsIds) ? readNewsIds : [],
    memorizedExprIds: Array.isArray(memorizedExprIds) ? memorizedExprIds : [],
    voiceAccent,
  };
}

export async function restoreBackupSnapshot(
  snapshot: MeowTapeBackupV1
): Promise<void> {
  if (typeof window === "undefined") return;

  const words = Array.isArray(snapshot.savedWords) ? snapshot.savedWords : [];
  const collections = Array.isArray(snapshot.collections)
    ? snapshot.collections
    : [];
  const progress = Array.isArray(snapshot.progress) ? snapshot.progress : [];
  const customLessons = Array.isArray(snapshot.customLessons)
    ? snapshot.customLessons
    : [];
  const readNewsIds = Array.isArray(snapshot.readNewsIds)
    ? snapshot.readNewsIds
    : [];
  const memorizedExprIds = Array.isArray(snapshot.memorizedExprIds)
    ? snapshot.memorizedExprIds
    : [];

  setDefaultCollectionDeleted(Boolean(snapshot.defaultCollectionDeleted));

  // Sync localStorage mirrors
  writeLs(LS_WORDS_KEY, words);
  writeLs(LS_COLLECTIONS_KEY, collections);
  writeLs(LS_PROGRESS_KEY, progress);
  writeLs(LS_CUSTOM_KEY, customLessons);
  writeLs(LS_READ_NEWS_KEY, readNewsIds);
  writeLs(LS_MEMORIZED_EXPR_KEY, memorizedExprIds);

  try {
    window.localStorage.setItem(
      LS_ACCENT_KEY,
      snapshot.voiceAccent === "uk" ? "uk" : "us"
    );
  } catch {}

  if (snapshot.petState) {
    await saveStoredPetState(snapshot.petState);
  }

  // Replace IndexedDB stores atomically so no stale records linger
  const db = await getDb();
  if (db) {
    try {
      const tx = db.transaction(
        ["savedWords", "collections", "progress", "customLessons"],
        "readwrite"
      );
      await tx.objectStore("savedWords").clear();
      for (const w of words) {
        if (w && typeof w.id === "string") {
          await tx.objectStore("savedWords").put({
            ...w,
            id: w.id.toLowerCase(),
          });
        }
      }

      await tx.objectStore("collections").clear();
      for (const c of collections) {
        if (c && typeof c.id === "string") {
          await tx.objectStore("collections").put(c);
        }
      }

      await tx.objectStore("progress").clear();
      for (const p of progress) {
        if (p && typeof p.id === "string") {
          await tx.objectStore("progress").put(p);
        }
      }

      await tx.objectStore("customLessons").clear();
      for (const l of customLessons) {
        if (l && typeof l.id === "string") {
          await tx.objectStore("customLessons").put(l);
        }
      }

      await tx.done;
    } catch {
      // localStorage mirrors already restored above
    }
  }
}
