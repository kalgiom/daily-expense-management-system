export const runtime = "nodejs";
import { NextResponse } from "next/server";
import type { TDocumentDefinitions } from "pdfmake/interfaces";
import path from "path";
import fs from "fs";
import {
  getExportSession,
  parseExportParams,
  buildFileName,
} from "@/lib/export-helpers";
import {
  getAllReportRows,
} from "@/lib/queries/report-queries";
import { toJalaliDisplay } from "@/lib/jalali";
import { formatToman } from "@/lib/utils";
import { getPaymentMethodLabelsBatch } from "@/lib/queries/payment-method-queries";
import {
  type DatePreset,
} from "@/lib/validations/report-schema";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const PRESET_LABELS: Record<DatePreset, string> = {
  today: "امروز",
  week: "هفته جاری",
  month: "ماه جاری",
  year: "سال جاری",
  custom: "بازه سفارشی",
};

function cardNode(label: string, value: string) {
  return {
    table: {
      widths: ["*"],
      body: [
        [
          {
            stack: [
              { text: label, style: "cardLabel", alignment: "center" },
              { text: value, style: "cardValue", alignment: "center" },
            ],
            margin: [12, 10, 12, 10],
          },
        ],
      ],
    },
    layout: {
      hLineWidth: () => 1,
      vLineWidth: () => 1,
      hLineColor: () => "#e2e8f0",
      vLineColor: () => "#e2e8f0",
      fillColor: () => "#f8fafc",
    },
  };
}

