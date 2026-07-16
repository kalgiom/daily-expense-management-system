"use server";

import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";

/* ═══════════════════ نوع خروجی مشترک ═══════════════════ */

type ActionResult = { success: true } | { error: string };

/* ═══════════════════ ثبت نکته / تجربه جدید ═══════════════════ */

/**
 * ثبت یک نکته ناشناس جدید.
 * همیشه isAnonymous=true و status=PENDING.
 */
export async function createTip(content: string): Promise<ActionResult> {
  /* ۱. بررسی نشست */
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: "لطفاً وارد حساب کاربری خود شوید" };

  /* ۲. اعتبارسنجی */
  const trimmed = content.trim();
  if (trimmed.length < 10)
    return { error: "متن تجربه باید حداقل ۱۰ کاراکتر باشد" };
  if (trimmed.length > 2000)
    return { error: "متن تجربه حداکثر ۲۰۰۰ کاراکتر است" };

  /* ۳. ذخیره */
  try {
    await db.tip.create({
      data: {
        content: trimmed,
        isAnonymous: true,
        status: "PENDING",
        userId: session.user.id,
      },
    });
  } catch {
    return { error: "خطا در ثبت تجربه. لطفاً دوباره تلاش کنید" };
  }

  revalidatePath("/tips");

  return { success: true };
}

/* ═══════════════════ تأیید نکته توسط ادمین ═══════════════════ */

export async function approveTip(tipId: string): Promise<ActionResult> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: "لطفاً وارد حساب کاربری خود شوید" };

  /* بررسی نقش ادمین */
  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { role: true },
  });
  if (!user || user.role !== "admin") {
    return { error: "فقط مدیران حق تأیید تجربه دارند" };
  }

  /* بررسی وجود نکته و وضعیت */
  const tip = await db.tip.findFirst({
    where: { id: tipId },
    select: { id: true, status: true },
  });
  if (!tip) return { error: "تجربه مورد نظر یافت نشد" };
  if (tip.status !== "PENDING") {
    return { error: "این تجربه قبلاً بررسی شده است" };
  }

  try {
    await db.tip.update({
      where: { id: tipId },
      data: {
        status: "APPROVED",
        moderatedBy: session.user.id,
        moderatedAt: new Date(),
      },
    });
  } catch {
    return { error: "خطا در تأیید تجربه" };
  }

  revalidatePath("/tips");
  return { success: true };
}

/* ═══════════════════ رد نکته توسط ادمین ═══════════════════ */

export async function rejectTip(tipId: string): Promise<ActionResult> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: "لطفاً وارد حساب کاربری خود شوید" };

  /* بررسی نقش ادمین */
  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { role: true },
  });
  if (!user || user.role !== "admin") {
    return { error: "فقط مدیران حق رد تجربه دارند" };
  }

  /* بررسی وجود نکته و وضعیت */
  const tip = await db.tip.findFirst({
    where: { id: tipId },
    select: { id: true, status: true },
  });
  if (!tip) return { error: "تجربه مورد نظر یافت نشد" };
  if (tip.status !== "PENDING") {
    return { error: "این تجربه قبلاً بررسی شده است" };
  }

  try {
    await db.tip.update({
      where: { id: tipId },
      data: {
        status: "REJECTED",
        moderatedBy: session.user.id,
        moderatedAt: new Date(),
      },
    });
  } catch {
    return { error: "خطا در رد تجربه" };
  }

  revalidatePath("/tips");
  return { success: true };
}