// The fade behind the text on a full-bleed hero image: strongest on the text's
// side, clear on the other. Light text gets a dark fade, dark text a light one.
const STOPS = {
  left: [[0.86, 0], [0.74, 32], [0.5, 58], [0.14, 80], [0, 100]],
  center: [[0.2, 0], [0.66, 28], [0.72, 50], [0.66, 72], [0.2, 100]],
};

export function heroScrim(position = 'left', tone = 'light') {
  const rgb = tone === 'dark' ? '255 255 255' : '11 6 16';
  const direction = position === 'right' ? 'to left' : 'to right';
  const stops = position === 'center' ? STOPS.center : STOPS.left;
  return `linear-gradient(${direction}, ${stops.map(([a, at]) => `rgb(${rgb} / ${a}) ${at}%`).join(', ')})`;
}
