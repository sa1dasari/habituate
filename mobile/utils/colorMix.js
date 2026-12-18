/** Linear RGB mix between two hex colors, t in [0,1]. Shared by every glide
 * control's colour crossfade (FloatingTabBar, GlideSegmentedControl). */
export function mixHexColor(from, to, t) {
  const parse = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const [fr, fg, fb] = parse(from);
  const [tr, tg, tb] = parse(to);
  const clamp = (v) => Math.round(Math.min(255, Math.max(0, v)));
  const r = clamp(fr + (tr - fr) * t);
  const g = clamp(fg + (tg - fg) * t);
  const b = clamp(fb + (tb - fb) * t);
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}
