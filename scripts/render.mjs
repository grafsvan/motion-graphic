#!/usr/bin/env node
// node scripts/render.mjs spec.json --out video.mp4 [--still 1.5,4] [--check] [--alpha] [--scale 0.5] [--brand PATH] [--size 9:16] [--audio FILE]
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, fail, fileUrl, fontCss, loadBrand, openPage, parseArgs, parseSize, readJson, renderVideo } from './lib.mjs';

const a = parseArgs();
if (!a._[0]) fail('usage: node scripts/render.mjs spec.json --out video.mp4 [--still 1.5,4] [--check] [--alpha] [--scale 0.5]');
const specFile = path.resolve(a._[0]), base = path.dirname(specFile), spec = readJson(specFile);
if (!spec.scenes?.length) fail('the spec has no scenes');
const brand = loadBrand(a.brand || spec.brand, a.brand ? process.cwd() : base);
const size = parseSize(a.size || spec.size, Number(a.scale || 1)), fps = Number(a.fps || spec.fps || 30);

let code = 'window.CODE={};';
for (const [i, s] of spec.scenes.entries()) {
  if (s.image) { const f = path.resolve(base, s.image); if (!fs.existsSync(f)) fail(`scene ${i + 1}: picture not found: ${f}`); s.image = fileUrl(f); }
  if (s.type === 'code') { const f = path.resolve(base, s.file || ''); if (!s.file || !fs.existsSync(f)) fail(`scene ${i + 1}: code file not found: ${f}`); code += `window.CODE[${JSON.stringify(s.file)}]=(()=>{${fs.readFileSync(f, 'utf8')}\nreturn draw})();`; }
}
const [W, H] = size;
const safe = (s) => s.replace(/<\/script/gi, '<\\/script');
const html = `<!doctype html><html><meta charset="utf-8"><style>${fontCss(brand)}
*{box-sizing:border-box}html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:${a.alpha ? 'transparent' : brand.colors.ink}}
#stage{position:absolute;inset:0;font-family:"${brand.font}",system-ui,sans-serif;font-weight:400;overflow-wrap:break-word}</style>
<body><div id="stage"></div><script>window.DATA=${safe(JSON.stringify({ spec, brand, W, H }))};${safe(code)}</script>
<script>${safe(fs.readFileSync(path.join(ROOT, 'scripts/stage.js'), 'utf8'))}</script></body></html>`;

const page = await openPage(html, size, { transparent: !!a.alpha });
try {
  await page.evaluate('window.ready');
  const info = await page.evaluate('window.info'), problems = await page.evaluate('window.overflow()');
  problems.forEach((p) => console.log('CHECK: ' + p));
  console.log(`${W}x${H}, ${fps} fps, ${info.duration.toFixed(2)} s, ${spec.scenes.length} scenes, ${problems.length} layout problems`);
  const out = path.resolve(a.out || specFile.replace(/\.json$/i, a.alpha ? '.webm' : '.mp4'));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  if (a.still) {
    for (const t of String(a.still).split(',').map(Number)) {
      const f = out.replace(/\.\w+$/, `-${t}s.png`); await page.evaluate(`window.seek(${t})`); fs.writeFileSync(f, await page.shot('png')); console.log('wrote ' + f);
    }
  } else if (!a.check) {
    await renderVideo(page, { out, fps, duration: info.duration, audio: a.audio || (spec.audio && path.resolve(base, spec.audio)), alpha: !!a.alpha });
    fs.writeFileSync(out.replace(/\.\w+$/, '.cues.json'), JSON.stringify({ duration: info.duration, cues: info.cues }, null, 1));
    console.log('wrote ' + out);
  }
  if (problems.length && a.check) process.exitCode = 1;
} catch (e) { console.error('ERROR: ' + e.message); process.exitCode = 1; } finally { await page.close(); }
