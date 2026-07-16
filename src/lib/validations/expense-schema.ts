import { z } from "zod";

/**
 * فرمت اعتبارسنجی فرم ثبت/ویرایش هزینه
 * — در سمت کلاینت (react-hook-form) و سرور (Server Action) استفاده می‌شود
 */
export const expenseFormSchema = z.object({
  amount: z
    .coerce
    .number({ invalid_type_error: "مبلغ باید عدد باشد" })
    .int("مبلغ باید عدد صحیح باشد")
    .positive("مبلغ باید بیشتر از صفر باشد"),

  description: z
    .string()
    .max(200, "توضیحات حداکثر ۲۰۰ کاراکتر")
    .optional()
    .default(""),

  /** تاریخ شمسی — مثال: "1405/04/15" */
  date: z
    .string()
    .min(1, "تاریخ الزامی است")
    .regex(
      /^\d{4}\/\d{1,2}\/\d{1,2}$/,
      "فرمت تاریخ نامعتبر است (مثال: 1405/04/15)"
    ),

  categoryId: z.string().min(1, "دسته‌بندی الزامی است"),

subCategoryId: z
  .string()
  .optional()
  .nullable()
  .default(""),

paymentMethod: z
  .string()
  .min(1, "روش پرداخت الزامی است")
  .default("OTHER"),

walletSourceId: z
  .string()
  .optional()
  .default(""),

});

export type ExpenseFormValues = z.infer<typeof expenseFormSchema>;