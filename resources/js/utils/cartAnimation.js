// Keep just one flight in progress, even on repeated quick adds.
let flight;
let feedback;

export function triggerCartAnimation({ startX, startY, imageUrl, count = 1, type } = {}) {
  flight?.cancel();
  feedback?.cancel();
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const bag = document.getElementById('cart-btn-desktop');
  if (!bag?.animate) return;
  const rect = bag.getBoundingClientRect();
  if (!rect.width || rect.bottom <= 0) return;

  const acknowledge = () => {
    feedback = bag.animate([{ scale: '1' }, { scale: '1.09' }, { scale: '1' }],
      { duration: 260, easing: 'ease-in-out' });
  };

  const dx = rect.left + rect.width / 2 - startX;
  const dy = rect.top + rect.height / 2 - startY;
  const distance = Math.hypot(dx, dy);
  if (type === 'subtract' || !Number.isFinite(distance) || distance < 80) {
    acknowledge();
    return;
  }

  const tile = document.createElement('div');
  tile.className = 'bag-preview';
  tile.setAttribute('aria-hidden', 'true');
  tile.style.left = startX + 'px';
  tile.style.top = startY + 'px';
  tile.textContent = '+' + count;
  if (imageUrl) {
    const photo = new Image();
    photo.alt = '';
    photo.onerror = () => photo.remove();
    photo.src = imageUrl;
    tile.append(photo);
  }
  document.body.append(tile);

  // Sample a shallow arc using only compositor-friendly properties.
  const frames = Array.from({ length: 25 }, (_, index) => {
    const t = index / 24;
    const lift = Math.sin(Math.PI * t) * Math.min(82, startY * .25);
    return {
      transform: `translate3d(${dx * t}px, ${dy * t - lift}px, 0) scale(${.78 + .42 * Math.sin(Math.PI * t) - .56 * t})`,
      opacity: Math.min(1, t * 12, (1 - t) * 6),
    };
  });
  flight = tile.animate(frames, {
    duration: Math.min(610, 350 + distance * .3),
    easing: 'cubic-bezier(.32,0,.46,1)',
  });
  flight.oncancel = () => tile.remove();
  flight.onfinish = () => {
    tile.remove();
    acknowledge();
  };
}
