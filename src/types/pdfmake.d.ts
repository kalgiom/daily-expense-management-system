/**
 * اعلان نوع ماژول pdfmake — مطابق رفتار واقعی Runtime در pdfmake@0.2.x
 *
 * در pdfmake@0.2.x، فایل اصلی (index.js) از الگوی module.exports = PdfPrinter
 * استفاده می‌کند. وقتی Next.js/Turbopack این ماژول را با import() داینامیک
 * بارگذاری می‌کند، نتیجه یک آبجکت با ویژگی default است، نه خود کلاس.
 *
 * این فایل TypeScript را با واقعیت Runtime هماهنگ می‌کند.
 */

declare module "pdfmake" {
  import type { TDocumentDefinitions, TFontDictionary, BufferOptions } from "pdfmake/interfaces";

  class PdfPrinter {
    constructor(fontDescriptors: TFontDictionary);
    createPdfKitDocument(
      docDefinition: TDocumentDefinitions,
      options?: BufferOptions
    ): import("pdfkit").PDFDocument;
  }

  export default PdfPrinter;
}