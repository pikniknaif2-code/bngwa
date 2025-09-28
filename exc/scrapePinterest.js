const { chromium } = require('playwright');
const UserAgent = require('user-agents');
const fs = require('fs');
const path = require('path');

// Scrape pindown.io dan download video Pinterest tanpa watermark
async function scrapePinterestNoWM(pinterestUrl, outDir = './downloads') {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({ userAgent: new UserAgent().toString() });
  const page = await context.newPage();
  
  // Buka halaman pindown.io
  await page.goto('https://pindown.io/');
  
  // Klik textbox URL
  await page.getByRole('textbox', { name: 'Url' }).click();
  
  // Isi textbox dengan link Pinterest dari user
  await page.getByRole('textbox', { name: 'Url' }).fill(pinterestUrl);
  
  // Klik textbox lagi (sesuai alur playwright-script.js)
  await page.getByRole('textbox', { name: 'Url' }).click();
  
  // Klik tombol Download
  await page.getByRole('button', { name: 'Download' }).click();
  
  // Tunggu event download dan klik link 1080p HD
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('row', { name: '1080p (HD) Download', exact: true }).getByRole('link').click();
  const download = await downloadPromise;
  
  // Tunggu download selesai dan simpan file
  const suggestedFilename = await download.suggestedFilename();
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir);
  const filename = suggestedFilename || `pinterest_${Date.now()}.mp4`;
  const outPath = path.join(outDir, filename);
  await download.saveAs(outPath);
  
  // Tutup dialog jika ada
  try {
    await page.getByRole('button', { name: 'Close' }).click();
  } catch (err) {
    // Dialog mungkin tidak ada
  }
  
  // Tutup browser setelah selesai
  await browser.close();
  return outPath;
}

module.exports = { scrapePinterestNoWM };