function buildDocDefinition(
  userName: string,
  presetLabel: string,
  dateRangeLabel: string,
  rows: Awaited<ReturnType<typeof getAllReportRows>>,
  totalAmount: number,
  paymentLabels: Map<string, string>
): any {
  const todayDisplay = toJalaliDisplay(new Date());
  const avgAmount =
    rows.length > 0 ? Math.round(totalAmount / rows.length) : 0;

  const headerRow = [
    { text: "#", alignment: "center", style: "tableHeader" },
    { text: "تاریخ", alignment: "right", style: "tableHeader" },
    { text: "عنوان", alignment: "right", style: "tableHeader" },
    { text: "دسته", alignment: "right", style: "tableHeader" },
    { text: "مبلغ", alignment: "center", style: "tableHeader" },
    { text: "روش پرداخت", alignment: "right", style: "tableHeader" },
  ];

  const dataRows = rows.map((r, idx) => [
    { text: String(idx + 1), alignment: "center" },
    { text: toJalaliDisplay(r.date), alignment: "right" },
    { text: r.description ?? "بدون عنوان", alignment: "right" },
    { text: r.category?.name ?? "—", alignment: "right" },
    { text: formatToman(r.amount), alignment: "center" },
    { text: paymentLabels.get(r.paymentMethod) ?? "سایر", alignment: "right" },
  ]);

  return {
    defaultStyle: {
      font: "Vazirmatn",
      fontSize: 12,
      lineHeight: 1.6,
      color: "#0f172a",
      /**
       * فعال‌سازی ویژگی tnum (Tabular Numbers) برای فونت Vazirmatn.
       * بدون این ویژگی، ارقام فارسی (۰-۹) عرض‌های متنوع دارند (proportional)
       * و تاریخ‌ها و قیمت‌ها در جدول نامنظم نمایش داده می‌شوند.
       * tnum تمام ارقام را به عرض یکسان (tabular) تبدیل می‌کند.
       */
      fontFeatures: ["tnum"],
    },
    pageSize: "A4",
    pageMargins: [45, 45, 45, 45],
    content: [
      { text: "گزارش هزینه‌ها", style: "title", alignment: "center" },
      {
        text: "سامانه ثبت هزینه‌های روزانه",
        alignment: "center",
        style: "subtitle",
        margin: [0, 0, 0, 16],
      },
      {
        canvas: [
          { type: "line", x1: 0, y1: 0, x2: 515, y2: 0, lineWidth: 3, lineColor: "#2563eb" },
        ],
        margin: [0, 0, 0, 20],
      },
      {
        table: {
          widths: ["*", "*"],
          body: [
            [
              { text: [{ text: "کاربر: ", color: "#64748b" }, { text: userName, bold: true, color: "#0f172a" }], alignment: "right", margin: [14, 10] },
              { text: [{ text: "تاریخ تولید: ", color: "#64748b" }, { text: todayDisplay, bold: true, color: "#0f172a" }], alignment: "right", margin: [14, 10] },
            ],
            [
              { text: [{ text: "بازه گزارش: ", color: "#64748b" }, { text: `${presetLabel} — ${dateRangeLabel}`, bold: true, color: "#0f172a" }], alignment: "right", colSpan: 2, margin: [14, 10] },
              {},
            ],
          ],
        },
        layout: {
          hLineWidth: () => 1, vLineWidth: () => 1,
          hLineColor: () => "#e2e8f0", vLineColor: () => "#e2e8f0",
          fillColor: () => "#f8fafc",
        },
        margin: [0, 0, 0, 20],
      },
      {
        columns: [
          { width: "*", ...cardNode("تعداد تراکنش‌ها", new Intl.NumberFormat("fa-IR").format(rows.length)) },
          { width: 12, text: "" },
          { width: "*", ...cardNode("مجموع هزینه‌ها", formatToman(totalAmount)) },
          { width: 12, text: "" },
          { width: "*", ...cardNode("میانگین هزینه", rows.length > 0 ? formatToman(avgAmount) : "—") },
        ],
        margin: [0, 0, 0, 20],
      },
      {
        table: {
          headerRows: 1,
          widths: [30, 75, "*", 95, 85, 65],
          body: rows.length > 0
            ? [headerRow, ...dataRows]
            : [[{ text: "هیچ هزینه‌ای در این بازه ثبت نشده است.", colSpan: 6, alignment: "center", color: "#94a3b8", margin: [0, 16] }, {}, {}, {}, {}, {}]],
        },
        layout: {
          hLineWidth: () => 1, vLineWidth: () => 0,
          hLineColor: () => "#e2e8f0",
          fillColor: (i: number) => i === 0 ? "#2563eb" : i % 2 === 0 ? "#f8fafc" : null,
          paddingLeft: () => 8, paddingRight: () => 8,
          paddingTop: () => 9, paddingBottom: () => 9,
        },
      },
      {
        canvas: [{ type: "line", x1: 0, y1: 0, x2: 515, y2: 0, lineWidth: 1, lineColor: "#e2e8f0" }],
        margin: [0, 20, 0, 12],
      },
      {
        text: "این گزارش توسط سامانه ثبت هزینه‌های روزانه تولید شده است.",
        alignment: "center",
        color: "#94a3b8",
        fontSize: 10,
      },
    ],
    styles: {
      title: { fontSize: 22, bold: true, color: "#2563eb", margin: [0, 0, 0, 6] },
      subtitle: { fontSize: 12, color: "#64748b" },
      tableHeader: { bold: true, color: "#ffffff", fontSize: 11, alignment: "right" },
      cardLabel: { fontSize: 10, color: "#64748b", margin: [0, 0, 0, 4] },
      cardValue: { fontSize: 14, bold: true, color: "#0f172a" },
    },
  };
}

type PdfFonts = {
  [fontName: string]: {
    normal: string;
    bold: string;
    italics: string;
    bolditalics: string;
  };
};

/**
 * تولید PDF بدون پچ کردن node_modules.
 *
 * راه‌حل فونت فارسی:
 * فونت Vazirmatn دارای ویژگی OpenType «tnum» (Tabular Numbers) است.
 * بدون فعال‌سازی این ویژگی، ارقام فارسی (۰-۹) عرض‌های متنوع (proportional) دارند
 * و تاریخ‌ها و قیمت‌ها در ستون‌های جدول نامنظم می‌شوند.
 * با فعال‌سازی fontFeatures: ['tnum'] در defaultStyle، تمام ارقام
 * به عرض یکسان (tabular) تبدیل شده و جدول مرتب‌تر است.
 *
 * بارگذاری pdfmake:
 * در pdfmake@0.2.x با Turbopack، import("pdfmake") خروجی
 * { default: PdfPrinter } برمی‌گرداند. از این رو از
 * const { default: PdfPrinter } = await import("pdfmake") استفاده می‌کنیم.
 */
