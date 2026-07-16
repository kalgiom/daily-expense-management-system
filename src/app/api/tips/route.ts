import { NextRequest, NextResponse } from "next/server";
import { getApprovedTips } from "@/lib/queries/tip-queries";

/**
 * GET /api/tips?limit=10&offset=0
 * دریافت نکات تأییدشده (بدون اطلاعات هویتی) — برای صفحه‌بندی در سمت کلاینت.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const limit = Math.min(Math.max(Number(searchParams.get("limit")) || 10, 1), 50);
  const offset = Math.max(Number(searchParams.get("offset")) || 0, 0);

  const tips = await getApprovedTips(limit, offset);

  // تبدیل Date به رشته ISO برای ارسال JSON
  const serialized = tips.map((t) => ({
    id: t.id,
    content: t.content,
    createdAt: t.createdAt.toISOString(),
  }));

  return NextResponse.json(serialized);
}