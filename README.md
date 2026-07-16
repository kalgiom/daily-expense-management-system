# سامانه ثبت هزینه‌های روزانه — راهنمای استقرار

## فناوری‌ها

- **Next.js 16.2** — فریمورک React با رندر سمت سرور
- **TypeScript** — تایپ‌سازی ایستا
- **Prisma 7.8** — ORM با آداپتور PostgreSQL
- **Better Auth** — احراز هویت
- **Tailwind CSS 4** — استایل‌دهی RTL با فونت وزیرمتن
- **ExcelJS** — خروجی اکسل
- **PDFMake** — خروجی PDF با پشتیبانی فارسی

## پیش‌نیازها

- Node.js 18+
- PostgreSQL (محلی، Neon یا Supabase)
- npm یا pnpm

## ۱. تنظیم متغیرهای محیطی

```bash
cp .env.example .env
```

فایل `.env` را ویرایش کنید:

```env
# دیتابیس PostgreSQL
DATABASE_URL="postgresql://user:password@localhost:5432/expense_tracker?schema=public"

# کلید رمزنگاری Better Auth (حداقل ۳۲ کاراکتر)
BETTER_AUTH_SECRET="کلید-تصادفی-شما-اینجا-قرار-می‌گیرد"

# آدرس اپلیکیشن (در تولید، دامنه واقعی)
BETTER_AUTH_URL="https://your-domain.com"

# ذخیره‌سازی فایل: local یا supabase
STORAGE_PROVIDER="local"
```

### تولید کلید تصادفی:

```bash
openssl rand -base64 32
```

## ۲. نصب وابستگی‌ها

```bash
npm install
```

## ۳. ساخت دیتابیس

ابتدا یک دیتابیس خالی PostgreSQL بسازید، سپس:

```bash
# روش ۱: push مستقیم (بدون migration)
npx prisma db push

# روش ۲: با migration (توصیه‌شده برای تولید)
npx prisma migrate dev --name init
```

## ۴. داده‌های اولیه

```bash
npx tsx prisma/seed.ts
```

این دستور دسته‌بندی‌های پیش‌فرض و یک حساب ادمین ایجاد می‌کند.

## ۵. اجرا

```bash
# توسعه
npm run dev

# ساخت نسخه تولید
npm run build

# اجرای نسخه تولید
npm start
```

## استقرار روی Vercel

1. کد را به GitHub push کنید
2. در Vercel پروژه جدید بسازید و ریپازیتوری را متصل کنید
3. متغیرهای محیطی را در تنظیمات Vercel وارد کنید
4. Build Command: `npm run build` (پیش‌فرض)
5. Vercel به‌صورت خودکار `postinstall` (prisma generate) را اجرا می‌کند

### تنظیم دیتابیس Neon روی Vercel

1. در [Neon](https://neon.tech) یک پروژه بسازید
2. Connection string را به‌عنوان `DATABASE_URL` در Vercel تنظیم کنید
3. مطمئن شوید `?sslmode=require` در انتهای URL وجود دارد

### تنظیم دیتابیس Supabase روی Vercel

1. در [Supabase](https://supabase.com) یک پروژه بسازید
2. Connection string از Settings > Database کپی کنید
3. به‌عنوان `DATABASE_URL` در Vercel تنظیم کنید

## ذخیره‌سازی فایل‌های پیوست

### حالت Local (پیش‌فرض)

فایل‌ها در پوشه `uploads/` ذخیره می‌شوند.
**نکته:** این حالت در Vercel کار نمی‌کند چون فایل‌سیستم فقط‌خواندنی است.

### حالت Supabase Storage

```env
STORAGE_PROVIDER="supabase"
SUPABASE_URL="https://xxxx.supabase.co"
SUPABASE_SERVICE_KEY="your-service-role-key"
SUPABASE_BUCKET="attachments"
```

1. در Supabase یک Storage Bucket به نام `attachments` بسازید
2. Service Role Key را از Settings > API کپی کنید

## حساب ادمین پیش‌فرض

پس از اجرای seed:

- ایمیل: `admin@example.com`
- رمز عبور: `Admin@12345`

**حتماً رمز عبور را بعد از اولین ورود تغییر دهید.**

## ساختار پروژه

```
src/
├── app/                # صفحات Next.js App Router
│   ├── (auth)/         # صفحات ورود و ثبت‌نام
│   ├── (dashboard)/    # صفحات داشبورد
│   └── api/            # API Routes
├── components/         # کامپوننت‌های React
├── fonts/              # فونت‌های Vazirmatn (TTF)
├── lib/                # منطق سرور
│   ├── actions/        # Server Actions
│   ├── queries/        # کوئری‌های دیتابیس
│   ├── validations/    # اسکیماهای Zod
│   ├── auth.ts         # تنظیمات Better Auth
│   ├── db.ts           # Prisma Client
│   └── storage.ts      # لایه انتزاع ذخیره‌سازی
├── hooks/              # React Hooks
└── generated/prisma/   # Prisma Client تولیدشده (خودکار)
prisma/
├── schema.prisma       # مدل‌های دیتابیس
├── config.ts           # تنظیمات Prisma
├── seed.ts             # داده‌های اولیه
└── categories-data.ts  # تعریف دسته‌بندی‌ها
```