async function generatePdf(
  docDefinition: TDocumentDefinitions,
  fonts: PdfFonts
): Promise<Buffer> {
  /* بررسی وجود فایل‌های فونت */
  for (const [fontName, variants] of Object.entries(fonts)) {
    for (const [style, fontPath] of Object.entries(variants)) {
      if (!fs.existsSync(fontPath)) {
        throw new Error(`فایل فونت یافت نشد: ${fontName}/${style} در مسیر ${fontPath}`);
      }
    }
  }

  const { default: PdfPrinter } = await import("pdfmake");
  const printer = new PdfPrinter(fonts);

  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let hasError = false;

    const pdfDoc = printer.createPdfKitDocument(docDefinition);

    pdfDoc.on("data", (chunk: Buffer) => {
      chunks.push(chunk);
    });

    pdfDoc.on("end", () => {
      if (hasError) return;
      const buffer = Buffer.concat(chunks);
      if (buffer.length === 0) {
        reject(new Error("PDF تولید شده خالی است"));
        return;
      }
      resolve(buffer);
    });

    pdfDoc.on("error", (err: Error) => {
      hasError = true;
      reject(err);
    });

    /* تایم‌اوت ایمنی — اگر PDF بیش از ۱۰ ثانیه طول کشید */
    const timeout = setTimeout(() => {
      if (!hasError) {
        hasError = true;
        reject(new Error("تایم‌اوت در تولید PDF"));
      }
    }, 10000);

    pdfDoc.on("end", () => {
      clearTimeout(timeout);
    });

    pdfDoc.end();
  });
}

export async function GET(request: Request) {
  const session = await getExportSession();
  if (!session) {
    return NextResponse.json({ error: "لطفاً وارد حساب کاربری خود شوید" }, { status: 401 });
  }
  const params = parseExportParams(new URL(request.url));
  const rows = await getAllReportRows(session.user.id, params, params.sort);
  const totalAmount = rows.reduce((s, r) => s + r.amount, 0);
  const presetLabel = PRESET_LABELS[params.preset];
  let dateRangeLabel = presetLabel;
  if (params.preset === "custom" && params.from && params.to) {
    dateRangeLabel = `از ${params.from} تا ${params.to}`;
  }

  // دریافت برچسب‌های روش پرداخت (پیش‌فرض + سفارشی)
  const paymentValues = rows.map((r) => r.paymentMethod);
  const paymentLabels = await getPaymentMethodLabelsBatch(paymentValues, session.user.id);

  const fontsDir = path.join(process.cwd(), "src/fonts");

  const fonts: PdfFonts = {
    Vazirmatn: {
      normal: path.join(fontsDir, "Vazirmatn-Regular.ttf"),
      bold: path.join(fontsDir, "Vazirmatn-Bold.ttf"),
      italics: path.join(fontsDir, "Vazirmatn-Regular.ttf"),
      bolditalics: path.join(fontsDir, "Vazirmatn-Bold.ttf"),
    },
  };

  const docDefinition = buildDocDefinition(session.user.name, presetLabel, dateRangeLabel, rows, totalAmount, paymentLabels);

  try {
    const pdfBuffer = await generatePdf(docDefinition, fonts);

    /* بررسی نهایی: اطمینان از خالی نبودن بافر */
    if (!pdfBuffer || pdfBuffer.length === 0) {
      return NextResponse.json(
        { error: "خطا در تولید PDF: فایل خالی تولید شد" },
        { status: 500 }
      );
    }

    const fileName = buildFileName("pdf");

    /* روش ارسال: استفاده از ReadableStream برای سازگاری حداکثری با IDM و مرورگرها */
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array(pdfBuffer));
        controller.close();
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`,
        "Content-Length": String(pdfBuffer.byteLength),
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        "Pragma": "no-cache",
        "Expires": "0",
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "خطای ناشناخته";
    console.error("[PDF Export Error]", msg);
    return NextResponse.json({ error: `خطا در تولید PDF: ${msg}` }, { status: 500 });
  }
}