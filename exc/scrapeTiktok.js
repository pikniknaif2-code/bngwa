const { chromium } = require('playwright');
const UserAgent = require('user-agents');
const fs = require('fs');
const path = require('path');

// Scrape ssstik.io dan download video TikTok tanpa watermark
async function scrapeTiktokNoWM(tiktokUrl, outDir = './downloads') {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ userAgent: new UserAgent().toString() });
  const page = await context.newPage();
  
  // Buka halaman ssstik.io
  await page.goto('https://ssstik.io/');
  
  // Klik textbox URL
  await page.getByRole('textbox', { name: 'https://m.tiktok.com/v/' }).click();
  
  // Isi textbox dengan link TikTok dari user
  await page.getByRole('textbox', { name: 'https://m.tiktok.com/v/' }).fill(tiktokUrl);
  
  // Klik tombol Download
  await page.getByRole('button', { name: 'Download' }).click();
  
  // Tunggu event download dan klik "Without watermark"
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Without watermark' }).click();
  const download = await downloadPromise;
  
  // Tunggu download selesai dan simpan file
  const suggestedFilename = await download.suggestedFilename();
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir);
  const filename = suggestedFilename || `tiktok_${Date.now()}.mp4`;
  const outPath = path.join(outDir, filename);
  await download.saveAs(outPath);
  
  // Tutup dialog jika ada
  try {
    await page.getByRole('button', { name: 'Close this dialog window' }).click();
  } catch (err) {
    // Dialog mungkin tidak ada
  }
  
  // Tutup browser setelah selesai
  await browser.close();
  return outPath;
}

module.exports = { scrapeTiktokNoWM };
