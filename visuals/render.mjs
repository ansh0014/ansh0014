import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import gifenc from 'gifenc';
import { PNG } from 'pngjs';

const { GIFEncoder, applyPalette } = gifenc;
const root = path.dirname(fileURLToPath(import.meta.url));
const assets = path.resolve(root, '../assets');
const requested = process.argv[2] || 'all';
if (!['banner', 'city', 'all'].includes(requested)) throw new Error('Use banner, city, or all');
const modes = requested === 'all' ? ['banner', 'city'] : [requested];
const preview = process.argv.includes('--preview');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = createServer(async (req, res) => {
  try {
    const url = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const file = url === '/city-data.json' ? path.join(assets, 'city-data.json') : path.resolve(root, '.' + (url === '/' ? '/index.html' : url));
    if (!file.startsWith(root + path.sep) && file !== path.join(assets, 'city-data.json')) { res.writeHead(403).end(); return; }
    res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
    res.end(await readFile(file));
  } catch { res.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const executablePath = process.env.BROWSER_PATH || (process.platform === 'win32' && existsSync(edge) ? edge : undefined);
let browser;
try {
  browser = await chromium.launch({ executablePath, headless: true, args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage'] });
  // An interpolated palette keeps every frame in the supplied marble family.
  const stops = [[11,18,32], [20,38,61], [37,99,235], [34,211,238], [94,234,212], [226,232,240]];
  const palette = [];
  for (let i = 0; i < 128; i++) {
    const point = i / 127 * 5, left = Math.min(4, Math.floor(point)), blend = point - left;
    palette.push(stops[left].map((c, channel) => Math.round(c + (stops[left + 1][channel] - c) * blend)));
  }
  await mkdir(assets, { recursive: true });
  await mkdir(path.join(root, '.preview'), { recursive: true });
  for (const mode of modes) {
    const width = 1200, height = mode === 'banner' ? 540 : 680;
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(`http://127.0.0.1:${port}/?mode=${mode}&capture=1`);
    await page.waitForFunction(() => window.sceneReady, undefined, { timeout: 60000 });
    await page.evaluate(() => document.fonts.ready);
    const gif = GIFEncoder();
    const frames = preview ? 1 : 72;
    for (let frame = 0; frame < frames; frame++) {
      await page.evaluate(t => window.renderFrame(t), frame / 12);
      const buffer = await page.screenshot({ animations: 'allow' });
      if (frame === 0) await writeFile(path.join(preview ? path.join(root, '.preview') : assets, `${mode}-poster.png`), buffer);
      if (!preview) {
        const rgba = PNG.sync.read(buffer);
        const indexed = applyPalette(rgba.data, palette);
        gif.writeFrame(indexed, width, height, { palette: frame === 0 ? palette : undefined, delay: frame % 3 === 2 ? 90 : 80, repeat: 0 });
      }
      if (frame % 18 === 0) console.log(`${mode}: ${frame + 1}/${frames} frames`);
    }
    if (errors.length) throw new Error(errors.join('\n'));
    if (!preview) {
      gif.finish();
      const output = path.join(assets, `${mode}.gif`);
      await writeFile(output, gif.bytes());
      console.log(`${mode}: ${( (await stat(output)).size / 1024 / 1024).toFixed(2)} MB`);
    }
    await page.close();
  }
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
