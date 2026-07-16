/**
 * ════════════════════════════════════════════════════════════════
 *  منبع واحد تعریف دسته‌بندی‌های پیش‌فرض سامانه
 * ════════════════════════════════════════════════════════════════
 *
 *  این فایل تنها منبع راستی برای تعریف دسته‌بندی‌ها و زیردسته‌های
 *  پیش‌فرض سامانه است. هر دو اسکریپت seed.ts و seed-dashboard.ts
 *  از همین منبع استفاده می‌کنند تا هیچ‌گاه اختلافی ایجاد نشود.
 *
 *  قوانین:
 *  - نام دسته‌بندی‌ها استاندارد و یکتا هستند.
 *  - هیچ دو دسته‌ی هم‌نام وجود ندارد.
 *  - افزودن/تغییر دسته فقط از همین فایل انجام می‌شود.
 */

export interface DefaultCategoryDef {
  name: string;
  icon: string;
  subCategories: string[];
}

/**
 * لیست ۹ دسته‌بندی پیش‌فرض استاندارد سامانه.
 * ترتیب نمایش هم در همین جا تعریف می‌شود.
 */
export const DEFAULT_CATEGORIES: DefaultCategoryDef[] = [
  {
    name: "خوراکی و نوشیدنی",
    icon: "utensils",
    subCategories: ["میوه", "نان و لبنیات", "رستوران", "تنقلات"],
  },
  {
    name: "حمل و نقل",
    icon: "car",
    subCategories: ["بنزین", "تاکسی", "اتوبوس", "مترو"],
  },
  {
    name: "مسکن",
    icon: "home",
    subCategories: ["اجاره", "قبض آب و برق و گاز", "اینترنت و تلفن"],
  },
  {
    name: "بهداشت و سلامت",
    icon: "heart",
    subCategories: ["دارو", "ویزیت دکتر", "بیمه درمانی", "باشگاه"],
  },
  {
    name: "خرید و پوشاک",
    icon: "shopping-bag",
    subCategories: ["لباس", "کفش", "لوازم دیجیتال", "لوازم خانه"],
  },
  {
    name: "سرگرمی و تفریح",
    icon: "gamepad",
    subCategories: ["سینما", "گیم", "کافه", "سفر"],
  },
  {
    name: "آموزش",
    icon: "book",
    subCategories: ["کتاب", "دوره آنلاین", "آموزشگاه", "شهریه"],
  },
  {
    name: "قبوض و خدمات",
    icon: "receipt",
    subCategories: ["برق", "گاز", "آب", "اینترنت", "تلفن"],
  },
  {
    name: "متفرقه",
    icon: "package",
    subCategories: ["هدیه", "خیریه", "سایر"],
  },
];

/**
 * نگاشت نام‌های قدیمی/مترادف به نام استاندارد.
 *
 * این نگاشت در cleanup-duplicates.ts استفاده می‌شود تا رکوردهای
 * تکراری با نام‌های مختلف (مثلاً «حمل‌ونقل» با نیم‌فاصله) به نام
 * استاندارد («حمل و نقل» با فاصله) ادغام شوند.
 *
 * هر نام قدیمی به یک نام استاندارد نگاشت می‌شود. نام‌های استاندارد
 * خودشان در این نگاشت نیستند (چون نیازی به نگاشت ندارند).
 */
export const CATEGORY_NAME_ALIASES: Record<string, string> = {
  // نام‌های قدیمی seed.ts → نام استاندارد
  "خوراک و آشامیدنی": "خوراکی و نوشیدنی",
  "حمل‌ونقل": "حمل و نقل",
  "سلامت": "بهداشت و سلامت",
  "سرگرمی": "سرگرمی و تفریح",

  // نام‌های ممکن با فاصله/نیم‌فاصله متفاوت (برای امنیت بیشتر)
  "حمل‌ونقل عمومی": "حمل و نقل",
};

/**
 * مجموعه‌ی نام‌های استاندارد — برای بررسی سریع.
 */
export const STANDARD_CATEGORY_NAMES = new Set(
  DEFAULT_CATEGORIES.map((c) => c.name)
);

/**
 * تابع نرمال‌سازی نام دسته: اگر نام در ALIASES باشد، نام استاندارد
 * را برمی‌گرداند؛ در غیر این صورت خود نام را برمی‌گرداند.
 */
export function normalizeCategoryName(name: string): string {
  return CATEGORY_NAME_ALIASES[name] ?? name;
}

