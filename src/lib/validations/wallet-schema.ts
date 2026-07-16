import { z } from "zod";

/**
 * فرمت اعتبارسنجی فرم ایجاد/ویرایش منبع مالی کیف پول
 */
export const walletSourceSchema = z.object({
  name: z
    .string()
    .min(1, "نام منبع مالی الزامی است")
    .max(50, "نام منبع مالی حداکثر ۵۰ کاراکتر است"),

  balance: z
    .coerce
    .number({ invalid_type_error: "موجودی باید عدد باشد" })
    .int("موجودی باید عدد صحیح باشد")
    .min(0, "موجودی نمی‌تواند منفی باشد"),

  description: z
    .string()
    .max(200, "توضیحات حداکثر ۲۰۰ کاراکتر")
    .optional()
    .default(""),
});

export type WalletSourceFormValues = z.infer<typeof walletSourceSchema>;