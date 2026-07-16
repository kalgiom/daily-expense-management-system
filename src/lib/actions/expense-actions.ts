"use server";

import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { fromJalali } from "@/lib/jalali";
import {
  expenseFormSchema,
  type ExpenseFormValues,
} from "@/lib/validations/expense-schema";

type ActionResult = { success: true } | { error: string };

/* ═══════════════════ ثبت هزینه جدید ═══════════════════ */

export async function createExpense(
  values: ExpenseFormValues
): Promise<ActionResult> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: "لطفاً وارد حساب کاربری خود شوید" };

  const parsed = expenseFormSchema.safeParse(values);
  if (!parsed.success) return { error: "داده‌های ورودی نامعتبر است" };

  const {amount,description,date,categoryId,subCategoryId,paymentMethod,walletSourceId} = parsed.data;
  const [jy, jm, jd] = date.split("/").map(Number);
  const dateObj = fromJalali(jy, jm, jd);

  const walletId = walletSourceId || null;

  /* اگر منبع مالی مشخص شده، بررسی موجودی کافی */
  if (walletId) {
    const wallet = await db.walletSource.findFirst({
      where: { id: walletId, userId: session.user.id },
      select: { id: true, balance: true, isActive: true },
    });
    if (!wallet) return { error: "منبع مالی یافت نشد یا دسترسی ندارید" };
    if (!wallet.isActive) return { error: "منبع مالی غیرفعال است" };
    if (wallet.balance < amount) {
      return { error: "موجودی منبع مالی کافی نیست" };
    }
  }

  /* تراکنش: ثبت هزینه + کسر موجودی */
  try {
    await db.$transaction(async (tx) => {
      await tx.expense.create({
        data: {
          amount,
          description: description || null,
          date: dateObj,
          userId: session.user.id,
          categoryId,
          subCategoryId: subCategoryId || null,
          paymentMethod,
          walletSourceId: walletId,
        },
      });

      if (walletId) {
        await tx.walletSource.update({
          where: { id: walletId },
          data: { balance: { decrement: amount } },
        });
      }
    });
  } catch {
    return { error: "خطا در ثبت هزینه" };
  }

  revalidatePath("/expenses");
  revalidatePath("/dashboard");
  revalidatePath("/profile");
  return { success: true };
}

/* ═══════════════════ ویرایش هزینه ═══════════════════ */

export async function updateExpense(
  id: string,
  values: ExpenseFormValues
): Promise<ActionResult> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: "لطفاً وارد حساب کاربری خود شوید" };

  const parsed = expenseFormSchema.safeParse(values);
  if (!parsed.success) return { error: "داده‌های ورودی نامعتبر است" };

  /* امنیت: ابتدا مالکیت بررسی شود */
  const existing = await db.expense.findFirst({
    where: { id, userId: session.user.id },
    select: {
      id: true,
      amount: true,
      walletSourceId: true,
    },
  });
  if (!existing) return { error: "هزینه مورد نظر یافت نشد یا دسترسی ندارید" };

  const {amount,description,date,categoryId,subCategoryId,paymentMethod,walletSourceId} = parsed.data;
  const [jy, jm, jd] = date.split("/").map(Number);
  const dateObj = fromJalali(jy, jm, jd);

  const newWalletId = walletSourceId || null;
  const oldWalletId = existing.walletSourceId;

  const walletChanged = oldWalletId !== newWalletId;
  const amountChanged = existing.amount !== amount;

  /* اگر منبع مالی جدید مشخص شده، بررسی موجودی کافی */
  if (newWalletId && (walletChanged || amountChanged)) {
    const wallet = await db.walletSource.findFirst({
      where: { id: newWalletId, userId: session.user.id },
      select: { id: true, balance: true, isActive: true },
    });
    if (!wallet) return { error: "منبع مالی یافت نشد یا دسترسی ندارید" };
    if (!wallet.isActive) return { error: "منبع مالی غیرفعال است" };

    /* محاسبه موجودی مورد نیاز:
       - اگر منبع تغییر نکرده ولی مبلغ تغییر کرده: تفاوت مبلغ
       - اگر منبع تغییر کرده: کل مبلغ جدید
    */
    let neededDeduction = 0;
    if (!walletChanged) {
      // همان منبع — فقط مبلغ تغییر کرده
      neededDeduction = amount - existing.amount;
    } else {
      // منبع تغییر کرده — کل مبلغ جدید
      neededDeduction = amount;
    }

    if (neededDeduction > 0 && wallet.balance < neededDeduction) {
      return { error: "موجودی منبع مالی کافی نیست" };
    }
  }

  /* تراکنش: به‌روزرسانی هزینه + تنظیم موجودی‌ها */
  try {
    await db.$transaction(async (tx) => {
      await tx.expense.update({
        where: { id: existing.id },
        data: {
          amount,
          description: description || null,
          date: dateObj,
          categoryId,
          subCategoryId: subCategoryId || null,
          paymentMethod,
          walletSourceId: newWalletId,
        },
      });

      if (walletChanged || amountChanged) {
        /* ۱. برگرداندن مبلغ به منبع قدیمی (اگر وجود داشت) */
        if (oldWalletId && (walletChanged || amountChanged)) {
          await tx.walletSource.update({
            where: { id: oldWalletId },
            data: { balance: { increment: existing.amount } },
          });
        }

        /* ۲. کسر مبلغ از منبع جدید (اگر مشخص شده و منبع تغییر کرده) */
        if (newWalletId && walletChanged) {
          await tx.walletSource.update({
            where: { id: newWalletId },
            data: { balance: { decrement: amount } },
          });
        } else if (newWalletId && !walletChanged && amountChanged) {
          /* همان منبع ولی مبلغ تغییر کرده: فقط تفاوت کسر/اضافه */
          const diff = amount - existing.amount;
          if (diff > 0) {
            await tx.walletSource.update({
              where: { id: newWalletId },
              data: { balance: { decrement: diff } },
            });
          } else if (diff < 0) {
            await tx.walletSource.update({
              where: { id: newWalletId },
              data: { balance: { increment: Math.abs(diff) } },
            });
          }
        }
      }
    });
  } catch {
    return { error: "خطا در به‌روزرسانی هزینه" };
  }

  revalidatePath("/expenses");
  revalidatePath("/dashboard");
  revalidatePath("/profile");
  return { success: true };
}

/* ═══════════════════ حذف هزینه ═══════════════════ */

export async function deleteExpense(id: string): Promise<ActionResult> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: "لطفاً وارد حساب کاربری خود شوید" };

  /* امنیت: ابتدا مالکیت بررسی شود */
  const existing = await db.expense.findFirst({
    where: { id, userId: session.user.id },
    select: {
      id: true,
      amount: true,
      walletSourceId: true,
    },
  });
  if (!existing) return { error: "هزینه مورد نظر یافت نشد یا دسترسی ندارید" };

  /* تراکنش: حذف هزینه + برگرداندن مبلغ به منبع مالی */
  try {
    await db.$transaction(async (tx) => {
      await tx.expense.delete({
        where: { id: existing.id },
      });

      if (existing.walletSourceId) {
        await tx.walletSource.update({
          where: { id: existing.walletSourceId },
          data: { balance: { increment: existing.amount } },
        });
      }
    });
  } catch {
    return { error: "خطا در حذف هزینه" };
  }

  revalidatePath("/expenses");
  revalidatePath("/dashboard");
  revalidatePath("/profile");
  return { success: true };
}