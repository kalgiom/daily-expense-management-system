/**
 * ════════════════════════════════════════════════════════════════
 *  لایه انتزاع ذخیره‌سازی فایل (Storage Abstraction)
 * ════════════════════════════════════════════════════════════════
 *
 *  پشتیبانی از دو روش ذخیره‌سازی:
 *  - local: ذخیره در پوشه uploads/ (مناسب برای توسعه محلی)
 *  - supabase: ذخیره در Supabase Storage (مناسب برای تولید)
 *
 *  تنظیم با متغیر محیطی STORAGE_PROVIDER
 */

import { writeFile, mkdir, unlink, readFile } from "fs/promises";
import path from "path";

export type StorageProvider = "local" | "supabase";

export interface StorageResult {
  success: true;
  filePath: string;
}

export interface StorageError {
  success: false;
  error: string;
}

export type StorageOutcome = StorageResult | StorageError;

function getProvider(): StorageProvider {
  const provider = process.env.STORAGE_PROVIDER || "local";
  if (provider !== "local" && provider !== "supabase") {
    return "local";
  }
  return provider;
}

/* ═══════════════════ مسیر‌سازی ═══════════════════ */

export const UPLOADS_DIR = "uploads";

export function buildAttachmentRelativePath(
  yearMonth: string,
  storedName: string
): string {
  return `${UPLOADS_DIR}/${yearMonth}/${storedName}`;
}

/* ═══════════════════ پیاده‌سازی Local Storage ═══════════════════ */

function getUploadsAbsoluteDir(): string {
  return path.join(process.cwd(), UPLOADS_DIR);
}

function resolveLocalAbsolutePath(filePath: string): string {
  const normalized = filePath.replace(/\\/g, "/");
  const segments = normalized.split("/").filter(Boolean);

  if (segments.length !== 3 || segments[0] !== UPLOADS_DIR) {
    throw new Error("Invalid attachment file path");
  }

  const [, yearMonth, storedName] = segments;

  if (!/^\d{4}-\d{2}$/.test(yearMonth)) {
    throw new Error("Invalid attachment file path: bad yearMonth");
  }

  if (storedName.includes("..") || storedName.includes("/") || storedName.includes("\\")) {
    throw new Error("Invalid attachment file path: bad storedName");
  }

  return path.join(getUploadsAbsoluteDir(), yearMonth, storedName);
}

/* ═══════════════════ رابط عمومی ذخیره‌سازی ═══════════════════ */

/**
 * ذخیره فایل پیوست.
 * @param buffer بافر فایل
 * @param relativePath مسیر نسبی (خروجی buildAttachmentRelativePath)
 * @returns نتیجه عملیات
 */
export async function storeFile(
  buffer: Buffer,
  relativePath: string
): Promise<StorageOutcome> {
  const provider = getProvider();

  if (provider === "supabase") {
    return storeFileSupabase(buffer, relativePath);
  }

  return storeFileLocal(buffer, relativePath);
}

/**
 * خواندن فایل پیوست.
 * @param relativePath مسیر نسبی
 * @returns بافر فایل
 */
export async function retrieveFile(relativePath: string): Promise<Buffer> {
  const provider = getProvider();

  if (provider === "supabase") {
    return retrieveFileSupabase(relativePath);
  }

  return retrieveFileLocal(relativePath);
}

/**
 * حذف فایل پیوست.
 * @param relativePath مسیر نسبی
 */
export async function removeFile(relativePath: string): Promise<void> {
  const provider = getProvider();

  if (provider === "supabase") {
    return removeFileSupabase(relativePath);
  }

  return removeFileLocal(relativePath);
}

/**
 * تولید URL دانلود عمومی برای فایل.
 * در حالت local خالی برمی‌گرداند (فرض بر استفاده از API route است).
 * در حالت supabase، URL عمومی برمی‌گرداند.
 */
export async function getFileUrl(relativePath: string): Promise<string | null> {
  const provider = getProvider();

  if (provider === "supabase") {
    return getFileUrlSupabase(relativePath);
  }

  return null;
}

/* ═══════════════════ Local Storage Implementation ═══════════════════ */

