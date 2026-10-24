/**
 * The admin can pick any brand colour, but the same colour is used for link and
 * badge text on white and as the background of white-text buttons. A pale pick
 * (e.g. #d096eb) makes both unreadable, so the colour is darkened just enough to
 * reach the WCAG AA text contrast of 4.5:1 against white. Dark picks are unchanged.
 */

const MIN_CONTRAST = 4.5;

function parseHex(hex) {
  const m = String(hex || '').trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].split('').map((c) => c + c).join('') : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

const toHex = (rgb) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

function luminance([r, g, b]) {
  const lin = (v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export const contrastWithWhite = (rgb) => 1.05 / (luminance(rgb) + 0.05);

/** The colour itself if it is readable on white, otherwise the nearest darker shade that is. */
export function readableOnWhite(hex) {
  const rgb = parseHex(hex);
  if (!rgb) return null;
  let shade = rgb;
  for (let step = 0; step < 40 && contrastWithWhite(shade) < MIN_CONTRAST; step += 1) {
    shade = shade.map((v) => v * 0.95); // same hue, a little darker each step
  }
  return toHex(shade);
}

/** Applies the store's brand colour to the page, keeping it readable. */
export function applyBrandColor(hex) {
  const safe = readableOnWhite(hex);
  if (!safe) return;
  const root = document.documentElement.style;
  root.setProperty('--color-primary', safe);
  root.setProperty('--color-primary-hover', toHex(parseHex(safe).map((v) => v * 0.82)));
}

/** Back to the stylesheet's default brand colour (used by the admin, which keeps its own palette). */
export function resetBrandColor() {
  const root = document.documentElement.style;
  root.removeProperty('--color-primary');
  root.removeProperty('--color-primary-hover');
}
