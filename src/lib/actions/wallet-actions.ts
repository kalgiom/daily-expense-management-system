"use server";

import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import {
  walletSourceSchema,
  type WalletSourceFormValues,
} from "@/lib/validations/wallet-schema";

/* ═══════════════════ نوع خروجی مشترک ═══════════════════ */

type ActionResult = { success: true } | { error: string };

/* ═══════════════════ ایجاد منبع مالی ═══════════════════ */

export async function createWalletSource(
  values: WalletSourceFormValues
): Promise<ActionResult> {
  /* ۱. Session check */
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: "لطفاً وارد حساب کاربری خود شوید" };

  /* ۲. Validation */
  const parsed = walletSourceSchema.safeParse(values);
  if (!parsed.success) return { error: "داده‌های ورودی نامعتبر است" };

  const { name, balance, description } = parsed.data;
  const trimmedName = name.trim();
  const trimmedDesc = description?.trim() || null;

  /* ۳. بررسی duplicate */
  const existing = await db.walletSource.findFirst({
    where: { name: trimmedName, userId: session.user.id },
    select: { id: true },
  });
  if (existing) {
    return { error: "شما قبلاً منبع مالی با این نام ساخته‌اید" };
  }

  /* ۴. بررسی duplicate در CustomPaymentMethod */
  const existingPM = await db.customPaymentMethod.findFirst({
    where: { name: trimmedName, userId: session.user.id },
    select: { id: true },
  });
  if (existingPM) {
    return { error: "روش پرداختی با این نام از قبل وجود دارد" };
  }

  /* ۵. ایجاد منبع مالی + روش پرداخت سفارشی در یک تراکنش */
  try {
    await db.$transaction([
      db.walletSource.create({
        data: {
          name: trimmedName,
          balance,
          description: trimmedDesc,
          userId: session.user.id,
          isActive: true,
        },
      }),
      db.customPaymentMethod.create({
        data: {
          name: trimmedName,
          userId: session.user.id,
          isActive: true,
        },
      }),
    ]);
  } catch {
    return { error: "خطا در ایجاد منبع مالی" };
  }

  revalidatePath("/profile");
  revalidatePath("/expenses");

  return { success: true };
}

/* ═══════════════════ ویرایش منبع مالی ═══════════════════ */

export async function updateWalletSource(
  id: string,
  values: Partial<WalletSourceFormValues> & { isActive?: boolean }
): Promise<ActionResult> {
  /* ۱. Session check */
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: "لطفاً وارد حساب کاربری خود شوید" };

  /* ۲. Ownership check */
  const existing = await db.walletSource.findFirst({
    where: { id, userId: session.user.id },
    select: { id: true, name: true },
  });
  if (!existing) {
    return { error: "منبع مالی مورد نظر یافت نشد یا دسترسی ندارید" };
  }

  /* ۳. اعتبارسنجی نام جدید */
  const newName = values.name?.trim();
  if (newName && newName.length > 50) {
    return { error: "نام منبع مالی حداکثر ۵۰ کاراکتر است" };
  }

  /* ۴. بررسی duplicate نام جدید */
  if (newName && newName !== existing.name) {
    const duplicate = await db.walletSource.findFirst({
      where: {
        name: newName,
        userId: session.user.id,
        NOT: { id },
      },
      select: { id: true },
    });
    if (duplicate) {
      return { error: "شما قبلاً منبع مالی با این نام دارید" };
    }

    // بررسی تکراری بودن در CustomPaymentMethod
    const duplicatePM = await db.customPaymentMethod.findFirst({
      where: { name: newName, userId: session.user.id },
      select: { id: true },
    });
    if (duplicatePM) {
      return { error: "روش پرداختی با این نام از قبل وجود دارد" };
    }
  }

  /* ۵. اعتبارسنجی موجودی */
  if (values.balance !== undefined && (values.balance < 0 || !Number.isInteger(values.balance))) {
    return { error: "موجودی باید عدد صحیح غیرمنفی باشد" };
  }

  /* ۶. آماده‌سازی داده‌ها */
  const updateData: Record<string, unknown> = {};
  if (newName !== undefined) updateData.name = newName;
  if (values.balance !== undefined) updateData.balance = values.balance;
  if (values.isActive !== undefined) updateData.isActive = values.isActive;
  if (values.description !== undefined) {
    updateData.description = values.description?.trim() || null;
  }

  /* ۷. Update — اگر نام تغییر کرد، CustomPaymentMethod هم به‌روزرسانی شود */
  try {
    if (newName && newName !== existing.name) {
      // یافتن روش پرداخت مرتبط با نام قدیمی
      const linkedPM = await db.customPaymentMethod.findFirst({
        where: { name: existing.name, userId: session.user.id },
        select: { id: true },
      });

      await db.$transaction(async (tx) => {
        await tx.walletSource.update({
          where: { id: existing.id },
          data: updateData,
        });

        if (linkedPM) {
          await tx.customPaymentMethod.update({
            where: { id: linkedPM.id },
            data: { name: newName },
          });
        }
      });
    } else {
      await db.walletSource.update({
        where: { id: existing.id },
        data: updateData,
      });
    }
  } catch {
    return { error: "خطا در به‌روزرسانی منبع مالی" };
  }

  revalidatePath("/profile");
  revalidatePath("/expenses");

  return { success: true };
}

