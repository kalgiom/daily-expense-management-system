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

  const { amount, description, date, categoryId, subCategoryId } = parsed.data;
  const [jy, jm, jd] = date.split("/").map(Number);
  const dateObj = fromJalali(jy, jm, jd);

  await db.expense.create({
    data: {
      amount,
      description: description || null,
      date: dateObj,
      userId: session.user.id,
      categoryId,
      subCategoryId: subCategoryId || null,
    },
  });

  revalidatePath("/expenses");
  revalidatePath("/dashboard");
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
  });
  if (!existing) return { error: "هزینه مورد نظر یافت نشد یا دسترسی ندارید" };

  const { amount, description, date, categoryId, subCategoryId } = parsed.data;
  const [jy, jm, jd] = date.split("/").map(Number);
  const dateObj = fromJalali(jy, jm, jd);

  await db.expense.update({
    where: { id: existing.id },
    data: {
      amount,
      description: description || null,
      date: dateObj,
      categoryId,
      subCategoryId: subCategoryId || null,
    },
  });

  revalidatePath("/expenses");
  revalidatePath("/dashboard");
  return { success: true };
}

/* ═══════════════════ حذف هزینه ═══════════════════ */

export async function deleteExpense(id: string): Promise<ActionResult> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: "لطفاً وارد حساب کاربری خود شوید" };

  /* امنیت: ابتدا مالکیت بررسی شود */
  const existing = await db.expense.findFirst({
    where: { id, userId: session.user.id },
  });
  if (!existing) return { error: "هزینه مورد نظر یافت نشد یا دسترسی ندارید" };

  await db.expense.delete({
    where: { id: existing.id },
  });

  revalidatePath("/expenses");
  revalidatePath("/dashboard");
  return { success: true };
}