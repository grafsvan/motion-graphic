// Shared helpers: find programs, run ffmpeg, load a brand, drive headless Chrome.
// Needs Node 22+ (built-in WebSocket). No npm packages.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const fail = (msg) => { console.error('ERROR: ' + msg); process.exit(1); };
export const readJson = (f) => {
  try { return JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')); }
  catch (e) { fail(`cannot read ${f}: ${e.message}`); }
};
export const fileUrl = (p) => pathToFileURL(path.resolve(p)).href;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// --key value, --flag, and positional arguments
export function parseArgs(argv = process.argv.slice(2)) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) { out._.push(argv[i]); continue; }
    const key = argv[i].slice(2), next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) out[key] = true;
    else { out[key] = next; i++; }
  }
  return out;
}

export const SIZES = { '9:16': [1080, 1920], '16:9': [1920, 1080], '1:1': [1080, 1080], '4:5': [1080, 1350] };
export function parseSize(size = '9:16', scale = 1) {
  const s = Array.isArray(size) ? size : SIZES[size] || String(size).split('x').map(Number);
  if (s.length !== 2 || !s.every((n) => n > 0)) fail(`unknown size "${size}". Use ${Object.keys(SIZES).join(', ')} or 1280x720`);
  return s.map((n) => Math.round((n * scale) / 2) * 2);
}

export const FFMPEG = process.env.FFMPEG || 'ffmpeg';
export const FFPROBE = process.env.FFPROBE || 'ffprobe';
export function ffmpeg(args, { quiet = true, cwd } = {}) {
  const r = spawnSync(FFMPEG, ['-hide_banner', '-nostdin', '-y', ...args], { encoding: 'utf8', maxBuffer: 1 << 28, cwd });
  if (r.error) fail('ffmpeg was not found. Install it, or set FFMPEG to its path.');
  if (r.status !== 0) fail('ffmpeg failed:\n' + r.stderr.split('\n').slice(-12).join('\n'));
  return quiet ? r.stderr : (console.log(r.stderr), r.stderr);
}
export function probe(file) {
  if (!fs.existsSync(file)) fail(`file not found: ${file}`);
  const r = spawnSync(FFPROBE, ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file], { encoding: 'utf8' });
  if (r.error) fail('ffprobe was not found. It is part of ffmpeg.');
  if (r.status !== 0) fail(`ffprobe cannot read ${file}: ${r.stderr.trim()}`);
  const j = JSON.parse(r.stdout), v = j.streams.find((s) => s.codec_type === 'video'), a = j.streams.find((s) => s.codec_type === 'audio');
  // Phones store upright video lying on its side with a turn flag; ffmpeg turns it, so report the turned size.
  let turn = Number(v?.side_data_list?.find((s) => s.rotation !== undefined)?.rotation ?? v?.tags?.rotate ?? 0);
  if (v && /\.(jpe?g|tiff?)$/i.test(file)) { const f = spawnSync(FFPROBE, ['-v', 'error', '-select_streams', 'v:0', '-show_frames', '-read_intervals', '%+#1', '-of', 'json', file], { encoding: 'utf8' }); try { turn = Number(JSON.parse(f.stdout).frames[0].side_data_list?.find((s) => s.rotation !== undefined)?.rotation ?? turn); } catch {} }
  const side = Math.abs(turn) % 180 === 90;
  return {
    duration: Number(j.format.duration) || 0, width: side ? v.height : v?.width, height: side ? v.width : v?.height,
    fps: v ? v.avg_frame_rate.split('/').reduce((x, y) => x / y) || 0 : 0, video: !!v, audio: !!a, codec: v?.codec_name,
  };
}

// A brand is a folder with brand.json: any path, a private one in ~/.claude/video-brands, or a name in brands/.
export function loadBrand(ref = 'neutral', base = process.cwd()) {
  const dir = [path.resolve(base, ref), path.join(process.env.VIDEO_BRANDS || path.join(os.homedir(), '.claude', 'video-brands'), ref), path.join(ROOT, 'brands', ref)].find((d) => fs.existsSync(path.join(d, 'brand.json')));
  if (!dir) fail(`brand "${ref}" not found. Copy brands/neutral, edit brand.json, and pass its path.`);
  const b = readJson(path.join(dir, 'brand.json'));
  for (const k of ['logo', 'logoLight']) b[k] = b[k] ? fileUrl(path.join(dir, b[k])) : '';
  b.fontFiles = Object.entries(b.fontFiles || {}).map(([weight, f]) => [weight, fileUrl(path.join(dir, f))]);
  if (!b.fontFiles.length) b.fontFiles = [300, 400, 500, 700].map((w) => [w, fileUrl(path.join(ROOT, 'fonts', `firago-${w}.woff2`))]);
  return b;
}
export const fontCss = (b) => b.fontFiles.map(([w, u]) => `@font-face{font-family:"${b.font}";font-weight:${w};src:url("${u}")}`).join('\n');

