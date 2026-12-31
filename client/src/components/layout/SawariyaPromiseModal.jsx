import { useCallback, useEffect, useRef, useState } from 'react';
import { Award, Compass, HeartHandshake, Scale, ShieldCheck, Sparkles, X } from 'lucide-react';
import './SawariyaPromiseModal.css';

const PROMISE_STORAGE_KEY = 'sawariya_promise_shown_v1';
const PROMISE_DELAY_MS = 12000;
const PROMISE_SCROLL_THRESHOLD = 0.5;

let memoryPromiseSeen = false;
let supportsDisplayTransition;

function canTransitionDisplay() {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
  if (typeof window === 'undefined' || !window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  supportsDisplayTransition = getComputedStyle(probe).display === 'block';
  probe.remove();
  return supportsDisplayTransition;
}

function supportsTopLayerExit() {
  return typeof window !== 'undefined' && Boolean(window.CSS?.supports?.('overlay', 'auto')) && canTransitionDisplay();
}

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
  const loadedAtRef = useRef(null);
  const isClosingRef = useRef(false);
  const [isOpen, setIsOpen] = useState(false);

  const finalizeCloseState = useCallback(() => {
    isClosingRef.current = false;
    markPromiseSeenSession();
    if (typeof window !== 'undefined') {
      window.__SAWARIYA_PROMISE_PENDING__ = false;
      window.dispatchEvent(new CustomEvent('sawariya:promise-closed'));
    }
    setIsOpen(false);
    const prev = previousFocusRef.current;
    if (prev && typeof prev.focus === 'function' && document.contains(prev)) {
      window.setTimeout(() => prev.focus(), 0);
    }
    previousFocusRef.current = null;
  }, []);

  const dismissModal = useCallback(async () => {
    const dialog = dialogRef.current;
    if (isClosingRef.current) return;

    if (!dialog || !dialog.open) {
      finalizeCloseState();
      return;
    }

    isClosingRef.current = true;
    markPromiseSeenSession();

    if (!supportsTopLayerExit() && typeof dialog.getAnimations === 'function') {
      dialog.setAttribute('data-closing', '');
      const animations = dialog.getAnimations({ subtree: true });
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((r) => setTimeout(r, 400)),
        ]);
      }
      if (!dialog.hasAttribute('data-closing')) {
        isClosingRef.current = false;
        return;
      }
      dialog.removeAttribute('data-closing');
    }

    if (dialog.open) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
    finalizeCloseState();
  }, [finalizeCloseState]);

  // Allow opening "The Sawariya Promise" manually anytime (e.g., from Footer) even after session dismiss
  useEffect(() => {
    const handleManualOpen = () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      if (deferTimerRef.current) window.clearTimeout(deferTimerRef.current);
      isClosingRef.current = false;
      dialogRef.current?.removeAttribute('data-closing');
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

  // Show once per session only after BOTH: (1) full website load + 12s (10-15s window) AND (2) >= 50% page scroll
  useEffect(() => {
    if (hasSeenPromiseSession()) {
      window.__SAWARIYA_PROMISE_PENDING__ = false;
      return undefined;
    }

    let cancelled = false;
    let timeReady = false;
    let scrollReady = false;
    let latchedHeight = 0;
    let latchedPath = '';
    let rafId = null;

    const getScrollMetrics = () => {
      const docEl = document.documentElement;
      const body = document.body;
      const scrollTop = window.scrollY ?? window.pageYOffset ?? docEl?.scrollTop ?? body?.scrollTop ?? 0;
      const viewportHeight = window.innerHeight || docEl?.clientHeight || 0;
      const scrollHeight = Math.max(docEl?.scrollHeight || 0, body?.scrollHeight || 0);
      const maxScrollable = Math.max(0, scrollHeight - viewportHeight);
      return { scrollTop, scrollHeight, maxScrollable };
    };

    const evaluateScroll = () => {
      if (loadedAtRef.current === null) return false;
      const currentPath = window.location.pathname;
      if (scrollReady && latchedPath !== currentPath) {
        scrollReady = false;
        latchedHeight = 0;
        latchedPath = '';
      }
      const { scrollTop, scrollHeight, maxScrollable } = getScrollMetrics();
      if (scrollReady && latchedHeight > 0 && scrollHeight > latchedHeight * 1.5) {
        scrollReady = false;
        latchedHeight = 0;
      }
      if (!scrollReady && maxScrollable > 80 && scrollTop > 0 && scrollTop >= maxScrollable * PROMISE_SCROLL_THRESHOLD) {
        scrollReady = true;
        latchedHeight = scrollHeight;
        latchedPath = currentPath;
      }
      return scrollReady;
    };

    const cleanupListeners = () => {
      window.removeEventListener('load', handleLoadOrPreloader);
      window.removeEventListener('sawariya:preloader-complete', handleLoadOrPreloader);
      window.removeEventListener('scroll', scheduleScrollCheck);
      window.removeEventListener('scrollend', handleScrollEnd);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const attemptOpen = () => {
      if (cancelled || hasSeenPromiseSession()) {
        cleanupListeners();
        return;
      }
      if (!timeReady || !evaluateScroll()) return;

      const anyOpenDialog = document.querySelector('dialog[open]');
      if (anyOpenDialog) {
        window.__SAWARIYA_PROMISE_PENDING__ = true;
        if (deferTimerRef.current) window.clearTimeout(deferTimerRef.current);
        deferTimerRef.current = window.setTimeout(attemptOpen, 1000);
        return;
      }

      cleanupListeners();
      markPromiseSeenSession();
      window.__SAWARIYA_PROMISE_PENDING__ = false;
      previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setIsOpen(true);
    };

    function scheduleScrollCheck() {
      if (cancelled || rafId !== null || hasSeenPromiseSession()) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        if (cancelled) return;
        evaluateScroll();
        if (timeReady && scrollReady) {
          attemptOpen();
        }
      });
    }

    function handleScrollEnd() {
      if (cancelled || hasSeenPromiseSession()) return;
      evaluateScroll();
      if (timeReady && scrollReady) {
        attemptOpen();
      }
    }

    const startDelayIfLoaded = () => {
      if (cancelled || timerRef.current || timeReady) return;

      const preloaderEl = document.getElementById('site-preloader');
      const isPreloaderDone = Boolean(
        window.__SAWARIYA_PRELOADER_DONE__ ||
        !preloaderEl ||
        preloaderEl.dataset.state === 'done'
      );
      const isDocumentLoaded = document.readyState === 'complete';

      if (!isDocumentLoaded || !isPreloaderDone) return;

      if (loadedAtRef.current === null) {
        loadedAtRef.current = performance.now();
      }

      const elapsed = Math.max(0, performance.now() - loadedAtRef.current);
      const remainingDelay = Math.max(0, PROMISE_DELAY_MS - elapsed);

      window.removeEventListener('load', handleLoadOrPreloader);
      window.removeEventListener('sawariya:preloader-complete', handleLoadOrPreloader);

      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        timeReady = true;
        evaluateScroll();
        attemptOpen();
      }, remainingDelay);
    };

    function handleLoadOrPreloader() {
      startDelayIfLoaded();
    }

    window.addEventListener('scroll', scheduleScrollCheck, { passive: true });
    window.addEventListener('scrollend', handleScrollEnd, { passive: true });

    if (document.readyState !== 'complete') {
      window.addEventListener('load', handleLoadOrPreloader, { once: true });
    }
    window.addEventListener('sawariya:preloader-complete', handleLoadOrPreloader, { once: true });

    startDelayIfLoaded();

    return () => {
      cancelled = true;
      cleanupListeners();
      window.__SAWARIYA_PROMISE_PENDING__ = false;
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (deferTimerRef.current) {
        window.clearTimeout(deferTimerRef.current);
        deferTimerRef.current = null;
      }
    };
  }, []);

  // Open native modal <dialog> & focus close icon cleanly (closes smoothly via dismissModal)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !isOpen) return undefined;

    isClosingRef.current = false;
    dialog.removeAttribute('data-closing');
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

    return undefined;
  }, [isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    const onClose = () => {
      if (!isClosingRef.current) {
        finalizeCloseState();
      }
    };

    const onCancel = (event) => {
      event.preventDefault();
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

    dialog.addEventListener('close', onClose);
    dialog.addEventListener('cancel', onCancel);
    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);

    return () => {
      dialog.removeEventListener('close', onClose);
      dialog.removeEventListener('cancel', onCancel);
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, [dismissModal, finalizeCloseState]);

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
