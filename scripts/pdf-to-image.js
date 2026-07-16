const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  const pdfPath = path.resolve('/home/z/my-project/upload/گزارش-هزینه‌ها-1405-04-25_3.pdf');
  
  await page.goto('file://' + pdfPath, { waitUntil: 'networkidle' });
  
  /* صبر کن تا PDF لود بشه */
  await page.waitForTimeout(3000);
  
  /* اسکرین‌شات از کل صفحه */
  await page.screenshot({
    path: '/home/z/my-project/download/pdf-rtl-screenshot.png',
    fullPage: true,
  });
  
  console.log('Screenshot saved');
  
  await browser.close();
})().catch(e => console.error('Error:', e.message));