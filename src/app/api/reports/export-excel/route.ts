import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import {
  getExportSession,
  parseExportParams,
  buildFileName,
} from "@/lib/export-helpers";
import { getAllReportRows } from "@/lib/queries/report-queries";
import { toJalaliInputValue } from "@/lib/jalali";
import { getPaymentMethodLabelsBatch } from "@/lib/queries/payment-method-queries";

/* ═══════════════════ Export Excel ═══════════════════ */

export const dynamic = "force-dynamic";

// TODO: Rate limiting — محدودیت درخواست‌های export برای هر کاربر (مثلاً ۱۰ درخواست در دقیقه)
// Better Auth CSRF: پلاگین nextCookies در auth.ts از double-submit cookie برای جلوگیری از CSRF استفاده می‌کند.

export async function GET(request: Request) {
  /* ۱. Session */
  const session = await getExportSession();
  if (!session) {
    return NextResponse.json(
      { error: "لطفاً وارد حساب کاربری خود شوید" },
      { status: 401 }
    );
  }

  /* ۲. پارس پارامترها */
  const params = parseExportParams(new URL(request.url));

  /* ۳. دریافت داده‌ها — بدون pagination، با حفظ فیلترها */
  const rows = await getAllReportRows(session.user.id, params, params.sort);

  /* ۴. دریافت برچسب‌های روش پرداخت */
  const paymentValues = rows.map((r) => r.paymentMethod);
  const paymentLabels = await getPaymentMethodLabelsBatch(paymentValues, session.user.id);

  /* ۵. ساخت فایل Excel */
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "سامانه ثبت هزینه‌های روزانه";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("گزارش هزینه‌ها", {
    views: [{ rightToLeft: true }],
  });

  // تعریف ستون‌ها
  sheet.columns = [
    { header: "ردیف", key: "row", width: 8 },
    { header: "تاریخ (شمسی)", key: "date", width: 16 },
    { header: "عنوان هزینه", key: "title", width: 32 },
    { header: "دسته‌بندی", key: "category", width: 24 },
    { header: "زیردسته", key: "subcategory", width: 20 },
    { header: "مبلغ (تومان)", key: "amount", width: 20 },
    { header: "روش پرداخت", key: "payment", width: 14 },
  ];

  // استایل هدر
  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, size: 12, name: "Vazirmatn" };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF2563EB" },
  };
  headerRow.font = { bold: true, size: 12, color: { argb: "FFFFFFFF" }, name: "Vazirmatn" };
  headerRow.alignment = { horizontal: "center", vertical: "middle" as const };
  headerRow.height = 28;

  // اضافه کردن ردیف‌ها
  rows.forEach((row, idx) => {
    sheet.addRow({
      row: idx + 1,
      date: toJalaliInputValue(row.date),
      title: row.description ?? "بدون عنوان",
      category: row.category?.name ?? "—",
      subcategory: row.subCategory?.name ?? "—",
      amount: row.amount,
      payment: paymentLabels.get(row.paymentMethod) ?? "سایر",
    });
  });

  // استایل ردیف‌های داده
  for (let i = 2; i <= rows.length + 1; i++) {
    const r = sheet.getRow(i);
    r.font = { size: 11, name: "Vazirmatn" };
    r.alignment = { vertical: "middle" as const, horizontal: "right" };
    r.height = 22;
    // فرمت مبلغ با هزارگان
    r.getCell("amount").numFmt = "#,##0";
    r.getCell("amount").alignment = { horizontal: "left", vertical: "middle" as const };
  }

  // ردیف مجموع
  if (rows.length > 0) {
    const totalRow = sheet.addRow({
      title: "مجموع کل:",
      amount: rows.reduce((s, r) => s + r.amount, 0),
    });
    totalRow.font = { bold: true, size: 12, name: "Vazirmatn" };
    totalRow.getCell("amount").numFmt = "#,##0";
    totalRow.getCell("title").alignment = { horizontal: "right" };
    totalRow.getCell("amount").alignment = { horizontal: "left" };
    totalRow.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFF1F5F9" },
    };
  }

  // فریز کردن هدر
  sheet.views = [{ rightToLeft: true, state: "frozen", ySplit: 1 }];

  /* ۶. تولید Buffer */
  const buffer = await workbook.xlsx.writeBuffer();

  /* ۷. ارسال پاسخ */
  const fileName = buildFileName("xlsx");
  // تبدیل ArrayBuffer به Uint8Array برای NextResponse (سازگار با BodyInit)
  const uint8 = new Uint8Array(buffer);
  return new NextResponse(uint8, {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      "Content-Length": String(uint8.byteLength),
    },
  });
}
