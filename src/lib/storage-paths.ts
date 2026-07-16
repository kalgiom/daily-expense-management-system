import path from "path";

export const UPLOADS_DIR = "uploads";

export function buildAttachmentRelativePath(
  yearMonth: string,
  storedName: string
): string {
  // DB path must stay portable across Windows/Linux
  return path.posix.join(UPLOADS_DIR, yearMonth, storedName);
}

export function getUploadsAbsoluteDir(): string {
  return path.join(/*turbopackIgnore: true*/ process.cwd(), UPLOADS_DIR);
}

export function resolveAttachmentAbsolutePath(filePath: string): string {
  const normalized = filePath.replace(/\\/g, "/");
  const segments = normalized.split("/").filter(Boolean);

  // ساختار معتبر: دقیقاً ۳ بخش — "uploads" / "YYYY-MM" / "storedName"
  if (
    segments.length !== 3 ||
    segments[0] !== UPLOADS_DIR
  ) {
    throw new Error("Invalid attachment file path");
  }

  const [, yearMonth, storedName] = segments;

  // اعتبارسنجی فرمت yearMonth (جلوگیری از ../../)
  if (!/^\d{4}-\d{2}$/.test(yearMonth)) {
    throw new Error("Invalid attachment file path: bad yearMonth");
  }

  // جلوگیری از path traversal در نام فایل
  if (storedName.includes("..") || storedName.includes("/") || storedName.includes("\\")) {
    throw new Error("Invalid attachment file path: bad storedName");
  }

  return path.join(getUploadsAbsoluteDir(), yearMonth, storedName);
}
