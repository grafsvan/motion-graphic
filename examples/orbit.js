// A free scene. draw() builds the elements once and returns a function of time.
function draw(root, { W, H, U, el, clamp, ease, tone, words, cue }) {
  const dots = Array.from({ length: 24 }, () => el(root, `position:absolute;left:0;top:0;width:${18 * U}px;height:${18 * U}px;border-radius:50%;background:${tone.rule}`));
  words(root, root && 'ხელით\nნაკეთი', `position:absolute;left:0;right:0;top:${H / 2 - 110 * U}px;text-align:center;font-size:${92 * U}px;line-height:1.2;font-weight:500`, 0.4);
  cue(0.4, 'whoosh');
  return (t) => dots.forEach((d, i) => {
    const p = ease.out(clamp((t - i * 0.03) / 0.9)), angle = (i / dots.length) * Math.PI * 2 + t * 0.35, r = 360 * U * p;
    d.style.transform = `translate(${W / 2 + Math.cos(angle) * r - 9 * U}px, ${H / 2 + Math.sin(angle) * r - 9 * U}px) scale(${p})`;
  });
}
