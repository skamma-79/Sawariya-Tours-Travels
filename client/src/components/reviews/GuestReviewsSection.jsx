import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, MapPin, Pause, Play, Quote, Star } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { ApiErrorState, EmptyCatalogState, LoadingSkeletonGrid } from '../common/AsyncState';

function ReviewerAvatar({ name, avatar }) {
  const [failed, setFailed] = useState(false);
  const initials = name
    .split(/\s+/)
    .filter((word) => word && word !== '&')
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() || '')
    .join('');

  if (!avatar || failed) {
    return (
      <span className="review-avatar review-avatar-fallback" aria-hidden="true">
        {initials || 'ST'}
      </span>
    );
  }

  return (
    <img
      src={avatar}
      alt={name}
      width={44}
      height={44}
      className="review-avatar"
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}

export default function GuestReviewsSection({ reviews = [], loading = false, error = '', onRetry }) {
  const { t } = useLanguage();
  const sectionRef = useRef(null);
  const [visibleCount, setVisibleCount] = useState(() => {
    if (typeof window === 'undefined') return 3;
    if (window.innerWidth <= 680) return 1;
    if (window.innerWidth <= 1040) return 2;
    return 3;
  });
  const [index, setIndex] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [isInView, setIsInView] = useState(false);

  const total = reviews.length;

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mqSmall = window.matchMedia('(max-width: 680px)');
    const mqMid = window.matchMedia('(max-width: 1040px)');
    const syncCount = () => {
      if (mqSmall.matches) setVisibleCount(1);
      else if (mqMid.matches) setVisibleCount(2);
      else setVisibleCount(3);
    };
    syncCount();
    mqSmall.addEventListener?.('change', syncCount);
    mqMid.addEventListener?.('change', syncCount);
    return () => {
      mqSmall.removeEventListener?.('change', syncCount);
      mqMid.removeEventListener?.('change', syncCount);
    };
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || total <= 1) return undefined;
    if (typeof IntersectionObserver !== 'function') {
      setIsInView(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.target === el) setIsInView(entry.isIntersecting);
        });
      },
      { rootMargin: '120px 0px', threshold: 0.01 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [total]);

  // Duplicate head cards at the tail so the horizontal track wraps seamlessly forever.
  const loopSlides = useMemo(() => {
    if (!total) return [];
    const cloneCount = Math.min(visibleCount, total);
    return [...reviews, ...reviews.slice(0, cloneCount)];
  }, [reviews, total, visibleCount]);

  useEffect(() => {
    setIndex(0);
  }, [total]);

  useEffect(() => {
    if (isPaused || !isInView || total <= 1) return undefined;
    const timer = window.setInterval(() => {
      setAnimate(true);
      setIndex((current) => current + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPaused, isInView, total]);

  const handleTransitionEnd = () => {
    if (index >= total) {
      setAnimate(false);
      setIndex(0);
    }
  };

  useEffect(() => {
    if (!animate) {
      const frame = window.requestAnimationFrame(() => setAnimate(true));
      return () => window.cancelAnimationFrame(frame);
    }
    return undefined;
  }, [animate]);

  const goNext = () => {
    if (total <= 1) return;
    setAnimate(true);
    setIndex((current) => (current >= total ? 1 : current + 1));
  };

  const goPrev = () => {
    if (total <= 1) return;
    if (index === 0) {
      setAnimate(false);
      setIndex(total);
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          setAnimate(true);
          setIndex(total - 1);
        });
      });
      return;
    }
    setAnimate(true);
    setIndex((current) => current - 1);
  };

  const averageRating = useMemo(() => {
    if (!total) return null;
    const sum = reviews.reduce((acc, item) => acc + (Number(item.rating) || 5), 0);
    return (sum / total).toFixed(1);
  }, [reviews, total]);

  const displayIndex = total ? (index % total) + 1 : 0;

  return (
    <section ref={sectionRef} className="section reviews-showcase-section" aria-label="Guest reviews">
      <div className="container">
        <div className="reviews-showcase-head">
          <div>
            <div className="section-kicker">{t('reviews.kicker')}</div>
            <h2>{t('reviews.title')}</h2>
            <div className="reviews-summary-pills">
              {total > 0 && averageRating ? (
                <>
                  <span className="reviews-rating-pill">
                    <Star size={14} fill="currentColor" /> {averageRating} / 5
                  </span>
                  <span>{total}+ Verified Travellers</span>
                  <span>Across India &amp; Worldwide</span>
                </>
              ) : (
                <span>0 Verified Reviews</span>
              )}
            </div>
          </div>

          {total > 0 && (
          <div className="reviews-head-controls">
            <div className="reviews-slider-nav">
              <span className="reviews-live-badge" aria-live="polite">
                <i className={isPaused ? 'is-paused' : ''} />
                {String(displayIndex).padStart(2, '0')} / {String(total).padStart(2, '0')}
              </span>
              <button
                type="button"
                className="reviews-ctrl-btn"
                aria-label={isPaused ? 'Resume reviews slider' : 'Pause reviews slider'}
                onClick={() => setIsPaused((prev) => !prev)}
                title={isPaused ? 'Play' : 'Pause'}
              >
                {isPaused ? <Play size={15} /> : <Pause size={15} />}
              </button>
              <button
                type="button"
                className="reviews-ctrl-btn"
                aria-label="Previous review"
                onClick={goPrev}
              >
                <ChevronLeft size={17} />
              </button>
              <button
                type="button"
                className="reviews-ctrl-btn"
                aria-label="Next review"
                onClick={goNext}
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
          )}
        </div>

        {loading ? (
          <LoadingSkeletonGrid count={3} columns={3} compact />
        ) : error ? (
          <ApiErrorState message={error} onRetry={onRetry} />
        ) : !total ? (
          <EmptyCatalogState title="No verified guest reviews yet" />
        ) : (
        <div
          className="reviews-slider-viewport"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onFocusCapture={() => setIsPaused(true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setIsPaused(false);
          }}
        >
          <div
            className="reviews-slider-track"
            style={{
              '--visible-reviews': visibleCount,
              transform: `translate3d(-${(index * 100) / visibleCount}%, 0, 0)`,
              transition: animate ? 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)' : 'none'
            }}
            onTransitionEnd={handleTransitionEnd}
          >
            {loopSlides.map((review, slideIdx) => {
              const rating = Math.min(5, Math.max(1, Number(review.rating) || 5));
              return (
                <div className="reviews-slide-cell" key={`${review.id}-${slideIdx}`}>
                  <article className="review-luxury-card">
                    <div className="review-card-header">
                      <ReviewerAvatar name={review.name} avatar={review.avatar} />
                      <div className="review-person-meta">
                        <strong>{review.name}</strong>
                        <span><MapPin size={12} aria-hidden="true" /> {review.location || 'India'}</span>
                      </div>
                      <Quote size={18} className="review-quote-mark" aria-hidden="true" />
                    </div>

                    <div className="review-card-rating">
                      <div className="review-stars-row" aria-label={`${rating} out of 5 stars`}>
                        {Array.from({ length: 5 }, (_, starIdx) => (
                          <Star
                            key={starIdx}
                            size={14}
                            fill={starIdx < rating ? 'currentColor' : 'none'}
                            className={starIdx < rating ? 'star-filled' : 'star-empty'}
                          />
                        ))}
                      </div>
                      <span className="review-score-chip">{rating}.0 ★</span>
                    </div>

                    <blockquote className="review-card-quote">“{review.message}”</blockquote>

                    <div className="review-card-footer">
                      <span className="review-trip-chip">{review.trip}</span>
                      {review.highlight && <span className="review-highlight-tag">{review.highlight}</span>}
                    </div>
                  </article>
                </div>
              );
            })}
          </div>
        </div>
        )}
      </div>
    </section>
  );
}
