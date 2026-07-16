import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { admin } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/lib/db";

export const auth = betterAuth({
  database: prismaAdapter(db, {
    provider: "postgresql",
  }),

  // احراز هویت با ایمیل و رمز عبور (بدون نیاز به سرویس ایمیل بیرونی)
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    autoSignIn: true,
  },

  // تنظیمات امنیتی نشست و کوکی برای محیط تولید
  session: {
    expiresIn: 60 * 60 * 24 * 30, // ۳۰ روز
    updateAge: 60 * 60 * 24, // هر ۲۴ ساعت تمدید می‌شود
    cookieCache: {
      enabled: true,
      maxAge: 60 * 5, // کش کوکی ۵ دقیقه
    },
  },

  // پلاگین admin نقش‌بندی (user/admin) را به‌صورت آماده فراهم می‌کند
  plugins: [
    admin({
      defaultRole: "user",
      adminRoles: ["admin"],
    }),
    // باید همیشه آخرین پلاگین در آرایه باشد (تنظیم صحیح کوکی در Server Actions/Route Handlers)
    nextCookies(),
  ],

  user: {
    additionalFields: {
      role: {
        type: "string",
        defaultValue: "user",
        input: false, // کاربر عادی نمی‌تواند هنگام ثبت‌نام نقش خودش را تعیین کند
      },
    },
  },

  // تنظیمات امنیتی پیشرفته
  advanced: {
    cookiePrefix: "expense-tracker",
    crossSubDomainCookies: {
      enabled: false,
    },
    useSecureCookies: process.env.NODE_ENV === "production",
  },
});

export type Session = typeof auth.$Infer.Session;