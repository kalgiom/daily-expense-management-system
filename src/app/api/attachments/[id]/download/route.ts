import { NextResponse } from "next/server";
import { getExportSession } from "@/lib/export-helpers";
import { getAttachmentById } from "@/lib/queries/attachment-queries";
import { retrieveFile } from "@/lib/storage";

/* ═══════════════════ Route Handler: دانلود پیوست ═══════════════════ */

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  /* ۱. بررسی نشست */
  const session = await getExportSession();
  if (!session) {
    return NextResponse.json(
      { error: "لطفاً وارد حساب کاربری خود شوید" },
      { status: 401 }
    );
  }

  /* ۲. پارس id */
  const { id } = await params;

  /* ۳. دریافت پیوست با بررسی مالکیت */
  const attachment = await getAttachmentById(id, session.user.id);
  if (!attachment) {
    return NextResponse.json(
      { error: "پیوست یافت نشد یا دسترسی ندارید" },
      { status: 404 }
    );
  }

  /* ۴. خواندن فایل از ذخیره‌سازی */
  let fileBuffer: Buffer;
  try {
    fileBuffer = await retrieveFile(attachment.filePath);
  } catch {
    return NextResponse.json(
      { error: "فایل یافت نشد" },
      { status: 404 }
    );
  }

  /* ۵. ارسال فایل */
  return new NextResponse(new Uint8Array(fileBuffer), {
    status: 200,
    headers: {
      "Content-Type": attachment.mimeType,
      "Content-Length": String(fileBuffer.byteLength),
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(attachment.fileName)}`,
      "Cache-Control": "private, no-cache",
    },
  });
}