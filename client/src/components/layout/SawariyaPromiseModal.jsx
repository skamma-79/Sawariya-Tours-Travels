import { useCallback, useEffect, useRef, useState } from 'react';
import { Award, Compass, HeartHandshake, Scale, ShieldCheck, Sparkles, X } from 'lucide-react';
import './SawariyaPromiseModal.css';

const PROMISE_STORAGE_KEY = 'sawariya_promise_shown_v1';
const PROMISE_DELAY_MS = 4500;

let memoryPromiseSeen = false;

function hasSeenPromiseSession() {
  if (memoryPromiseSeen) return true;
  try {
    return window.sessionStorage.getItem(PROMISE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function markPromiseSeenSession() {
  memoryPromiseSeen = true;
  try {
    window.sessionStorage.setItem(PROMISE_STORAGE_KEY, '1');
  } catch {
    // Ignore storage restrictions cleanly in private mode
  }
}

const PROMISE_PILLARS = [
  {
    id: 'quality',
    title: 'Quality Without Compromise',
    copy: 'Spotless, air-conditioned private sedans, MPVs & luxury coaches inspected before every highway departure.',
    Icon: Award,
  },
  {
    id: 'respect',
    title: 'Respect Every Traveller',
    copy: 'Courteous, culturally considerate chauffeurs welcoming solo guests, families, seniors & global visitors.',
    Icon: HeartHandshake,
  },
  {
    id: 'honesty',
    title: 'Honesty Always',
    copy: 'Upfront written quotations itemizing vehicle fare, tolls, permits & inclusions with zero hidden demands.',
    Icon: Scale,
  },
  {
    id: 'safety',
    title: 'Your Safety First',
    copy: 'Vetted, ID-verified highway drivers, steady daytime travel pacing & direct operations desk support.',
    Icon: ShieldCheck,
  },
  {
    id: 'attention',
    title: 'Personal Attention',
    copy: 'Flexible sightseeing rhythm and attentive coordination from your arrival gate to your final hotel or flight drop.',
    Icon: Compass,
    wide: true,
  },
];

export default function SawariyaPromiseModal() {
  const dialogRef = useRef(null);
  const closeBtnRef = useRef(null);
  const previousFocusRef = useRef(null);
  const timerRef = useRef(null);
  const deferTimerRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);

  const dismissModal = useCallback(() => {
    markPromiseSeenSession();
    if (typeof window !== 'undefined') {
      window.__SAWARIYA_PROMISE_PENDING__ = false;
      window.dispatchEvent(new CustomEvent('sawariya:promise-closed'));
    }
    setIsOpen(false);
    const dialog = dialogRef.current;
    if (dialog?.open) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
    const prev = previousFocusRef.current;
    if (prev && typeof prev.focus === 'function' && document.contains(prev)) {
      window.setTimeout(() => prev.focus(), 0);
    }
    previousFocusRef.current = null;
  }, []);

  // Allow opening "The Sawariya Promise" manually anytime (e.g., from Footer) even after session dismiss
  useEffect(() => {
    const handleManualOpen = () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      if (deferTimerRef.current) window.clearTimeout(deferTimerRef.current);
      window.__SAWARIYA_PROMISE_PENDING__ = false;
      markPromiseSeenSession();
      const otherOpen = document.querySelector('dialog[open]:not(.promise-dialog)');
      if (otherOpen && typeof otherOpen.close === 'function') {
        otherOpen.close();
      }
      previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setIsOpen(true);
    };

    window.addEventListener('sawariya:open-promise', handleManualOpen);
    return () => {
      window.removeEventListener('sawariya:open-promise', handleManualOpen);
    };
  }, []);

  // Show once per session ~5-7s after initial load / preloader completes
  useEffect(() => {
    if (hasSeenPromiseSession()) {
      window.__SAWARIYA_PROMISE_PENDING__ = false;
      return undefined;
    }

    window.__SAWARIYA_PROMISE_PENDING__ = true;
    let scheduled = false;

    const tryOpen = () => {
      if (hasSeenPromiseSession()) return;
      const anyOpenDialog = document.querySelector('dialog[open]');
      if (anyOpenDialog) {
        // Wait briefly if another dialog happens to be open right now
        deferTimerRef.current = window.setTimeout(tryOpen, 800);
        return;
      }
      markPromiseSeenSession();
      previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setIsOpen(true);
    };

    const scheduleTimer = (delayMs) => {
      if (scheduled || hasSeenPromiseSession()) return;
      scheduled = true;
      timerRef.current = window.setTimeout(tryOpen, delayMs);
    };

    const handlePreloaderComplete = () => {
      scheduleTimer(PROMISE_DELAY_MS);
    };

    const preloaderEl = document.getElementById('site-preloader');
    const isPreloaderDone = Boolean(
      window.__SAWARIYA_PRELOADER_DONE__ ||
      !preloaderEl ||
      preloaderEl.dataset.state === 'done'
    );

    if (isPreloaderDone) {
      const doneAt = window.__SAWARIYA_PRELOADER_DONE_AT__;
      const elapsed = typeof doneAt === 'number'
        ? Math.max(0, performance.now() - doneAt)
        : 0;
      const remainingDelay = elapsed >= PROMISE_DELAY_MS
        ? 0
        : Math.max(0, PROMISE_DELAY_MS - elapsed);
      scheduleTimer(remainingDelay);
    } else {
      window.addEventListener('sawariya:preloader-complete', handlePreloaderComplete, { once: true });
    }

    return () => {
      window.removeEventListener('sawariya:preloader-complete', handlePreloaderComplete);
      window.__SAWARIYA_PROMISE_PENDING__ = false;
      if (timerRef.current) window.clearTimeout(timerRef.current);
      if (deferTimerRef.current) window.clearTimeout(deferTimerRef.current);
    };
  }, []);

  // Open/close native modal <dialog> & manage focus, Escape, and outside backdrop click
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    if (isOpen) {
      if (!dialog.open) {
        try {
          if (dialog.isConnected && typeof dialog.showModal === 'function') {
            dialog.showModal();
          } else {
            dialog.setAttribute('open', '');
          }
        } catch {
          dialog.setAttribute('open', '');
        }
      }
      window.requestAnimationFrame(() => {
        closeBtnRef.current?.focus({ preventScroll: true });
      });
    } else if (dialog.open) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }

    return undefined;
  }, [isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    const onCloseOrCancel = () => {
      dismissModal();
    };

    let pressedOutside = false;
    const isOutside = (event) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    const onPointerDown = (event) => {
      pressedOutside = dialog.open && event.target === dialog && isOutside(event);
    };

    const onPointerUp = (event) => {
      if (pressedOutside && dialog.open && event.target === dialog && isOutside(event)) {
        dismissModal();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('close', onCloseOrCancel);
    dialog.addEventListener('cancel', onCloseOrCancel);
    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);

    return () => {
      dialog.removeEventListener('close', onCloseOrCancel);
      dialog.removeEventListener('cancel', onCloseOrCancel);
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, [dismissModal]);

  return (
    <dialog
      ref={dialogRef}
      className="promise-dialog"
      aria-labelledby="promise-modal-title"
      aria-describedby="promise-modal-sub promise-modal-lead"
    >
      <div className="promise-shell">
        <button
          ref={closeBtnRef}
          type="button"
          className="promise-close-btn"
          onClick={dismissModal}
          aria-label="Close The Sawariya Promise dialog"
        >
          <X size={18} aria-hidden="true" />
        </button>

        <header className="promise-header">
          <span className="promise-eyebrow">
            <Sparkles size={13} aria-hidden="true" />
            <span>THE SAWARIYA PROMISE</span>
          </span>
          <h2 id="promise-modal-title">Your Journey. Our Responsibility.</h2>
          <p id="promise-modal-sub" className="promise-subheading">
            We never compromise on quality, safety or your comfort.
          </p>
        </header>

        <div className="promise-body">
          <p id="promise-modal-lead" className="promise-lead">
            Every traveller welcomes India with trust and high expectations. From your first inquiry to your final airport farewell, we honour every commitment with inspected private vehicles, transparent fair pricing, and respectful chauffeurs dedicated to a safe, unhurried journey.
          </p>

          <ul className="promise-pillars-grid" aria-label="The five Sawariya service commitments">
            {PROMISE_PILLARS.map((pillar, idx) => {
              const Icon = pillar.Icon;
              return (
                <li
                  key={pillar.id}
                  className={`promise-pillar-card ${pillar.wide ? 'is-wide' : ''}`}
                  style={{ '--promise-stagger': `${idx * 55 + 90}ms` }}
                >
                  <span className="promise-pillar-icon" aria-hidden="true">
                    <Icon size={17} />
                  </span>
                  <div className="promise-pillar-text">
                    <strong>{pillar.title}</strong>
                    <p>{pillar.copy}</p>
                  </div>
                </li>
              );
            })}
          </ul>

          <footer className="promise-footer">
            <p className="promise-closing">
              Travel with Confidence. Travel with Sawariya.
            </p>
            <button
              type="button"
              className="btn promise-cta-btn"
              onClick={dismissModal}
            >
              Continue Exploring
            </button>
          </footer>
        </div>
      </div>
    </dialog>
  );
}
