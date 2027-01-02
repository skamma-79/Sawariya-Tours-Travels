import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event) => setReduced(Boolean(event.matches));
    setReduced(Boolean(mq.matches));
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', handleChange);
      return () => mq.removeEventListener('change', handleChange);
    }
    mq.addListener(handleChange);
    return () => mq.removeListener(handleChange);
  }, []);

  return reduced;
}

function useViewportSlideIndex(containerRef, slideCount, intervalMs) {
  const [tick, setTick] = useState(0);
  const [inView, setInView] = useState(false);
  const [hasEnteredView, setHasEnteredView] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    setTick(0);
  }, [slideCount]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || slideCount <= 1) return undefined;
    if (typeof IntersectionObserver !== 'function') {
      setInView(true);
      setHasEnteredView(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.target === el) {
            setInView(entry.isIntersecting);
            if (entry.isIntersecting) setHasEnteredView(true);
          }
        });
      },
      { rootMargin: '150px 0px', threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [containerRef, slideCount]);

  useEffect(() => {
    if (!inView || reducedMotion || slideCount <= 1) return undefined;
    const timer = window.setInterval(() => {
      setTick((prev) => (prev + 1) % slideCount);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [inView, reducedMotion, slideCount, intervalMs]);

  return {
    activeIndex: slideCount > 0 ? tick % slideCount : 0,
    hasEnteredView
  };
}

export function CircuitCardMedia({ circuit, gallery = [], index = 0 }) {
  const cardRef = useRef(null);
  const { activeIndex: activePhotoIndex, hasEnteredView } = useViewportSlideIndex(cardRef, gallery.length, 2500);
  const activePhoto = gallery[activePhotoIndex] || gallery[0] || { label: circuit.title, src: '/images/home/agra-taj-mahal.webp' };
  const renderGallery = hasEnteredView ? gallery : gallery.slice(0, 1);

  return (
    <>
      <div className="circuit-media-stage" ref={cardRef}>
        {renderGallery.map((photo, photoIdx) => (
          <img
            key={`${circuit.title}-${photo.label}`}
            src={photo.src}
            alt={`${circuit.title} — ${photo.label}`}
            width={630}
            height={760}
            className={`circuit-slide-img ${photoIdx === activePhotoIndex ? 'is-active' : ''}`}
            loading="lazy"
            fetchpriority={photoIdx === activePhotoIndex ? undefined : 'low'}
            decoding="async"
          />
        ))}
      </div>
      <span className="circuit-number">{String(index + 1).padStart(2, '0')}</span>
      <span className="duration-chip">{circuit.days}</span>
      <div className="circuit-content">
        <div className="circuit-slide-meta">
          <span className="circuit-place-tag">{activePhoto.label}</span>
          {gallery.length > 1 && (
            <span className="circuit-dots" aria-hidden="true">
              {gallery.map((photo, dotIdx) => (
                <i key={photo.label} className={dotIdx === activePhotoIndex ? 'is-active' : ''} />
              ))}
            </span>
          )}
        </div>
        {circuit.__contentSlot}
      </div>
    </>
  );
}

export function PackageCardMedia({
  pkg,
  slides = [],
  variant = 'home',
  categoryLabel = '',
  children = null
}) {
  const mediaRef = useRef(null);
  const { activeIndex, hasEnteredView } = useViewportSlideIndex(mediaRef, slides.length, 1600);
  const activeSlide = slides[activeIndex] || slides[0] || {
    city: pkg?.title || 'India',
    src: pkg?.heroImage || '/images/home/agra-taj-mahal.webp',
    alt: pkg?.title || 'India Tour'
  };
  const renderSlides = hasEnteredView ? slides : slides.slice(0, 1);

  if (variant === 'catalog') {
    if (!slides.length) return null;
    return (
      <Link
        ref={mediaRef}
        to={`/packages/${pkg.slug}`}
        className="pkg-catalog-media"
        aria-label={`View ${pkg.title}${activeSlide?.city ? ` — ${activeSlide.city}` : ''}`}
        data-active-city={activeSlide?.city || ''}
        data-slide-count={slides.length}
      >
        {renderSlides.map((slide, idx) => (
          <img
            key={`${pkg.slug}-${slide.city}-${idx}`}
            src={slide.src}
            alt={slide.alt}
            width={640}
            height={360}
            className={`pkg-slide-img ${idx === activeIndex ? 'is-active' : ''}`}
            data-city={slide.city}
            loading="lazy"
            fetchpriority={idx === activeIndex ? undefined : 'low'}
            decoding="async"
          />
        ))}
        <span className="pkg-catalog-category">{categoryLabel || pkg.category}</span>
        <span className="pkg-catalog-duration">{(pkg.duration || '').split(' / ')[0]}</span>
        {activeSlide && (
          <div className="package-slide-meta pkg-catalog-slide-meta">
            <span className="circuit-place-tag">
              {activeSlide.city}
              {slides.length > 1 ? ` · ${activeIndex + 1}/${slides.length}` : ''}
            </span>
            {slides.length > 1 && (
              <span className="circuit-dots" aria-hidden="true">
                {slides.map((slide, dotIdx) => (
                  <i
                    key={`${slide.city}-${dotIdx}`}
                    className={dotIdx === activeIndex ? 'is-active' : ''}
                  />
                ))}
              </span>
            )}
          </div>
        )}
      </Link>
    );
  }

  return (
    <div className="package-image" ref={mediaRef}>
      <Link
        to={`/packages/${pkg.slug}`}
        className="package-image-link"
        aria-label={`View details for ${pkg.title}`}
        data-active-city={activeSlide.city}
        data-slide-count={slides.length}
      >
        {renderSlides.map((photo, photoIdx) => (
          <img
            key={`${pkg.slug}-${photo.city}-${photoIdx}`}
            src={photo.src}
            alt={photo.alt}
            width={640}
            height={360}
            className={`package-slide-img ${photoIdx === activeIndex ? 'is-active' : ''}`}
            data-city={photo.city}
            loading="lazy"
            fetchpriority={photoIdx === activeIndex ? undefined : 'low'}
            decoding="async"
          />
        ))}
        <span className="package-category">{categoryLabel || pkg.category}</span>
        <span className="duration-chip">{pkg.duration.split(' / ')[0]}</span>
        <div className="package-slide-meta">
          <span className="circuit-place-tag">
            {activeSlide.city}
            {slides.length > 1 ? ` · ${activeIndex + 1}/${slides.length}` : ''}
          </span>
          {slides.length > 1 && (
            <span className="circuit-dots" aria-hidden="true">
              {slides.map((photo, dotIdx) => (
                <i
                  key={`${photo.city}-${dotIdx}`}
                  className={dotIdx === activeIndex ? 'is-active' : ''}
                />
              ))}
            </span>
          )}
        </div>
      </Link>
      {children}
    </div>
  );
}
