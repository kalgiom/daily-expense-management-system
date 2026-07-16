import { db } from "@/lib/db";

/* ═══════════════════ نوع‌ها ═══════════════════ */

export interface WalletSourceItem {
  id: string;
  name: string;
  balance: number;
  description: string | null;
  isActive: boolean;
  createdAt: Date;
}

/* ═══════════════════ کوئری ۱: دریافت همه منابع مالی ═══════════════════ */

export async function getWalletSources(
  userId: string
): Promise<WalletSourceItem[]> {
  return db.walletSource.findMany({
    where: { userId },
    select: {
      id: true,
      name: true,
      balance: true,
      description: true,
      isActive: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });
}

/* ═══════════════════ کوئری ۲: مجموع موجودی منابع فعال ═══════════════════ */

export async function getWalletTotalBalance(userId: string): Promise<number> {
  const result = await db.walletSource.aggregate({
    where: { userId, isActive: true },
    _sum: { balance: true },
  });
  return result._sum.balance ?? 0;
}

/* ═══════════════════ کوئری ۳: دریافت یک منبع مالی با بررسی مالکیت ═══════════════════ */

export async function getWalletSourceById(
  id: string,
  userId: string
): Promise<WalletSourceItem | null> {
  return db.walletSource.findFirst({
    where: { id, userId },
    select: {
      id: true,
      name: true,
      balance: true,
      description: true,
      isActive: true,
      createdAt: true,
    },
  });
}

/* ═══════════════════ کوئری ۴: دریافت منابع فعال (برای dropdown فرم هزینه) ═══════════════════ */

export interface WalletSourceOption {
  id: string;
  name: string;
  balance: number;
}

export async function getActiveWalletSources(
  userId: string
): Promise<WalletSourceOption[]> {
  return db.walletSource.findMany({
    where: { userId, isActive: true },
    select: { id: true, name: true, balance: true },
    orderBy: { createdAt: "desc" },
  });
}