export function findChrome() {
  const env = process.env.CHROME, pf = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean);
  const list = [env,
    ...pf.flatMap((p) => [path.join(p, 'Google/Chrome/Application/chrome.exe'), path.join(p, 'Microsoft/Edge/Application/msedge.exe')]),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium', '/usr/bin/microsoft-edge'];
  return list.find((p) => p && fs.existsSync(p)) || fail('Chrome, Edge or Chromium was not found. Set CHROME to its path.');
}

// Opens one HTML page. Returns { evaluate, shot, close }.
export async function openPage(html, [width, height], { transparent = false } = {}) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'render-'));
  const page = path.join(tmp, 'page.html');
  fs.writeFileSync(page, html, 'utf8');
  const flags = ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${path.join(tmp, 'profile')}`, '--no-first-run',
    '--no-default-browser-check', '--hide-scrollbars', '--mute-audio', '--allow-file-access-from-files', '--force-color-profile=srgb',
    '--force-device-scale-factor=1', `--window-size=${width},${height}`];
  if (process.getuid?.() === 0) flags.push('--no-sandbox');
  const chrome = spawn(findChrome(), [...flags, 'about:blank'], { stdio: 'ignore' });
  const portFile = path.join(tmp, 'profile', 'DevToolsActivePort');
  const cleanup = () => { try { chrome.kill(); } catch {} try { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 8, retryDelay: 150 }); } catch {} };
  let port;
  for (let i = 0; i < 300 && !port; i++) {
    await new Promise((r) => setTimeout(r, 100));
    try { port = fs.readFileSync(portFile, 'utf8').split('\n')[0].trim(); } catch {}
  }
  if (!port) { cleanup(); fail('the browser did not start within 30 seconds'); }
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error('cannot talk to the browser')); });
  let id = 0; const wait = new Map(), errors = []; let loaded;
  const onLoad = new Promise((r) => { loaded = r; });
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) { const w = wait.get(m.id); wait.delete(m.id); m.error ? w.no(new Error(m.error.message)) : w.ok(m.result); }
    else if (m.method === 'Page.loadEventFired') loaded();
    else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  };
  const send = (method, params = {}) => new Promise((ok, no) => { wait.set(++id, { ok, no }); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error('page error: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result.value;
  };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  if (transparent) await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  await send('Page.navigate', { url: fileUrl(page) });
  await onLoad;
  if (errors.length) { cleanup(); fail('the page has an error:\n' + errors.join('\n')); }
  return {
    evaluate,
    async shot(type = 'jpeg') {
      const r = await send('Page.captureScreenshot', type === 'png' ? { format: 'png' } : { format: 'jpeg', quality: 95 });
      return Buffer.from(r.data, 'base64');
    },
    async close() { try { await Promise.race([send('Browser.close'), new Promise((r) => setTimeout(r, 1500))]); } catch {} ws.close(); await new Promise((r) => setTimeout(r, 200)); cleanup(); },
  };
}

// Calls window.seek(t) for every frame and encodes the result.
export async function renderVideo(page, { out, fps, duration, audio, alpha = false, log = true }) {
  const frames = Math.max(1, Math.round(duration * fps)), type = alpha ? 'png' : 'jpeg';
  const codec = !alpha ? ['-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart']
    : /\.mov$/i.test(out) ? ['-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', 'yuva444p10le']
      : ['-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-crf', '24', '-b:v', '0', '-row-mt', '1'];
  const args = ['-hide_banner', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', type === 'png' ? 'png' : 'mjpeg', '-framerate', String(fps), '-i', '-',
    ...(audio ? ['-i', audio, '-map', '0:v', '-map', '1:a', '-c:a', alpha ? 'libopus' : 'aac', '-b:a', '192k', '-af', 'apad', '-t', String(frames / fps)] : []), ...codec, out];
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  const enc = spawn(FFMPEG, args, { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((ok, no) => { enc.on('error', no); enc.on('close', (c) => (c ? no(new Error('ffmpeg stopped with code ' + c)) : ok())); });
  enc.stdin.on('error', () => {});
  for (let i = 0; i < frames; i++) {
    await page.evaluate(`window.seek(${i / fps})`);
    if (!enc.stdin.write(await page.shot(type))) await Promise.race([new Promise((r) => enc.stdin.once('drain', r)), done]);
    if (log && (i + 1) % (fps * 2) === 0) console.log(`  ${i + 1}/${frames} frames`);
  }
  enc.stdin.end();
  await done;
}
