"use client";

import type { MeowTapeBackupV1 } from "./db";

const CODE_PREFIX = "MEOWTAPE1:";

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function base64ToUtf8(base64: string): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeBackupCode(snapshot: MeowTapeBackupV1): string {
  return `${CODE_PREFIX}${utf8ToBase64(JSON.stringify(snapshot))}`;
}

export function parseBackupInput(raw: string): MeowTapeBackupV1 {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error("請先貼上備份碼或選擇 .json 備份檔");
  }

  let jsonText = trimmed;
  if (trimmed.toUpperCase().startsWith(CODE_PREFIX)) {
    const payload = trimmed.slice(CODE_PREFIX.length).replace(/\s+/g, "");
    try {
      jsonText = base64ToUtf8(payload);
    } catch {
      throw new Error("備份碼格式不完整，請確認是否有漏複製開頭或結尾");
    }
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error("無法解析備份內容，請確認貼上的是完整的備份碼或 .json 備份檔");
  }

  if (
    !parsed ||
    typeof parsed !== "object" ||
    (parsed as { app?: unknown }).app !== "meowtape" ||
    (parsed as { version?: unknown }).version !== 1
  ) {
    throw new Error("這不是有效的 MeowTape 備份檔案");
  }

  const obj = parsed as Partial<MeowTapeBackupV1>;
  return {
    app: "meowtape",
    version: 1,
    exportedAt:
      typeof obj.exportedAt === "string"
        ? obj.exportedAt
        : new Date().toISOString(),
    petState:
      obj.petState &&
      typeof obj.petState === "object" &&
      obj.petState.cats?.verdi &&
      obj.petState.cats?.porcini
        ? obj.petState
        : null,
    savedWords: Array.isArray(obj.savedWords) ? obj.savedWords : [],
    collections: Array.isArray(obj.collections) ? obj.collections : [],
    defaultCollectionDeleted: Boolean(obj.defaultCollectionDeleted),
    progress: Array.isArray(obj.progress) ? obj.progress : [],
    customLessons: Array.isArray(obj.customLessons) ? obj.customLessons : [],
    readNewsIds: Array.isArray(obj.readNewsIds) ? obj.readNewsIds : [],
    memorizedExprIds: Array.isArray(obj.memorizedExprIds)
      ? obj.memorizedExprIds
      : [],
    voiceAccent: obj.voiceAccent === "uk" ? "uk" : "us",
  };
}

export interface BackupSummary {
  ccCoins: number;
  totalCans: number;
  verdiAffection: number;
  porciniAffection: number;
  wordCount: number;
  collectionCount: number;
  customLessonCount: number;
  readNewsCount: number;
  memorizedExprCount: number;
  exportedAtLabel: string;
}

export function summarizeBackup(snapshot: MeowTapeBackupV1): BackupSummary {
  const pet = snapshot.petState;
  const totalCans = pet
    ? (pet.cans?.tuna ?? 0) + (pet.cans?.salmon ?? 0) + (pet.cans?.scallop ?? 0)
    : 0;

  let exportedAtLabel = "";
  try {
    const d = new Date(snapshot.exportedAt);
    if (!Number.isNaN(d.getTime())) {
      exportedAtLabel = new Intl.DateTimeFormat("zh-TW", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(d);
    }
  } catch {}

  return {
    ccCoins: pet?.ccCoins ?? 60,
    totalCans,
    verdiAffection: pet?.cats?.verdi?.affection ?? 0,
    porciniAffection: pet?.cats?.porcini?.affection ?? 0,
    wordCount: snapshot.savedWords.length,
    collectionCount: snapshot.collections.length,
    customLessonCount: snapshot.customLessons.length,
    readNewsCount: snapshot.readNewsIds.length,
    memorizedExprCount: snapshot.memorizedExprIds.length,
    exportedAtLabel,
  };
}

export function downloadBackupJson(snapshot: MeowTapeBackupV1): string {
  const now = new Date();
  const dateStamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(now.getDate()).padStart(2, "0")}`;
  const filename = `meowtape-backup-${dateStamp}.json`;
  const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}