async function storeFileLocal(
  buffer: Buffer,
  relativePath: string
): Promise<StorageOutcome> {
  try {
    const normalized = relativePath.replace(/\\/g, "/");
    const segments = normalized.split("/").filter(Boolean);
    const yearMonth = segments[1];
    const storedName = segments[2];

    if (!yearMonth || !storedName) {
      return { success: false, error: "مسیر نامعتبر" };
    }

    const absoluteDir = path.join(getUploadsAbsoluteDir(), yearMonth);
    await mkdir(absoluteDir, { recursive: true });
    const absolutePath = path.join(absoluteDir, storedName);
    await writeFile(absolutePath, buffer);

    return { success: true, filePath: relativePath };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "خطای ناشناخته";
    return { success: false, error: `خطا در ذخیره فایل: ${msg}` };
  }
}

async function retrieveFileLocal(relativePath: string): Promise<Buffer> {
  const absolutePath = resolveLocalAbsolutePath(relativePath);
  return readFile(absolutePath);
}

async function removeFileLocal(relativePath: string): Promise<void> {
  try {
    const absolutePath = resolveLocalAbsolutePath(relativePath);
    await unlink(absolutePath);
  } catch {
    // اگر فایل قبلاً حذف شده باشد، ادامه می‌دهیم
  }
}

/* ═══════════════════ Supabase Storage Implementation ═══════════════════ */

function getSupabaseClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY;
  const bucket = process.env.SUPABASE_BUCKET || "attachments";

  if (!url || !key) {
    throw new Error(
      "SUPABASE_URL و SUPABASE_SERVICE_KEY باید تنظیم شده باشند."
    );
  }

  return { url, key, bucket };
}

async function storeFileSupabase(
  buffer: Buffer,
  relativePath: string
): Promise<StorageOutcome> {
  try {
    const { url, key, bucket } = getSupabaseClient();

    // حذف پیشوند uploads/ از مسیر — در Supabase Storage نیازی نیست
    const storagePath = relativePath.replace(/^uploads\//, "");

    const response = await fetch(`${url}/storage/v1/object/${bucket}/${storagePath}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/octet-stream",
        Authorization: `Bearer ${key}`,
        "x-upsert": "true",
      },
      body: new Uint8Array(buffer),
    });

    if (!response.ok) {
      const text = await response.text();
      return { success: false, error: `Supabase Storage error: ${text}` };
    }

    return { success: true, filePath: relativePath };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "خطای ناشناخته";
    return { success: false, error: `خطا در ذخیره فایل (Supabase): ${msg}` };
  }
}

async function retrieveFileSupabase(relativePath: string): Promise<Buffer> {
  const { url, key, bucket } = getSupabaseClient();

  const storagePath = relativePath.replace(/^uploads\//, "");

  const response = await fetch(`${url}/storage/v1/object/${bucket}/${storagePath}`, {
    headers: {
      Authorization: `Bearer ${key}`,
    },
  });

  if (!response.ok) {
    throw new Error("فایل در Supabase Storage یافت نشد");
  }

  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

async function removeFileSupabase(relativePath: string): Promise<void> {
  try {
    const { url, key, bucket } = getSupabaseClient();

    const storagePath = relativePath.replace(/^uploads\//, "");

    await fetch(`${url}/storage/v1/object/${bucket}/${storagePath}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${key}`,
      },
    });
  } catch {
    // اگر فایل قبلاً حذف شده باشد، ادامه می‌دهیم
  }
}

async function getFileUrlSupabase(relativePath: string): Promise<string | null> {
  try {
    const { url, key, bucket } = getSupabaseClient();

    const storagePath = relativePath.replace(/^uploads\//, "");

    const response = await fetch(
      `${url}/storage/v1/object/info/${bucket}/${storagePath}`,
      {
        headers: {
          Authorization: `Bearer ${key}`,
        },
      }
    );

    if (!response.ok) return null;

    const data = await response.json();
    // اگر bucket عمومی باشد، URL عمومی بازگردانده می‌شود
    if (data.publicUrl) return data.publicUrl;

    // در غیر این صورت از API route دانلود استفاده شود
    return null;
  } catch {
    return null;
  }
}