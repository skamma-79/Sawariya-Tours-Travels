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
    detail: 'Inspected AC private fleet',
    Icon: Award,
  },
  {
    id: 'respect',
    title: 'Respect Every Traveller',
    detail: 'Courteous, culturally considerate chauffeurs',
    Icon: HeartHandshake,
  },
  {
    id: 'honesty',
    title: 'Honesty Always',
    detail: 'Upfront fares, zero hidden fees',
    Icon: Scale,
  },
  {
    id: 'safety',
    title: 'Your Safety First',
    detail: 'Verified highway drivers & desk support',
    Icon: ShieldCheck,
  },
  {
    id: 'attention',
    title: 'Personal Attention',
    detail: 'Flexible pace from arrival to drop-off',
    Icon: Compass,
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
        <div className="promise-bg-veil" aria-hidden="true" />
        <button
          ref={closeBtnRef}
          type="button"
          className="promise-close-btn"
          onClick={dismissModal}
          aria-label="Close The Sawariya Promise dialog"
        >
          <X size={16} aria-hidden="true" />
        </button>

        <div className="promise-content">
          <header className="promise-header">
            <span className="promise-eyebrow">
              <Sparkles size={12} aria-hidden="true" />
              <span>THE SAWARIYA PROMISE</span>
            </span>
            <h2 id="promise-modal-title">Your Journey. Our Responsibility.</h2>
            <p id="promise-modal-sub" className="promise-subheading">
              We never compromise on quality, safety or your comfort.
            </p>
          </header>

          <p id="promise-modal-lead" className="promise-lead">
            Every traveller welcomes India with trust — we honour yours with inspected private vehicles, transparent pricing, and attentive chauffeurs.
          </p>

          <div className="promise-trust-panel">
            <ul className="promise-trust-list" aria-label="The five Sawariya service commitments">
              {PROMISE_PILLARS.map((pillar, idx) => {
                const Icon = pillar.Icon;
                return (
                  <li
                    key={pillar.id}
                    className="promise-trust-row"
                    style={{ '--promise-stagger': `${idx * 40 + 70}ms` }}
                  >
                    <span className="promise-trust-icon" aria-hidden="true">
                      <Icon size={13} strokeWidth={2.1} />
                    </span>
                    <span className="promise-trust-copy">
                      <strong>{pillar.title}</strong>
                      <span className="promise-trust-sep" aria-hidden="true">·</span>
                      <small>{pillar.detail}</small>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="promise-cta-row">
            <button
              type="button"
              className="promise-cta-btn"
              onClick={dismissModal}
            >
              Continue Exploring
            </button>
          </div>

          <footer className="promise-footer">
            <p className="promise-closing">
              <Sparkles size={12} aria-hidden="true" />
              <span>Travel with Confidence. Travel with Sawariya.</span>
            </p>
          </footer>
        </div>
      </div>
    </dialog>
  );
}
