import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Info, RotateCcw, XCircle } from 'lucide-react';

const parseStep = (raw, index) => {
  const match = raw.match(/^(Day\s*\d+(?:\s*[–-]\s*\d+)?)\s*:\s*(.+)$/i);
  if (match) {
    return { badge: match[1], text: match[2] };
  }
  return { badge: `Stop ${String(index + 1).padStart(2, '0')}`, text: raw };
};

export default function PackageItineraryDetails({
  pkg,
  variant = 'page',
  includedLabel = 'Inclusions',
  excludedLabel = 'Exclusions'
}) {
  const containerRef = useRef(null);
  const [inView, setInView] = useState(variant === 'compact');
  const [playKey, setPlayKey] = useState(0);
  const [activeStep, setActiveStep] = useState(0);
  const [autoAdvance, setAutoAdvance] = useState(true);

  const steps = pkg?.itinerary || [];

  useEffect(() => {
    if (variant === 'compact') {
      setInView(true);
      return undefined;
    }
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [variant, pkg?.slug]);

  useEffect(() => {
    setActiveStep(0);
    setAutoAdvance(true);
  }, [pkg?.slug]);

  useEffect(() => {
    if (!inView || !autoAdvance || steps.length <= 1) return undefined;
    const interval = window.setInterval(() => {
      setActiveStep((prev) => (prev + 1) % steps.length);
    }, 1500);
    return () => window.clearInterval(interval);
  }, [inView, autoAdvance, steps.length]);

  const handleReplay = () => {
    setPlayKey((k) => k + 1);
    setActiveStep(0);
    setAutoAdvance(true);
  };

  if (variant === 'compact') {
    return (
      <div className="itinerary-detail is-animated" key={pkg.slug}>
        <ol className="itinerary-timeline is-compact">
          {steps.map((raw, idx) => {
            const { badge, text } = parseStep(raw, idx);
            const isActive = activeStep === idx;
            const isPassed = idx < activeStep;
            return (
              <li
                key={`${pkg.slug}-${idx}`}
                className={`timeline-step ${isActive ? 'is-current' : ''} ${isPassed ? 'is-passed' : ''}`}
                style={{
                  '--step-delay': `${idx * 0.18}s`,
                  '--line-delay': `${idx * 0.18 + 0.09}s`
                }}
                onClick={() => {
                  setAutoAdvance(false);
                  setActiveStep(idx);
                }}
              >
                <span className="timeline-node" aria-hidden="true">
                  <i>{idx + 1}</i>
                </span>
                {idx < steps.length - 1 && (
                  <span className="timeline-connector" aria-hidden="true">
                    <i />
                  </span>
                )}
                <div className="timeline-content">
                  <span className="timeline-day-tag">{badge}</span>
                  <span className="timeline-text">{text}</span>
                </div>
              </li>
            );
          })}
        </ol>

        <div className="inclusion-columns is-animated">
          <div className="inclusion-group is-included">
            <strong>{includedLabel}</strong>
            {(pkg.inclusions || []).map((item, idx) => (
              <span key={item} style={{ '--item-delay': `${idx * 0.08 + 0.15}s` }}>
                <CheckCircle2 size={13} aria-hidden="true" /> {item}
              </span>
            ))}
          </div>
          <div className="inclusion-group is-excluded">
            <strong>{excludedLabel}</strong>
            {(pkg.exclusions || []).map((item, idx) => (
              <span key={item} style={{ '--item-delay': `${idx * 0.08 + 0.25}s` }}>
                <XCircle size={13} aria-hidden="true" /> {item}
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const SectionHeading = variant === 'page' ? 'h2' : 'h3';

  return (
    <div
      ref={containerRef}
      className={`grid-2 pkg-animated-panels ${inView ? 'is-animated' : ''}`}
      style={{ marginTop: '2rem', gap: '1.25rem' }}
      key={`${pkg.slug}-${playKey}`}
    >
      <div className="card pkg-panel-card">
        <div className="card-body">
          <div className="pkg-panel-head">
            <div>
              <SectionHeading>Day-Wise Itinerary</SectionHeading>
              <span className="pkg-panel-sub">Click any stop to inspect its route leg</span>
            </div>
            <button
              type="button"
              className="pkg-replay-btn"
              onClick={handleReplay}
              title="Replay route animation"
            >
              <RotateCcw size={13} /> Replay
            </button>
          </div>

          <ol className="itinerary-timeline">
            {steps.map((raw, idx) => {
              const { badge, text } = parseStep(raw, idx);
              const isCurrent = activeStep === idx;
              const isPassed = idx < activeStep;
              return (
                <li
                  key={`${pkg.slug}-${idx}`}
                  className={`timeline-step ${isCurrent ? 'is-current' : ''} ${isPassed ? 'is-passed' : ''}`}
                  style={{
                    '--step-delay': `${idx * 0.26}s`,
                    '--line-delay': `${idx * 0.26 + 0.13}s`
                  }}
                >
                  <button
                    type="button"
                    className="timeline-step-btn"
                    onClick={() => {
                      setAutoAdvance(false);
                      setActiveStep(idx);
                    }}
                    aria-current={isCurrent ? 'step' : undefined}
                  >
                    <span className="timeline-node" aria-hidden="true">
                      <i>{idx + 1}</i>
                    </span>
                    {idx < steps.length - 1 && (
                      <span className="timeline-connector" aria-hidden="true">
                        <i />
                      </span>
                    )}
                    <span className="timeline-content">
                      <span className="timeline-day-tag">{badge}</span>
                      <span className="timeline-text">{text}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      <div className="card pkg-panel-card">
        <div className="card-body">
          <div className="pkg-inc-exc-block">
            <SectionHeading>{includedLabel}</SectionHeading>
            <ul className="pkg-check-list is-included">
              {(pkg.inclusions || []).map((item, idx) => (
                <li key={item} style={{ '--item-delay': `${idx * 0.09 + 0.12}s` }}>
                  <span className="pkg-check-icon"><CheckCircle2 size={15} /></span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pkg-inc-exc-block" style={{ marginTop: '1.35rem' }}>
            <SectionHeading>{excludedLabel}</SectionHeading>
            <ul className="pkg-check-list is-excluded">
              {(pkg.exclusions || []).map((item, idx) => (
                <li key={item} style={{ '--item-delay': `${idx * 0.09 + 0.28}s` }}>
                  <span className="pkg-check-icon"><XCircle size={15} /></span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {Array.isArray(pkg.goodToKnow) && pkg.goodToKnow.length > 0 && (
            <div className="pkg-inc-exc-block pkg-good-to-know" style={{ marginTop: '1.35rem' }}>
              <SectionHeading>Good to Know</SectionHeading>
              <ul className="pkg-check-list is-notes">
                {pkg.goodToKnow.map((item, idx) => (
                  <li key={item} style={{ '--item-delay': `${idx * 0.08 + 0.35}s` }}>
                    <span className="pkg-check-icon"><Info size={15} /></span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
