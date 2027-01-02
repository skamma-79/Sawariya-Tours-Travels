import { useEffect, useRef, useState } from 'react';
import {
  Award,
  CarFront,
  Compass,
  Headphones,
  Lock,
  Pause,
  Play,
  ReceiptText,
  Shield,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import './WhyTravelWithUs.css';

export const WHY_TRAVEL_POINTS = [
  {
    id: 'certified-chauffeurs',
    num: '01',
    tag: 'ID Verified Drivers',
    title: 'Certified & Vetted Chauffeurs',
    detail:
      'Verified backgrounds, inter-city highway experience, and English-conversant private drivers selected for international guests.',
    Icon: ShieldCheck,
  },
  {
    id: 'no-surprises',
    num: '02',
    tag: 'Locked In Writing',
    title: 'No Last-Minute Surprises',
    detail:
      'Every booking includes written vehicle, schedule, and pickup confirmation shared well before your flight or arrival.',
    Icon: Sparkles,
  },
  {
    id: 'transparent-pricing',
    num: '03',
    tag: 'Clear INR & USD',
    title: 'Transparent Pricing Policy',
    detail:
      'Clear INR pricing breakdowns with reference USD estimates, fuel, state permits, and toll inclusions agreed upfront.',
    Icon: ReceiptText,
  },
  {
    id: 'verified-vehicles',
    num: '04',
    tag: 'Inspected AC Fleet',
    title: 'Verified & Maintained Vehicles',
    detail:
      'Clean, climate-controlled Sedans, MPVs, and SUVs inspected regularly for smooth long-distance touring.',
    Icon: CarFront,
  },
  {
    id: 'dedicated-assistance',
    num: '05',
    tag: 'Direct Human Desk',
    title: 'Dedicated Travel Assistance',
    detail:
      'Direct phone and WhatsApp coordination with our operations team from Delhi pickup to final drop-off.',
    Icon: Headphones,
  },
  {
    id: 'private-journeys',
    num: '06',
    tag: 'Exclusive Car Only',
    title: '100% Private Journeys',
    detail:
      'Your vehicle and chauffeur remain reserved exclusively for your party — zero shared rides or unrequested detours.',
    Icon: Lock,
  },
  {
    id: 'service-standards',
    num: '07',
    tag: 'Hospitality Trained',
    title: 'High Service Standards',
    detail:
      'Punctual airport meet-and-greets, flexible sightseeing pacing, bottled water onboard, and courteous local etiquette.',
    Icon: Award,
  },
  {
    id: 'safety-priority',
    num: '08',
    tag: 'Safety-First Routes',
    title: 'Your Safety Is Our Priority',
    detail:
      'Conservative daytime highway driving, trusted heritage route planning, and direct escalation contact at all times.',
    Icon: Shield,
  },
];

// Full smooth continuous travel time across nodes 01 -> 08 before wrapping
const SWEEP_CYCLE_MS = 10500;
const POINT_COUNT = WHY_TRAVEL_POINTS.length;

export default function WhyTravelWithUs() {
  const canvasRef = useRef(null);
  const gridRef = useRef(null);
  const scrollRef = useRef(null);
  const userTouchedRef = useRef(false);
  const offsetProgressRef = useRef(0);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isInView, setIsInView] = useState(false);
  const [isPaused, setIsPaused] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
  );

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return undefined;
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
  }, []);

  // Fallback --sibling-index custom property for older browsers without native sibling-index()
  useEffect(() => {
    const gridEl = gridRef.current;
    if (
      !gridEl ||
      typeof CSS === 'undefined' ||
      CSS.supports?.('animation-delay: calc(sibling-index() * 0.1s)')
    ) {
      return;
    }
    Array.from(gridEl.children).forEach((child, index) => {
      child.style.setProperty('--sibling-index', String(index + 1));
    });
  }, []);

  // Automated throttled (~30fps) beam progression across points 01 -> 08 only when visible in viewport
  useEffect(() => {
    if (isPaused || !isInView) {
      const staticRatio = activeIndex / (POINT_COUNT - 1);
      offsetProgressRef.current = staticRatio;
      canvasRef.current?.style.setProperty('--beam-progress', String(staticRatio));
      return undefined;
    }

    let rafId = 0;
    let lastTs = null;
    let lastPaintTs = 0;
    let lastReportedIdx = activeIndex;

    const tick = (ts) => {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(Math.max(0, ts - lastTs), 50);
      lastTs = ts;

      const totalCycleRatio = dt / SWEEP_CYCLE_MS;
      const nextProgress = (offsetProgressRef.current + totalCycleRatio) % 1.14;
      offsetProgressRef.current = nextProgress;

      if (ts - lastPaintTs >= 32) {
        lastPaintTs = ts;
        const clampedBeam = Math.min(1, nextProgress);
        canvasRef.current?.style.setProperty('--beam-progress', clampedBeam.toFixed(3));

        const arrivedIdx = Math.min(
          POINT_COUNT - 1,
          Math.floor(clampedBeam * (POINT_COUNT - 1) + 0.05)
        );
        if (arrivedIdx !== lastReportedIdx) {
          lastReportedIdx = arrivedIdx;
          setActiveIndex(arrivedIdx);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
    // Intentionally omit activeIndex so rAF runs uninterrupted; clicks update offsetProgressRef directly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPaused, isInView]);

  // Keep horizontal rail framed cleanly on large desktop screens only if ever overflowing
  useEffect(() => {
    const container = scrollRef.current;
    const gridEl = gridRef.current;
    if (!container || !gridEl || userTouchedRef.current || isPaused) return;
    if (typeof window !== 'undefined' && window.innerWidth < 1024) return;
    if (container.scrollWidth <= container.clientWidth + 4) return;
    const targetCard = gridEl.children[activeIndex];
    if (!targetCard) return;
    const leftOffset =
      targetCard.offsetLeft - container.clientWidth / 2 + targetCard.clientWidth / 2;
    container.scrollTo({
      left: Math.max(0, leftOffset),
      behavior: 'smooth',
    });
  }, [activeIndex, isPaused]);

  const currentPoint = WHY_TRAVEL_POINTS[activeIndex] || WHY_TRAVEL_POINTS[0];

  const handleSelectPoint = (idx) => {
    userTouchedRef.current = true;
    const ratio = idx / (POINT_COUNT - 1);
    offsetProgressRef.current = ratio;
    canvasRef.current?.style.setProperty('--beam-progress', String(ratio));
    setActiveIndex(idx);
  };

  return (
    <section
      className="section why-travel-section"
      aria-labelledby="why-travel-heading"
      data-active-step={activeIndex + 1}
    >
      <div className="why-travel-backdrop" aria-hidden="true" />
      <div className="why-stage-container">
        <div className="why-travel-head">
          <div className="why-travel-title-block">
            <span className="why-travel-kicker">
              <Compass size={14} aria-hidden="true" />
              <span>INTERNATIONAL GUEST ASSURANCE · 8 PILLARS</span>
            </span>
            <h2 id="why-travel-heading">Why travel with us?</h2>
            <p className="why-travel-subtitle">
              Built for peace of mind — private verified chauffeurs, transparent billing, and white-glove road support for global travellers exploring India.
            </p>
          </div>

          <div className="why-travel-controls">
            <span className="why-live-pill" aria-live="polite">
              <span className="why-live-dot" aria-hidden="true" />
              <strong>{currentPoint.num}</strong>
              <span>/ 08</span>
            </span>
            <button
              type="button"
              className="why-motion-toggle"
              onClick={() => setIsPaused((p) => !p)}
              aria-label={isPaused ? 'Play animated journey' : 'Pause animated journey'}
            >
              {isPaused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
              <span>{isPaused ? 'Play' : 'Pause'}</span>
            </button>
          </div>
        </div>

        <div
          ref={scrollRef}
          className="why-track-scroll"
          onPointerDown={() => {
            userTouchedRef.current = true;
          }}
          onWheel={() => {
            userTouchedRef.current = true;
          }}
        >
          <div ref={canvasRef} className="why-track-canvas">
            <div className="why-track-rail-bg" aria-hidden="true" />
            <div className="why-track-beam" aria-hidden="true" />
            <div className="why-comet-track" aria-hidden="true">
              <div className="why-comet-carrier">
                <span className="why-beam-spark" />
              </div>
            </div>

            <ol ref={gridRef} className="why-timeline-grid" id="why-travel-list">
              {WHY_TRAVEL_POINTS.map((item, idx) => {
                const Icon = item.Icon;
                const isCurrent = idx === activeIndex;
                const isPassed = idx < activeIndex;
                return (
                  <li
                    key={item.id}
                    className={`why-step-item ${isCurrent ? 'is-current' : ''} ${isPassed ? 'is-passed' : ''}`}
                    style={{ '--step-delay-index': idx + 1 }}
                  >
                    <button
                      type="button"
                      className="why-step-trigger"
                      onClick={() => handleSelectPoint(idx)}
                      aria-current={isCurrent ? 'step' : undefined}
                    >
                      <span className="why-node-slot" aria-hidden="true">
                        <span className="why-node-halo" />
                        <span className="why-node-circle">{item.num}</span>
                      </span>

                      <div className="why-step-card">
                        <span className="why-card-aurora" aria-hidden="true" />

                        <div className="why-card-icon-chamber" aria-hidden="true">
                          <span className="why-card-orbit-ring" />
                          <span className="why-card-icon-core">
                            <Icon size={18} />
                          </span>
                        </div>

                        <div className="why-step-copy">
                          <strong className="why-step-title">{item.title}</strong>
                          <p className="why-mobile-detail">{item.detail}</p>
                        </div>

                        <span className="why-card-tag">
                          <span className="why-card-tag-dot" aria-hidden="true" />
                          <span>{item.tag}</span>
                        </span>

                        <span className="why-card-floor-track" aria-hidden="true">
                          <span className="why-card-floor-fill" />
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>

        <div className="why-spotlight-bar" role="region" aria-live="polite" aria-label="Active guest trust promise">
          <div className="why-spotlight-badge">
            <span>{currentPoint.num}</span>
            <strong>{currentPoint.title}</strong>
          </div>
          <p>{currentPoint.detail}</p>
        </div>
      </div>
    </section>
  );
}
