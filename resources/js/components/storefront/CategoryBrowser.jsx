import { titleCase } from '../../utils/titleCase';
import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { responsiveImageProps } from '../../utils/responsiveImage';

export default function CategoryBrowser() {
  const { data } = useQuery({
    queryKey: ['categories-marquee'],
    queryFn: () => fetch('/api/categories').then((res) => res.json()),
    staleTime: 10 * 60_000,
  });
  const categories = (data?.data || [])
    .filter((c) => c?.slug && c.is_visible !== false && c.products_count > 0);
  const rail = useRef(null);
  const [overflow, setOverflow] = useState(false);
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const loop = overflow && !reduced;
  const resumeAt = useRef(0);

  useEffect(() => {
    const list = rail.current;
    if (!list) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      const last = list.children[categories.length - 1];
      setOverflow(last.offsetLeft + last.offsetWidth > list.clientWidth + 1);
      setReduced(motion.matches);
    };
    const observer = new ResizeObserver(update);
    observer.observe(list);
    motion.addEventListener('change', update);
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', update);
    };
  }, [categories.length]);

  useEffect(() => {
    const list = rail.current;
    if (!list || !loop) return;
    const hover = window.matchMedia('(hover: hover)');
    let frame, previous, fraction = 0;
    const tick = now => {
      const elapsed = Math.min(50, now - previous);
      previous = now;
      if (now >= resumeAt.current && !list.matches(':active') && !list.querySelector(':focus-visible') &&
          !(hover.matches && list.matches(':hover'))) {
        // Carry fractional pixels across frames on browsers that round scrollLeft.
        fraction += elapsed * 0.032;
        if (fraction >= 1) {
          const width = list.children[categories.length].offsetLeft;
          list.scrollLeft = (list.scrollLeft + Math.floor(fraction)) % width;
          fraction %= 1;
        }
      }
      frame = requestAnimationFrame(tick);
    };
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) {
        previous = performance.now();
        frame = requestAnimationFrame(tick);
      }
    });
    observer.observe(list);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [loop, categories.length]);

  if (!categories.length) return null;

  function hold() {
    resumeAt.current = performance.now() + 2500;
  }

  function move(direction) {
    hold();
    const list = rail.current;
    const step = list.children[1].offsetLeft;
    const distance = direction * Math.max(1, Math.floor(list.clientWidth / step)) * step;
    const end = list.scrollWidth - list.clientWidth;
    if (loop) {
      const width = list.children[categories.length].offsetLeft;
      if (list.scrollLeft + distance < 0) list.scrollLeft += width;
      if (list.scrollLeft + distance > end) list.scrollLeft -= width;
    } else if (direction < 0 && list.scrollLeft < 1) {
      list.scrollLeft = end;
      return;
    } else if (direction > 0 && list.scrollLeft >= end - 1) {
      list.scrollLeft = 0;
      return;
    }
    list.scrollBy({ left: distance, behavior: reduced ? 'instant' : 'smooth' });
  }

  return (
    <section className="category-browser" aria-labelledby="category-heading">
      <div className="store-content">
        <div className="category-heading">
          <div>
            <span className="category-kicker">Shop by category</span>
            <h2 id="category-heading">Find Your <em>Skin Essentials</em></h2>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/shop" className="inline-flex items-center gap-2 text-sm font-semibold mr-auto sm:mr-5">
              All categories <ArrowRight size={16} aria-hidden="true" />
            </Link>
            {overflow && categories.length > 1 && <>
              <button aria-label="Previous categories" onClick={() => move(-1)}><ChevronLeft size={18} /></button>
              <button aria-label="Next categories" onClick={() => move(1)}><ChevronRight size={18} /></button>
            </>}
          </div>
        </div>
      </div>
      <ul ref={rail} className="category-rail" data-overflow={overflow}
          onTouchStart={hold} onTouchMove={hold} onTouchEnd={hold} onWheel={hold}>
          {(loop ? categories.concat(categories) : categories).map(({ id, slug, name, product_image, products_count: count }, index) => {
            const copy = index >= categories.length;
            return (
              <li key={`${id}-${copy}`} aria-hidden={copy}>
                <Link tabIndex={copy ? -1 : undefined} to={`/shop?category=${encodeURIComponent(slug)}`}>
                  <span className="category-preview" aria-hidden="true">
                    {product_image ? (
                      <img {...responsiveImageProps(product_image, '64px')} width="64" height="64" alt="" loading="lazy" decoding="async" />
                    ) : name.charAt(0)}
                  </span>
                  <ArrowUpRight className="category-arrow" size={17} aria-hidden="true" />
                  <strong>{titleCase(name)}</strong>
                  <span className="category-count">{count} {count === 1 ? 'product' : 'products'}</span>
                </Link>
              </li>
            );
          })}
      </ul>
    </section>
  );
}
