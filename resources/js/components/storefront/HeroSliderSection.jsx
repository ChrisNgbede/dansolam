import { titleCase } from '../../utils/titleCase';
import { heroScrim } from '../../utils/heroScrim';
import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';

export default function HeroSliderSection({ banners = [], settings = {}, isLoading = false }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef(null);

  const slides = Array.isArray(banners) ? banners : [];
  const activeSlide = slides[currentIndex] || slides[0] || {};
  // Hero image ring: gallery entries set in Admin → Hero, each with its own link.
  const ringImages = (activeSlide?.gallery || []).filter((item) => item?.image_url);

  // A few images fan open like a hand of cards; more images close the fan into a
  // full circle (60° of sweep per card, capped at 360°).
  const ringSweep = Math.min(360, ringImages.length * 60);
  const isFullCircle = ringSweep >= 360;
  const ringAngle = (index) => (isFullCircle
    ? (360 / ringImages.length) * index
    : (index - (ringImages.length - 1) / 2) * (ringSweep / Math.max(1, ringImages.length - 1)));

  const isFullBleed = activeSlide.layout_mode === 'full';
  // Set per slide in Admin → Hero, because each full-bleed image leaves room in a different place.
  const textPosition = activeSlide.text_position || 'left';
  const textTone = activeSlide.text_tone || 'light';
  const darkText = isFullBleed && textTone === 'dark';
  const centred = isFullBleed && textPosition === 'center';
  const fullBleedPlacement = { left: 'max-w-3xl', center: 'max-w-3xl self-center items-center text-center', right: 'max-w-2xl self-end' }[textPosition];
  const hasStat = activeSlide.top_kicker && activeSlide.show_highlights !== false;
  const isFirstSlide = currentIndex === 0;
  const storeName = settings.ecommerce_name || 'Dansolam';
  const storeTagline = settings.brand_tagline || settings.tagline || '100% organic body creams, oils, scrubs and soaps.';

  // Autoplay rotation every 7 seconds when more than 1 slide exists
  useEffect(() => {
    if (slides.length <= 1 || isPaused) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, 7000);
    return () => clearInterval(interval);
  }, [slides.length, isPaused]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (slides.length <= 1) return;
      if (e.key === 'ArrowRight') setCurrentIndex((p) => (p + 1) % slides.length);
      if (e.key === 'ArrowLeft') setCurrentIndex((p) => (p === 0 ? slides.length - 1 : p - 1));
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [slides.length]);

  const handlePrev = (e) => {
    e?.stopPropagation();
    setCurrentIndex((prev) => (prev === 0 ? slides.length - 1 : prev - 1));
  };

  const handleNext = (e) => {
    e?.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % slides.length);
  };

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (!touchStartX.current) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (diff > 50) handleNext();
    else if (diff < -50) handlePrev();
    touchStartX.current = null;
  };

  // Same height as the banner layout so nothing below jumps when banners arrive (CLS).
  const placeholderHeight = 'min-h-[580px] sm:min-h-[660px]';

  if (isLoading && slides.length === 0) {
    return (
      <section role="status" aria-label="Loading" className={`relative w-full overflow-hidden bg-[#F6F5F7] dark:bg-[#141216] grid place-items-center ${placeholderHeight}`}>
        <span className="page-spinner" aria-hidden="true" />
      </section>
    );
  }

  if (slides.length === 0) {
    return (
      <section className="relative w-full overflow-hidden bg-gradient-to-br from-[#5D3E85] via-[#4A2B68] to-[#2A1740] text-white">
        <div className={`relative z-10 max-w-7xl mx-auto px-6 sm:px-12 pt-32 sm:pt-40 pb-20 sm:pb-28 ${placeholderHeight} flex flex-col justify-center gap-6`}>
          <h1 className="font-extrabold text-[38px] sm:text-[48px] lg:text-[60px] leading-[1.1] max-w-3xl">
            {storeName}
          </h1>
          <p className="text-base sm:text-lg text-white/85 max-w-[44ch] leading-relaxed">
            {storeTagline}
          </p>
          <div className="pt-1">
            <Link
              to="/shop"
              className="inline-flex items-center gap-2.5 px-8 py-4 rounded-full bg-[#C9166F] hover:bg-[#EC268F] text-white font-bold text-sm shadow-xl transition-all btn-spring border border-white/20"
            >
              <span>Shop now</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={`group relative overflow-hidden w-full transition-all duration-1000 ease-out ${
        isFullBleed ? 'min-h-[min(76svh,780px)] flex items-center' : 'min-h-[580px] sm:min-h-[660px]'
      }`}
    >
      {/* Full-bleed subtle top-right ambient glow */}
      <div
        className="fixed top-0 right-0 w-[950px] h-[950px] rounded-full pointer-events-none z-0 blur-3xl opacity-75 -translate-y-1/3 translate-x-1/4"
        style={{ background: 'radial-gradient(circle, rgba(236,38,143,0.20) 0%, rgba(93,62,133,0.16) 42%, transparent 70%)' }}
      />

      {/* FULL BLEED BACKGROUND LAYER (Growing into full view or shrinking away smoothly) */}
      <div
        className={`absolute inset-0 z-0 transition-all duration-1000 ease-out ${
          isFullBleed
            ? 'opacity-100 scale-100 pointer-events-auto'
            : 'opacity-0 scale-95 pointer-events-none'
        }`}
      >
        {activeSlide.image_url && (
          <img
            key={`bg-${activeSlide.id}-${currentIndex}`}
            src={activeSlide.image_url}
            alt={activeSlide.title || 'Hero Campaign'}
            width="1600"
            height="900"
            loading={isFirstSlide ? 'eager' : 'lazy'}
            fetchPriority={isFirstSlide && isFullBleed ? 'high' : 'auto'}
            decoding="async"
            className="w-full h-full object-cover object-center transition-transform duration-1000 ease-out"
          />
        )}
        
        {/* Fade on the text's side only; phones add an even wash because the text spans the image. */}
        <div className="absolute inset-0" style={{ background: heroScrim(textPosition, textTone) }} />
        <div className={`absolute inset-0 md:hidden ${darkText ? 'bg-white/50' : 'bg-[#0B0610]/40'}`} />
      </div>

      {/* MAIN CONTAINER CONTENT */}
      <div
        className={`relative z-10 px-6 sm:px-12 max-w-7xl mx-auto w-full transition-all duration-700 ${
          isFullBleed
            // Kept short of the screen height so the next section shows below the hero.
            ? 'flex flex-col justify-center pt-[clamp(6.75rem,17svh,9.5rem)] pb-20'
            : 'pt-28 sm:pt-36 pb-20 sm:pb-28 grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-8 sm:gap-12 lg:gap-16 items-center'
        }`}
      >
        {/* Left Column Text & CTAs (Fades & translates smoothly between slides) */}
        <div
          key={`text-${activeSlide.id}-${currentIndex}`}
          className={`hero-copy flex flex-col transition-all duration-500 animate-in fade-in slide-in-from-left-4 ${
            isFullBleed ? `${fullBleedPlacement} gap-[clamp(1rem,2.8svh,1.75rem)] ${darkText ? 'text-[#221B2B]' : 'text-white'}` : 'gap-5 sm:gap-8'
          }`}
        >
          {activeSlide.eyebrow && activeSlide.show_eyebrow !== false && (
            <span
              className={`${centred ? 'self-center' : 'self-start'} px-4 py-1.5 rounded-full text-[13px] font-bold ${
                darkText
                  ? 'border border-[#5D3E85]/50 text-[#4A2B68] bg-white/60'
                  : isFullBleed
                  ? 'border border-[#E5C158]/70 text-[#E5C158] bg-[#E5C158]/20 backdrop-blur-md shadow-sm'
                  : 'border border-[#5D3E85]/40 dark:border-[#E5C158]/40 text-[#5D3E85] dark:text-[#E5C158] bg-[#5D3E85]/5 dark:bg-[#E5C158]/10'
              }`}
            >
              {activeSlide.eyebrow}
            </span>
          )}

          <h1
            className={`font-extrabold leading-[1.1] tracking-[-0.02em] ${
              isFullBleed ? 'text-[clamp(1.75rem,min(8.4vw,6svh),3.5rem)] text-balance! ' + (darkText ? 'text-[#221B2B]' : 'text-white [text-shadow:_0_2px_12px_rgba(0,0,0,0.65)]') : 'text-[clamp(1.875rem,9vw,2.5rem)] sm:text-[48px] lg:text-[60px] text-[#221B2B] dark:text-[#F3EFF6]'
            }`}
          >
            {titleCase(activeSlide.title)}{' '}
            {activeSlide.accent_title && (
              <>
                <br />
                <span className={`${darkText ? 'text-[#5D3E85]' : isFullBleed ? 'text-[#E5C158] [text-shadow:_0_2px_12px_rgba(0,0,0,0.65)]' : 'text-[#221B2B] dark:text-[#F3EFF6]'}`}>
                  {titleCase(activeSlide.accent_title)}
                </span>
              </>
            )}
          </h1>

          {activeSlide.subtitle && (
            <p
              className={`text-sm sm:text-[17px] leading-[1.65] max-w-[44ch] ${
                darkText ? 'text-[#221B2B] font-medium' : isFullBleed ? 'text-white/95 font-medium [text-shadow:_0_1px_8px_rgba(0,0,0,0.6)]' : 'text-[#5C5566] dark:text-[#C9BED4]'
              }`}
            >
              {activeSlide.subtitle}
            </p>
          )}

          {/* Action CTAs */}
          <div className={`hero-actions flex flex-wrap items-center gap-3 sm:gap-3.5 pt-1 ${centred ? 'justify-center' : ''}`}>
            <Link
              to={activeSlide.link_url || '/shop'}
              className={`${isFullBleed ? 'px-7 py-3.5' : 'px-8.5 py-4.5'} rounded-full bg-[#C9166F] hover:bg-[#EC268F] text-white font-bold text-sm shadow-xl flex items-center gap-2.5 transition-all btn-spring border border-white/20`}
            >
              <span>{activeSlide.primary_cta_label || 'Shop new arrivals'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            {activeSlide.secondary_cta_label && (
              <Link
                to={activeSlide.secondary_cta_url || '/pages/about-us'}
                className={`${isFullBleed ? 'px-6.5 py-3.5' : 'px-7.5 py-4.5'} rounded-full font-semibold text-sm transition-all btn-spring ${
                  darkText
                    ? 'border-2 border-[#221B2B]/50 bg-white/50 text-[#221B2B] hover:bg-[#221B2B] hover:text-white'
                    : isFullBleed
                    ? 'border-2 border-white/60 bg-black/35 hover:bg-white hover:text-[#221B2B] text-white backdrop-blur-md shadow-md'
                    : 'border border-black/15 dark:border-white/24 text-[#221B2B] dark:text-[#F3EFF6] hover:bg-black/5 dark:hover:bg-white/10'
                }`}
              >
                {activeSlide.secondary_cta_label}
              </Link>
            )}

            {hasStat && isFullBleed && (
              <div className={`max-sm:hidden flex flex-col gap-1 pl-5 ml-1.5 border-l text-left ${darkText ? 'border-[#221B2B]/30 text-[#221B2B]' : 'border-white/35 text-white [text-shadow:_0_1px_6px_rgba(0,0,0,0.5)]'}`}>
                <span className="text-lg font-extrabold tracking-tight leading-none">{activeSlide.top_kicker}</span>
                <span className="text-xs font-medium leading-tight">{activeSlide.top_text}</span>
              </div>
            )}
          </div>

          {/* Stats row (only when provided by the banner); full-bleed slides show it beside the buttons. */}
          {hasStat && !isFullBleed && (
          <div className="flex items-center gap-8 pt-6.5 border-t border-black/8 dark:border-white/12">
            <div className="flex flex-col gap-1">
              <span className="text-[26px] font-extrabold tracking-tight leading-none text-[#221B2B] dark:text-[#F3EFF6]">
                {activeSlide.top_kicker}
              </span>
              <span className="text-xs text-[#5C5566] dark:text-[#9C90A9]">
                {activeSlide.top_text}
              </span>
            </div>
          </div>
          )}
        </div>

        {/* Right Column Hero Portrait & Floating Card (Default Split Layout Mode) */}
        {/* Animate shrink/grow when transitioning layout mode */}
        <div
          className={`relative transition-all duration-1000 ease-out ${
            isFullBleed
              ? 'opacity-0 scale-75 translate-x-12 pointer-events-none hidden lg:block invisible h-0 overflow-hidden'
              : 'opacity-100 scale-100 translate-x-0 pointer-events-auto block'
          }`}
        >
          {/* Hero image container without any borders or shadows as requested */}
          <div className={`relative h-[105vw] sm:h-[580px] lg:h-[620px] rounded-[36px] sm:rounded-[44px] ${ringImages.length > 1 ? 'overflow-visible' : 'overflow-hidden bg-white dark:bg-[#1E1528]'}`}>
            {ringImages.length > 1 ? (
              // Admin-set gallery: cards fan out evenly into a ring.
              <div
                key={`ring-${activeSlide.id}-${currentIndex}`}
                className="hero-ring absolute inset-0 grid place-items-center"
                style={{ '--ring-count': ringImages.length }}
                data-ring-shape={isFullCircle ? 'circle' : 'fan'}
              >
                {ringImages.map((item, i) => (
                  <Link
                    key={`${item.image_url}-${i}`}
                    to={item.link_url || activeSlide.ctaLink || '/shop'}
                    aria-label={item.label || `Hero image ${i + 1}`}
                    className="hero-ring__card"
                    style={{ '--i': i, '--a': `${ringAngle(i)}deg` }}
                  >
                    <img
                      src={item.image_url}
                      alt={item.label || ''}
                      loading={isFirstSlide && i < 3 ? 'eager' : 'lazy'}
                      decoding="async"
                      width="260"
                      height="260"
                      className="w-full h-full object-cover"
                    />
                  </Link>
                ))}
              </div>
            ) : activeSlide.image_url && (
            <img
              key={`fg-${activeSlide.id}-${currentIndex}`}
              src={activeSlide.image_url}
              alt={activeSlide.title || 'Hero Portrait'}
              width="800"
              height="1000"
              loading={isFirstSlide ? 'eager' : 'lazy'}
              fetchPriority={isFirstSlide && !isFullBleed ? 'high' : 'auto'}
              decoding="async"
              className="hero-photo-pop w-full h-full object-cover object-center transition-all duration-700 ease-out hover:scale-105"
            />
            )}
          </div>

          {/* Floating highlight card: travels slowly around the image card's edge */}
          {activeSlide.bottom_kicker && activeSlide.show_highlights !== false && (
            <div className="hero-orbit" aria-hidden="false">
              <div className="hero-orbit__card w-40 sm:w-44 bg-white/95 dark:bg-[#17101F]/90 backdrop-blur-xl rounded-[18px] px-3.5 py-2.5 shadow-lg flex flex-col gap-0.5 text-left">
                {activeSlide.bottom_text && (
                  <span className="text-[11px] font-extrabold text-[#5D3E85] dark:text-[#E5C158] truncate">
                    {activeSlide.bottom_text}
                  </span>
                )}
                <span className="text-[13px] font-bold text-[#221B2B] dark:text-[#F3EFF6] truncate leading-tight">
                  {titleCase(activeSlide.bottom_kicker)}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Slide Navigation: Left / Right Caret Buttons (appear on hover, centered on edges) */}
      {slides.length > 1 && (
        <>
          {/* Left Caret */}
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous slide"
            className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-30 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/80 dark:bg-[#1E1528]/80 backdrop-blur-xl shadow-lg border border-white/30 dark:border-white/10 flex items-center justify-center text-[#221B2B] dark:text-[#F3EFF6] opacity-0 group-hover:opacity-100 transition-all duration-300 cursor-pointer hover:bg-white dark:hover:bg-[#1E1528] hover:scale-110 hover:shadow-xl"
          >
            <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>

          {/* Right Caret */}
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next slide"
            className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-30 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/80 dark:bg-[#1E1528]/80 backdrop-blur-xl shadow-lg border border-white/30 dark:border-white/10 flex items-center justify-center text-[#221B2B] dark:text-[#F3EFF6] opacity-0 group-hover:opacity-100 transition-all duration-300 cursor-pointer hover:bg-white dark:hover:bg-[#1E1528] hover:scale-110 hover:shadow-xl"
          >
            <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>

          {/* Dot Indicators (bottom center) */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 bg-black/30 backdrop-blur-md px-4 py-2 rounded-full border border-white/10 shadow-lg">
            {slides.map((s, idx) => (
              <button
                key={s.id || idx}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={`transition-all duration-300 rounded-full cursor-pointer ${
                  idx === currentIndex
                    ? 'w-6 h-2 bg-[#EC268F]'
                    : 'w-2 h-2 bg-white/40 hover:bg-white/70'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