/**
 * نوع داده‌ی تستی برای seed-dashboard.
 * هر آیتم: توضیح، مبلغ، نام دسته‌ی استاندارد، نام زیردسته (اختیاری)،
 * و فاصله‌ی زمانی از امروز به روز.
 */
export interface SampleExpenseDef {
  desc: string;
  amount: number;
  cat: string;
  sub?: string;
  daysAgo: number;
  /** روش پرداخت — CASH | CARD | ONLINE | OTHER */
  pay?: "CASH" | "CARD" | "ONLINE" | "OTHER";
}

/**
 * هزینه‌های نمونه‌ی ماه جاری شمسی.
 * از نام دسته‌های استاندارد استفاده می‌کند.
 */
export const CURRENT_MONTH_SAMPLE_EXPENSES: SampleExpenseDef[] = [
  { desc: "خرید میوه از بازار", amount: 185000, cat: "خوراکی و نوشیدنی", sub: "میوه", daysAgo: 0, pay: "CASH" },
  { desc: "شارژ کارت مترو", amount: 100000, cat: "حمل و نقل", sub: "مترو", daysAgo: 1, pay: "CARD" },
  { desc: "قبض برق تیرماه", amount: 380000, cat: "قبوض و خدمات", sub: "برق", daysAgo: 2, pay: "ONLINE" },
  { desc: "شام در رستوران", amount: 450000, cat: "خوراکی و نوشیدنی", sub: "رستوران", daysAgo: 3, pay: "CARD" },
  { desc: "خرید کتاب برنامه‌نویسی", amount: 250000, cat: "آموزش", sub: "کتاب", daysAgo: 4, pay: "ONLINE" },
  { desc: "بنزین ماشین", amount: 200000, cat: "حمل و نقل", sub: "بنزین", daysAgo: 5, pay: "CARD" },
  { desc: "حق اشتراک اینترنت", amount: 150000, cat: "قبوض و خدمات", sub: "اینترنت", daysAgo: 7, pay: "ONLINE" },
  { desc: "ویزیت دکتر", amount: 350000, cat: "بهداشت و سلامت", sub: "ویزیت دکتر", daysAgo: 8, pay: "CASH" },
  { desc: "خرید ماست و پنیر", amount: 95000, cat: "خوراکی و نوشیدنی", sub: "نان و لبنیات", daysAgo: 9, pay: "CASH" },
  { desc: "اسنپ تا محل کار", amount: 120000, cat: "حمل و نقل", sub: "تاکسی", daysAgo: 10, pay: "ONLINE" },
  { desc: "تپسی برگشت", amount: 95000, cat: "حمل و نقل", sub: "تاکسی", daysAgo: 10, pay: "ONLINE" },
  { desc: "خرید تیشرت", amount: 520000, cat: "خرید و پوشاک", sub: "لباس", daysAgo: 12, pay: "CARD" },
];

/**
 * هزینه‌های نمونه‌ی ماه قبل شمسی.
 */
export const PREVIOUS_MONTH_SAMPLE_EXPENSES: SampleExpenseDef[] = [
  { desc: "قبض گاز خرداد", amount: 290000, cat: "قبوض و خدمات", sub: "گاز", daysAgo: 35, pay: "ONLINE" },
  { desc: "خرید نان", amount: 45000, cat: "خوراکی و نوشیدنی", sub: "نان و لبنیات", daysAgo: 36, pay: "CASH" },
  { desc: "سینما با دوستان", amount: 180000, cat: "سرگرمی و تفریح", sub: "سینما", daysAgo: 38, pay: "CARD" },
  { desc: "خرید کفش ورزشی", amount: 890000, cat: "خرید و پوشاک", sub: "کفش", daysAgo: 40, pay: "CARD" },
  { desc: "دوره آنلاین React", amount: 450000, cat: "آموزش", sub: "دوره آنلاین", daysAgo: 42, pay: "ONLINE" },
  { desc: "بنزین", amount: 200000, cat: "حمل و نقل", sub: "بنزین", daysAgo: 45, pay: "CARD" },
  { desc: "تنقلات مغازه", amount: 35000, cat: "خوراکی و نوشیدنی", sub: "تنقلات", daysAgo: 47, pay: "CASH" },
  { desc: "قبض آب", amount: 75000, cat: "قبوض و خدمات", sub: "آب", daysAgo: 50, pay: "ONLINE" },
  { desc: "اشتراک باشگاه", amount: 600000, cat: "بهداشت و سلامت", sub: "باشگاه", daysAgo: 52, pay: "CARD" },
  { desc: "خرید لباس زمستانی", amount: 750000, cat: "خرید و پوشاک", sub: "لباس", daysAgo: 55, pay: "CARD" },
];
