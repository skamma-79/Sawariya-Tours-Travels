import { useEffect, useRef, useState } from 'react';
import {
  Award,
  BriefcaseBusiness,
  Clock,
  FileSpreadsheet,
  Headset,
  Pause,
  Play,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import './CorporateTravelShowcase.css';

export const CORPORATE_POINTS = [
  {
    id: 'executive-chauffeur',
    num: '01',
    badge: 'Executive Dress & Etiquette',
    title: 'Executive-ready chauffeur',
    detail:
      'Well-groomed, discreet, and English-conversant private drivers experienced with airport meet-and-greets and client hosting.',
    Icon: UserCheck,
  },
  {
    id: 'on-time',
    num: '02',
    badge: 'Buffer-Planned Dispatch',
    title: 'On time, every time',
    detail:
      'Early staging and realistic highway timing buffers ensure reliable airport, hotel lobby, and boardroom departures.',
    Icon: Clock,
  },
  {
    id: 'gst-billing',
    num: '03',
    badge: 'GST & PO Ready',
    title: 'Corporate billing and GST invoices',
    detail:
      'Structured corporate invoicing with valid tax documentation, trip logs, and consolidated billing support for business travel desks.',
    Icon: FileSpreadsheet,
  },
  {
    id: 'business-support',
    num: '04',
    badge: 'Direct Coordinator Desk',
    title: 'Dedicated business support',
    detail:
      'Direct phone and WhatsApp operations coordination for multi-leg roadshows, itinerary revisions, or VIP schedule changes.',
    Icon: Headset,
  },
  {
    id: 'confidential-travel',
    num: '05',
    badge: 'Private Cabin Discretion',
    title: 'Confidential & professional travel',
    detail:
      'Calm, private AC cabins suited for confidential client phone calls, laptop work, and executive preparation on the move.',
    Icon: ShieldCheck,
  },
  {
    id: 'consistent-standard',
    num: '06',
    badge: 'Multi-City Fleet Parity',
    title: 'Consistent service standard',
    detail:
      'Uniform inspection checklists, complimentary bottled water, and equal top-tier vehicle standards across Delhi NCR, UP & Rajasthan.',
    Icon: Award,
  },
];

const CORP_CYCLE_MS = 9000;
const CORP_COUNT = CORPORATE_POINTS.length;

export default function CorporateTravelShowcase() {
  const canvasRef = useRef(null);
  const gridRef = useRef(null);
  const scrollRef = useRef(null);
  const userTouchedRef = useRef(false);
  const progressRef = useRef(0);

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

  // Automated throttled (~30fps) corporate circuit pulse across checkpoints 01 -> 06 when in viewport
  useEffect(() => {
    if (isPaused || !isInView) {
      const staticRatio = activeIndex / (CORP_COUNT - 1);
      progressRef.current = staticRatio;
      canvasRef.current?.style.setProperty('--corp-progress', String(staticRatio));
      return undefined;
    }

    let rafId = 0;
    let lastTs = null;
    let lastPaintTs = 0;
    let lastIdx = activeIndex;

    const tick = (ts) => {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(Math.max(0, ts - lastTs), 50);
      lastTs = ts;

      const nextProgress = (progressRef.current + dt / CORP_CYCLE_MS) % 1.15;
      progressRef.current = nextProgress;

      if (ts - lastPaintTs >= 32) {
        lastPaintTs = ts;
        const clamped = Math.min(1, nextProgress);
        canvasRef.current?.style.setProperty('--corp-progress', clamped.toFixed(3));

        const arrivedIdx = Math.min(
          CORP_COUNT - 1,
          Math.floor(clamped * (CORP_COUNT - 1) + 0.06)
        );
        if (arrivedIdx !== lastIdx) {
          lastIdx = arrivedIdx;
          setActiveIndex(arrivedIdx);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
    // Intentionally omit activeIndex so rAF runs continuously; user selection updates progressRef.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPaused, isInView]);

  // Smooth horizontal focus tracking on desktop rail only when overflowing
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

  const currentPoint = CORPORATE_POINTS[activeIndex] || CORPORATE_POINTS[0];

  const handleSelectPoint = (idx) => {
    userTouchedRef.current = true;
    const ratio = idx / (CORP_COUNT - 1);
    progressRef.current = ratio;
    canvasRef.current?.style.setProperty('--corp-progress', String(ratio));
    setActiveIndex(idx);
  };

  return (
    <section
      className="corp-showcase-section"
      aria-labelledby="corp-showcase-heading"
      data-corp-step={activeIndex + 1}
    >
      <div className="corp-grid-backdrop" aria-hidden="true" />
      <div className="corp-stage-container">
        <div className="corp-head">
          <div className="corp-title-block">
            <span className="corp-kicker">
              <BriefcaseBusiness size={14} aria-hidden="true" />
              <span>EXECUTIVE MOBILITY · CORPORATE DISPATCH STANDARD</span>
            </span>
            <h2 id="corp-showcase-heading">Corporate Travel — Why Businesses Choose Us</h2>
            <p className="corp-subtitle">
              Precision intercity and airport road transfers engineered for executives, corporate delegations, and business travel desks across India.
            </p>
          </div>

          <div className="corp-controls">
            <span className="corp-telemetry-pill" aria-live="polite">
              <span className="corp-signal-led" aria-hidden="true" />
              <strong>{currentPoint.num}</strong>
              <span>/ 06 ACTIVE</span>
            </span>
            <button
              type="button"
              className="corp-motion-toggle"
              onClick={() => setIsPaused((p) => !p)}
              aria-label={isPaused ? 'Play corporate showcase animation' : 'Pause corporate showcase animation'}
            >
              {isPaused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
              <span>{isPaused ? 'Play' : 'Pause'}</span>
            </button>
          </div>
        </div>

        <div
          ref={scrollRef}
          className="corp-track-scroll"
          onPointerDown={() => {
            userTouchedRef.current = true;
          }}
          onWheel={() => {
            userTouchedRef.current = true;
          }}
        >
          <div ref={canvasRef} className="corp-track-canvas">
            <div className="corp-rail-bg" aria-hidden="true" />
            <div className="corp-rail-beam" aria-hidden="true" />
            <div className="corp-packet-track" aria-hidden="true">
              <div className="corp-packet-carrier">
                <span className="corp-packet-core" />
              </div>
            </div>

            <ol ref={gridRef} className="corp-timeline-grid" id="corp-benefits-list">
              {CORPORATE_POINTS.map((item, idx) => {
                const Icon = item.Icon;
                const isCurrent = idx === activeIndex;
                const isPassed = idx < activeIndex;
                return (
                  <li
                    key={item.id}
                    className={`corp-step-item ${isCurrent ? 'is-current' : ''} ${isPassed ? 'is-passed' : ''}`}
                    style={{ '--corp-delay-index': idx + 1 }}
                  >
                    <button
                      type="button"
                      className="corp-step-trigger"
                      onClick={() => handleSelectPoint(idx)}
                      aria-current={isCurrent ? 'step' : undefined}
                    >
                      <span className="corp-node-slot" aria-hidden="true">
                        <span className="corp-node-radar" />
                        <span className="corp-node-squircle">{item.num}</span>
                      </span>

                      <div className="corp-card">
                        <span className="corp-card-laser-scan" aria-hidden="true" />

                        <div className="corp-card-top-row" aria-hidden="true">
                          <div className="corp-icon-squircle">
                            <Icon size={18} />
                          </div>
                          <span className="corp-eq-bars">
                            <i />
                            <i />
                            <i />
                          </span>
                        </div>

                        <div className="corp-card-copy">
                          <strong className="corp-card-title">{item.title}</strong>
                          <p className="corp-mobile-detail">{item.detail}</p>
                        </div>

                        <span className="corp-card-meta-badge">
                          <span className="corp-badge-pip" aria-hidden="true" />
                          <span>{item.badge}</span>
                        </span>

                        <span className="corp-card-bottom-track" aria-hidden="true">
                          <span className="corp-card-bottom-fill" />
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>

        <div className="corp-brief-bar" role="region" aria-live="polite" aria-label="Selected corporate standard">
          <div className="corp-brief-badge">
            <span>{currentPoint.num}</span>
            <strong>{currentPoint.title}</strong>
          </div>
          <p>{currentPoint.detail}</p>
        </div>
      </div>
    </section>
  );
}