/* ═══════════════════ حذف منبع مالی ═══════════════════ */

export async function deleteWalletSource(id: string): Promise<ActionResult> {
  /* ۱. Session check */
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: "لطفاً وارد حساب کاربری خود شوید" };

  /* ۲. Ownership check */
  const existing = await db.walletSource.findFirst({
    where: { id, userId: session.user.id },
    select: { id: true, name: true },
  });
  if (!existing) {
    return { error: "منبع مالی مورد نظر یافت نشد یا دسترسی ندارید" };
  }

  /* ۳. بررسی آیا هزینه‌ای به این منبع متصل است */
  const expenseCount = await db.expense.count({
    where: { walletSourceId: id, userId: session.user.id },
  });

  if (expenseCount > 0) {
    /* اگر هزینه‌ای متصل بود، غیرفعال کن — منبع مالی + روش پرداخت مرتبط */
    try {
      const linkedPM = await db.customPaymentMethod.findFirst({
        where: { name: existing.name, userId: session.user.id },
        select: { id: true },
      });

      await db.$transaction(async (tx) => {
        await tx.walletSource.update({
          where: { id: existing.id },
          data: { isActive: false },
        });
        if (linkedPM) {
          await tx.customPaymentMethod.update({
            where: { id: linkedPM.id },
            data: { isActive: false },
          });
        }
      });
    } catch {
      return { error: "خطا در غیرفعال‌سازی منبع مالی" };
    }

    revalidatePath("/profile");
    revalidatePath("/expenses");
    return { success: true };
  }

  /* ۴. حذف منبع مالی + روش پرداخت مرتبط در یک تراکنش */
  const linkedPM = await db.customPaymentMethod.findFirst({
    where: { name: existing.name, userId: session.user.id },
    select: { id: true },
  });

  try {
    await db.$transaction(async (tx) => {
      await tx.walletSource.delete({
        where: { id: existing.id },
      });

      if (linkedPM) {
        // بررسی آیا این روش پرداخت در هزینه‌ای استفاده شده (با مقدار = شناسه روش)
        const pmUsedInExpense = await tx.expense.count({
          where: { paymentMethod: linkedPM.id, userId: session.user.id },
        });
        if (pmUsedInExpense === 0) {
          await tx.customPaymentMethod.delete({
            where: { id: linkedPM.id },
          });
        } else {
          // فقط غیرفعال کن اگر در هزینه‌ای استفاده شده
          await tx.customPaymentMethod.update({
            where: { id: linkedPM.id },
            data: { isActive: false },
          });
        }
      }
    });
  } catch {
    return { error: "خطا در حذف منبع مالی" };
  }

  revalidatePath("/profile");
  revalidatePath("/expenses");

  return { success: true };
}