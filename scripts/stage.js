/* Runs inside the browser. Every picture is a pure function of time: window.seek(t). */
(() => {
  const { spec, brand, W, H } = window.DATA;
  const C = brand.colors, U = Math.min(W, H) / 1080, tall = H / W > 1.2, wide = W / H > 1.2;
  const px = (n) => n * U + 'px';
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = {
    linear: (x) => x,
    out: (x) => 1 - Math.pow(1 - x, 4),
    inOut: (x) => (x < 0.5 ? 8 * x ** 4 : 1 - Math.pow(-2 * x + 2, 4) / 2),
    back: (x) => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2),
    settle: (x) => (x >= 1 ? 1 : 1 - Math.exp(-6 * x) * Math.cos(9 * x)),
  };
  const mix = (a, b, p) => a + (b - a) * p;
  const TONES = {
    brand: { bg: C.primary, fg: C.light, soft: C.light + 'B8', rule: C.accent, dark: true },
    light: { bg: C.light, fg: C.primary, soft: C.primary2, rule: C.accent },
    page: { bg: C.page, fg: C.ink, soft: C.muted, rule: C.accent },
    surface: { bg: C.surface, fg: C.primary, soft: C.muted, rule: C.accent },
    ink: { bg: C.ink, fg: C.page, soft: '#A4A09A', rule: C.accent, dark: true },
    clear: { bg: 'transparent', fg: C.light, soft: C.light, rule: C.accent, dark: true },
  };
  const el = (parent, css = '', text) => {
    const e = document.createElement('div');
    e.style.cssText = css; if (text !== undefined) e.textContent = text;
    parent.appendChild(e); return e;
  };
  const stage = document.getElementById('stage');
  const images = [];

  // Entrances. Each returns style values for progress p (0..1).
  const FX = {
    rise: (e, p) => { e.style.opacity = clamp(p * 1.6); e.style.transform = `translateY(${(1 - ease.out(p)) * 70 * U}px)`; },
    fade: (e, p) => { e.style.opacity = p; },
    pop: (e, p) => { e.style.opacity = clamp(p * 3); e.style.transform = `scale(${mix(0.7, 1, ease.back(p))})`; },
    left: (e, p) => { e.style.opacity = clamp(p * 2); e.style.transform = `translateX(${(ease.out(p) - 1) * 120 * U}px)`; },
    right: (e, p) => { e.style.opacity = clamp(p * 2); e.style.transform = `translateX(${(1 - ease.out(p)) * 120 * U}px)`; },
    grow: (e, p) => { e.style.transform = `scaleX(${ease.inOut(p)})`; },
    wipe: (e, p) => { e.style.clipPath = `inset(0 0 ${(1 - ease.inOut(p)) * 100}% 0)`; },
    none: () => {},
  };

  function makeScene(s, index) {
    const tone = TONES[s.tone] || fail(`scene ${index + 1}: unknown tone "${s.tone}"`);
    const root = el(stage, `position:absolute;inset:0;overflow:hidden;background:${tone.bg};color:${tone.fg}`);
    const steps = [], cues = [];
    const anim = (e, at = 0, fx = 'rise', dur = 0.7) => { steps.push((t) => FX[fx](e, clamp((t - at) / dur))); return e; };
    const cue = (at, kind) => cues.push({ at, kind });
    const live = (fn) => steps.push(fn);
    // A line of text that arrives word by word. Words keep whole letters, so Georgian and Cyrillic stay intact.
    const words = (parent, text, css, at = 0, gap = 0.07) => {
      const box = el(parent, css);
      String(text).split('\n').forEach((line, li, all) => {
        const row = el(box, '');
        line.split(/\s+/).filter(Boolean).forEach((w, i, arr) => {
          const clip = document.createElement('span'); clip.style.cssText = 'display:inline-block;overflow:hidden;vertical-align:top;padding:.08em 0 .16em;margin-bottom:-.16em';
          const inner = document.createElement('span'); inner.style.cssText = 'display:inline-block'; inner.textContent = w;
          clip.appendChild(inner); row.appendChild(clip); if (i < arr.length - 1) row.appendChild(document.createTextNode(' '));
          const start = at + gap * (i + li * 2);
          live((t) => { const p = ease.out(clamp((t - start) / 0.7)); inner.style.transform = `translateY(${(1 - p) * 115}%)`; });
        });
      });
      return box;
    };
    const image = (parent, src, css, move = 'in') => {
      const box = el(parent, `overflow:hidden;background:${C.surface};` + css);
      const img = new Image(); img.src = src; images.push(img);
      img.style.cssText = `width:100%;height:100%;object-fit:${s.fit || 'cover'};object-position:${s.focus || 'center'};display:block`;
      box.appendChild(img);
      live((t) => { const p = clamp(t / s.duration); const z = move === 'in' ? mix(1, 1.09, p) : move === 'out' ? mix(1.09, 1, p) : 1; img.style.transform = `scale(${z})`; });
      return box;
    };
    const eyebrow = (parent, text, at = 0) => text && anim(el(parent, `font-size:${px(34)};color:${tone.soft};font-weight:500;margin-bottom:${px(28)}`, text), at, 'fade', 0.5);
    const rule = (parent, at, w = 120) => anim(el(parent, `height:${px(4)};width:${px(w)};background:${tone.rule};transform-origin:left;margin:${px(36)} 0`), at, 'grow', 0.8);
    const logo = (parent, h) => {
      const src = tone.dark ? brand.logoLight || brand.logo : brand.logo;
      if (!src) return el(parent, `font-size:${px(h / 3)};font-weight:700`, brand.name);
      const img = new Image(); img.src = src; images.push(img); img.style.cssText = `height:${px(h)};display:block`;
      const box = el(parent, ''); box.appendChild(img); return box;
    };
    const pad = `padding:${tall ? H * 0.12 : H * 0.09}px ${W * 0.08}px ${tall ? H * 0.17 : H * 0.09}px`;
    const column = (justify = 'center', align = 'flex-start') => el(root, `position:absolute;inset:0;box-sizing:border-box;${pad};display:flex;flex-direction:column;justify-content:${justify};align-items:${align};text-align:${align === 'center' ? 'center' : 'left'}`);
    const big = (n) => `font-size:${px(n)};font-weight:500;line-height:1.18;letter-spacing:-.005em`;
    const fit = (text, base) => { const longest = Math.max(...String(text).split(/\s+/).map((w) => w.length)); return Math.min(base, (W * 0.84) / U / Math.max(1, longest * 0.68)); };
    const number = (v, digits = 0) => v.toFixed(digits).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
    const count = (node, to, at, dur = 1.4, pre = '', post = '') => {
      const digits = (String(to).split('.')[1] || '').length;
      live((t) => { node.textContent = pre + number(to * ease.out(clamp((t - at) / dur)), digits) + post; });
    };

    const TYPES = {
      title() {
        const c = column(s.align === 'low' ? 'flex-end' : 'center'); eyebrow(c, s.eyebrow);
        words(c, s.title, big(fit(s.title, wide ? 128 : 118)), 0.1); cue(0.35, 'title');
        rule(c, 0.55); if (s.text) anim(el(c, `font-size:${px(44)};line-height:1.45;color:${tone.soft};max-width:${px(880)}`, s.text), 0.75);
      },
      photo() {
        image(root, s.image, 'position:absolute;inset:0', s.move);
        if (s.title || s.text) {
          el(root, `position:absolute;inset:0;background:linear-gradient(to top, ${C.ink}D9, ${C.ink}00 58%)`);
          const c = column('flex-end'); c.style.color = C.page;
          if (s.title) words(c, s.title, big(fit(s.title, 92)), 0.25);
          if (s.text) anim(el(c, `font-size:${px(40)};line-height:1.4;margin-top:${px(20)}`, s.text), 0.6);
        }
      },
      split() {
        const a = image(root, s.image, wide ? 'position:absolute;top:0;bottom:0;right:0;width:50%' : 'position:absolute;top:0;left:0;right:0;height:50%', s.move);
        anim(a, 0, 'wipe', 0.9); cue(0.3, 'whoosh');
        const c = el(root, (wide ? 'position:absolute;top:0;bottom:0;left:0;width:50%;' : 'position:absolute;bottom:0;left:0;right:0;height:50%;') + `box-sizing:border-box;padding:${px(80)};${tall ? `padding-bottom:${H * 0.13}px;` : ''}display:flex;flex-direction:column;justify-content:flex-end`);
        eyebrow(c, s.eyebrow, 0.3); words(c, s.title, big(Math.min(fit(s.title, 84), wide ? 72 : 84)), 0.35);
        if (s.text) anim(el(c, `font-size:${px(38)};line-height:1.45;color:${tone.soft};margin-top:${px(26)}`, s.text), 0.8);
      },
      product() {
        const side = wide ? H * 0.78 : tall ? W * 0.84 : H * 0.56;
        const c = el(root, `position:absolute;inset:0;box-sizing:border-box;${pad};display:flex;gap:${px(wide ? 90 : 48)};flex-direction:${wide ? 'row' : 'column'};justify-content:center;align-items:${wide ? 'center' : 'flex-start'}`);
        anim(image(c, s.image, `width:${side}px;height:${side}px;flex:none`, s.move), 0, 'wipe', 0.8); cue(0.25, 'whoosh');
        const b = el(c, ''); eyebrow(b, s.eyebrow, 0.4); words(b, s.title, big(Math.min(fit(s.title, 72), 72)), 0.45);
        if (s.text) anim(el(b, `font-size:${px(36)};line-height:1.4;color:${tone.soft};margin-top:${px(16)}`, s.text), 0.7);
        if (s.price) {
          const p = anim(el(b, `font-size:${px(60)};font-weight:700;margin-top:${px(28)};display:flex;gap:${px(28)};align-items:baseline`), 0.95, 'pop', 0.5); cue(0.95, 'pop');
          el(p, '', s.price); if (s.oldPrice) el(p, `font-size:${px(40)};font-weight:400;color:${tone.soft};text-decoration:line-through`, s.oldPrice);
        }
      },
      list() {
        const c = column(); if (s.title) words(c, s.title, big(Math.min(fit(s.title, 80), 80)) + `;margin-bottom:${px(50)}`, 0.05);
        s.items.forEach((it, i) => {
          const at = 0.5 + i * (s.gap || 0.45), row = anim(el(c, `display:flex;gap:${px(34)};align-items:baseline;font-size:${px(48)};line-height:1.35;padding:${px(24)} 0;border-top:${px(2)} solid ${tone.rule};width:100%`), at, 'left', 0.6);
          el(row, `font-size:${px(34)};color:${tone.soft};min-width:${px(46)};font-weight:500`, String(i + 1)); el(row, '', it); cue(at, 'tick');
        });
      },
      stat() {
        const c = column(); eyebrow(c, s.eyebrow); const n = el(c, `font-size:${px(wide ? 300 : 260)};font-weight:700;line-height:1;font-variant-numeric:tabular-nums;white-space:nowrap`);
        count(n, s.value, 0.1, 1.4, s.prefix, s.suffix); cue(1.3, 'pop'); rule(c, 0.4, 200);
        if (s.text) anim(el(c, `font-size:${px(48)};line-height:1.4;max-width:${px(880)}`, s.text), 0.6);
      },
      chart() {
        const c = column(); if (s.title) words(c, s.title, big(Math.min(fit(s.title, 68), 68)) + `;margin-bottom:${px(56)}`, 0.05);
        const max = Math.max(...s.data.map((d) => d.value));
        s.data.forEach((d, i) => {
          const at = 0.45 + i * 0.14, hot = s.highlight === undefined || s.highlight === i;
          const row = el(c, `width:100%;margin-bottom:${px(34)}`), head = anim(el(row, `display:flex;justify-content:space-between;font-size:${px(38)};margin-bottom:${px(12)};font-weight:${hot ? 500 : 400}`), at, 'fade', 0.4);
          el(head, '', d.label); count(el(head, 'font-variant-numeric:tabular-nums'), d.value, at, 1.1, s.prefix, s.suffix);
          const bar = el(row, `height:${px(30)};width:${(d.value / max) * 100}%;background:${tone.fg};opacity:${hot ? 1 : 0.35};transform-origin:left`); anim(bar, at, 'grow', 1); cue(at, 'tick');
        });
        if (s.source) anim(el(c, `font-size:${px(26)};color:${tone.soft};margin-top:${px(20)}`, s.source), 1, 'fade');
      },
      quote() {
        const c = column(); rule(c, 0, 160); words(c, s.text, big(Math.min(fit(s.text, 72), 72)) + ';line-height:1.35;font-weight:400', 0.15, 0.05);
        if (s.by) anim(el(c, `font-size:${px(36)};color:${tone.soft};margin-top:${px(44)}`, s.by), 1.1);
      },
      logo() {
        const c = column('center', 'center'); anim(logo(c, s.height || 420), 0.05, 'pop', 0.8); cue(0.2, 'logo');
        if (s.text) anim(el(c, `font-size:${px(44)};margin-top:${px(56)};line-height:1.4`, s.text), 0.6);
        if (s.url !== false) anim(el(c, `font-size:${px(38)};margin-top:${px(20)};color:${tone.soft}`, s.url || brand.url), 0.8, 'fade');
      },
      lower() { // a name strip for the bottom of other footage; use tone "clear" and --alpha
        const box = el(root, `position:absolute;left:${W * 0.06}px;bottom:${tall ? H * 0.2 : H * 0.1}px;background:${C.primary};color:${C.light};padding:${px(30)} ${px(44)};border-left:${px(8)} solid ${C.accent}`);
        live((t) => { const p = ease.inOut(clamp(t / 0.6)) * (1 - ease.inOut(clamp((t - s.duration + 0.5) / 0.5))); box.style.clipPath = `inset(0 ${(1 - p) * 100}% 0 0)`; });
        el(box, `font-size:${px(50)};font-weight:500;line-height:1.2`, s.title); if (s.text) el(box, `font-size:${px(34)};margin-top:${px(8)}`, s.text); cue(0.2, 'whoosh');
      },
      code() { // free scene: a file that defines draw(root, tools) and returns (t) => void
        const make = window.CODE[s.file]; const step = make(root, { W, H, U, px, el, ease, mix, clamp, tone, brand, scene: s, image, words, anim, live, cue }); if (step) live(step);
      },
    };
    if (!TYPES[s.type]) fail(`scene ${index + 1}: unknown type "${s.type}". Types: ${Object.keys(TYPES).join(', ')}`);
    TYPES[s.type]();
    return { root, steps, cues, ...s };
  }
  function fail(m) { throw new Error(m); }

  // Scenes overlap by their transition.
  let clock = 0;
  const scenes = spec.scenes.map((raw, i) => {
    const s = { duration: 3, tone: 'brand', transition: i ? 'fade' : 'cut', transitionTime: 0.5, ...raw };
    const over = s.transition === 'cut' ? 0 : s.transitionTime, sc = makeScene(s, i);
    sc.over = over; sc.start = Math.max(0, clock - over); clock = sc.start + s.duration; sc.end = clock; return sc;
  });
  const TRANS = {
    cut: () => {}, fade: (r, p) => { r.style.opacity = p; },
    slide: (r, p) => { r.style.transform = `translateX(${(1 - ease.inOut(p)) * 100}%)`; },
    up: (r, p) => { r.style.transform = `translateY(${(1 - ease.inOut(p)) * 100}%)`; },
    wipe: (r, p) => { r.style.clipPath = `inset(0 0 0 ${(1 - ease.inOut(p)) * 100}%)`; },
    iris: (r, p) => { r.style.clipPath = `circle(${ease.inOut(p) * 75}% at 50% 50%)`; },
  };
  scenes.forEach((s, i) => { if (!TRANS[s.transition]) fail(`scene ${i + 1}: unknown transition "${s.transition}". Use ${Object.keys(TRANS).join(', ')}`); });
  window.info = {
    duration: clock,
    cues: scenes.flatMap((s, i) => [...(i && s.transition !== 'cut' && s.transition !== 'fade' ? [{ t: s.start + s.over / 2, kind: 'whoosh', scene: i + 1 }] : []), ...s.cues.map((c) => ({ t: +(s.start + c.at).toFixed(3), kind: c.kind, scene: i + 1 }))]).filter((c) => c.t < clock).sort((a, b) => a.t - b.t),
  };
  window.seek = (t) => {
    scenes.forEach((s, i) => {
      const on = t >= s.start - 1e-6 && (t < s.end || i === scenes.length - 1);
      s.root.style.display = on ? 'block' : 'none'; if (!on) return;
      s.steps.forEach((f) => f(t - s.start));
      TRANS[s.transition](s.root, s.over ? clamp((t - s.start) / s.over) : 1);
    });
  };
  // Text that leaves the picture is a bug, so the renderer can ask for it.
  window.overflow = () => scenes.flatMap((s, i) => {
    window.seek(Math.max(s.start, s.end - s.over - 0.6)); const bad = [];
    s.root.querySelectorAll('*').forEach((e) => {
      if (e.children.length || !e.textContent.trim()) return; const r = e.getBoundingClientRect();
      if (r.width && (r.left < -2 || r.right > W + 2 || r.top < -2 || r.bottom > H + 2)) bad.push(e.textContent.trim().slice(0, 40));
    });
    return bad.length ? [`scene ${i + 1} (${s.type}): "${bad[0]}" runs out of the picture`] : [];
  });
  window.ready = (async () => {
    await Promise.all([300, 400, 500, 700].map((w) => document.fonts.load(`${w} 40px "${brand.font}"`, 'აბგ АБВ abc 123')));
    await Promise.all(images.map((i) => i.decode().catch(() => fail('cannot open the picture ' + decodeURIComponent(i.src.split('/').pop())))));
    window.seek(0);
  })();
})();
