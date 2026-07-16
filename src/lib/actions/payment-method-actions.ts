"use server";

import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";

/* ═══════════════════ نوع خروجی مشترک ═══════════════════ */

type ActionResult = { success: true; id?: string } | { error: string };

/* ═══════════════════ ایجاد روش پرداخت سفارشی ═══════════════════ */

export async function createPaymentMethod(
  name: string
): Promise<ActionResult> {
  /* ۱. Session check */
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: "لطفاً وارد حساب کاربری خود شوید" };

  /* ۲. Validation */
  const trimmed = name.trim();
  if (!trimmed) return { error: "نام روش پرداخت الزامی است" };
  if (trimmed.length > 50)
    return { error: "نام روش پرداخت حداکثر ۵۰ کاراکتر است" };

  /* ۳. بررسی duplicate */
  const existing = await db.customPaymentMethod.findFirst({
    where: { name: trimmed, userId: session.user.id },
    select: { id: true },
  });
  if (existing) {
    return { error: "شما قبلاً روش پرداختی با این نام ساخته‌اید" };
  }

  /* ۴. Insert */
  try {
    const created = await db.customPaymentMethod.create({
      data: {
        name: trimmed,
        userId: session.user.id,
        isActive: true,
      },
      select: { id: true },
    });

    revalidatePath("/payment-methods");
    revalidatePath("/expenses");

    return { success: true, id: created.id };
  } catch {
    return { error: "خطا در ایجاد روش پرداخت" };
  }
}

/* ═══════════════════ ویرایش روش پرداخت سفارشی ═══════════════════ */

export async function updatePaymentMethod(
  id: string,
  name: string,
  isActive: boolean
): Promise<ActionResult> {
  /* ۱. Session check */
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: "لطفاً وارد حساب کاربری خود شوید" };

  /* ۲. Validation */
  const trimmed = name.trim();
  if (!trimmed) return { error: "نام روش پرداخت الزامی است" };
  if (trimmed.length > 50)
    return { error: "نام روش پرداخت حداکثر ۵۰ کاراکتر است" };

  /* ۳. Ownership check */
  const existing = await db.customPaymentMethod.findFirst({
    where: { id, userId: session.user.id },
    select: { id: true, name: true },
  });
  if (!existing) {
    return { error: "روش پرداخت مورد نظر یافت نشد یا دسترسی ندارید" };
  }

  /* ۴. بررسی duplicate نام جدید */
  if (trimmed !== existing.name) {
    const duplicate = await db.customPaymentMethod.findFirst({
      where: {
        name: trimmed,
        userId: session.user.id,
        NOT: { id },
      },
      select: { id: true },
    });
    if (duplicate) {
      return { error: "شما قبلاً روش پرداختی با این نام دارید" };
    }
  }

  /* ۵. Update */
  try {
    await db.customPaymentMethod.update({
      where: { id: existing.id },
      data: {
        name: trimmed,
        isActive,
      },
    });
  } catch {
    return { error: "خطا در به‌روزرسانی روش پرداخت" };
  }

  revalidatePath("/payment-methods");
  revalidatePath("/expenses");

  return { success: true };
}

/* ═══════════════════ حذف روش پرداخت سفارشی ═══════════════════ */

export async function deletePaymentMethod(
  id: string
): Promise<ActionResult> {
  /* ۱. Session check */
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: "لطفاً وارد حساب کاربری خود شوید" };

  /* ۲. Ownership check */
  const existing = await db.customPaymentMethod.findFirst({
    where: { id, userId: session.user.id },
    select: { id: true },
  });
  if (!existing) {
    return { error: "روش پرداخت مورد نظر یافت نشد یا دسترسی ندارید" };
  }

  /* ۳. بررسی آیا هزینه‌ای از این روش استفاده کرده */
  const expenseCount = await db.expense.count({
    where: { paymentMethod: id, userId: session.user.id },
  });
  if (expenseCount > 0) {
    return {
      error: `این روش پرداخت در ${expenseCount} هزینه استفاده شده و قابل حذف نیست. ابتدا روش پرداخت آن هزینه‌ها را تغییر دهید.`,
    };
  }

  /* ۴. Delete */
  try {
    await db.customPaymentMethod.delete({
      where: { id: existing.id },
    });
  } catch {
    return { error: "خطا در حذف روش پرداخت" };
  }

  revalidatePath("/payment-methods");
  revalidatePath("/expenses");

  return { success: true };
}