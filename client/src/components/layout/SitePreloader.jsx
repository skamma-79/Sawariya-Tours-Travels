import { useEffect } from 'react';

const MIN_NAV_DISPLAY_MS = 1050;
const MIN_MOUNT_DISPLAY_MS = 650;
const MAX_NAV_WAIT_MS = 2600;
const EXIT_FAILSAFE_MS = 650;

export default function SitePreloader() {
  useEffect(() => {
    window.__SAWARIYA_PRELOADER_MOUNTED__ = true;
    const preloader = document.getElementById('site-preloader');
    if (!preloader || preloader.dataset.state === 'done') return undefined;

    let cancelled = false;
    let dismissed = false;
    let minTimerId = null;
    let maxTimerId = null;
    let exitFailsafeId = null;

    const mountedAt = performance.now();
    preloader.style.setProperty('--sp-progress', '0.68');

    const cleanupDom = () => {
      const target = document.getElementById('site-preloader');
      if (target) {
        target.dataset.state = 'done';
        target.setAttribute('aria-busy', 'false');
        target.remove();
      }
      const criticalStyles = document.getElementById('site-preloader-styles');
      if (criticalStyles) {
        criticalStyles.remove();
      }
      if (!window.__SAWARIYA_PRELOADER_DONE__) {
        window.__SAWARIYA_PRELOADER_DONE__ = true;
        window.__SAWARIYA_PRELOADER_DONE_AT__ = performance.now();
        window.dispatchEvent(new CustomEvent('sawariya:preloader-complete'));
      }
    };

    const finishPreloader = async () => {
      if (cancelled || dismissed) return;
      dismissed = true;
      if (minTimerId) window.clearTimeout(minTimerId);
      if (maxTimerId) window.clearTimeout(maxTimerId);

      preloader.style.setProperty('--sp-progress', '1');
      preloader.setAttribute('aria-busy', 'false');
      preloader.dataset.state = 'exiting';
      void preloader.offsetWidth;

      const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      const animations = typeof preloader.getAnimations === 'function'
        ? preloader.getAnimations({ subtree: true })
        : [];

      const exitTransitions = animations.filter(
        (anim) => anim.playState === 'running' && anim.effect?.getComputedTiming?.()?.iterations === 1
      );

      if (exitTransitions.length > 0) {
        await Promise.race([
          Promise.allSettled(exitTransitions.map((anim) => anim.finished)),
          new Promise((resolve) => {
            exitFailsafeId = window.setTimeout(resolve, EXIT_FAILSAFE_MS);
          })
        ]);
      } else if (!prefersReducedMotion) {
        await new Promise((resolve) => {
          exitFailsafeId = window.setTimeout(resolve, 560);
        });
      }

      if (!cancelled) {
        cleanupDom();
      }
    };

    const scheduleExitAfterFloor = () => {
      if (cancelled || dismissed) return;
      preloader.style.setProperty('--sp-progress', '0.94');
      const now = performance.now();
      const navWait = Math.max(0, MIN_NAV_DISPLAY_MS - now);
      const mountWait = Math.max(0, MIN_MOUNT_DISPLAY_MS - (now - mountedAt));
      const delay = Math.max(navWait, mountWait);
      minTimerId = window.setTimeout(() => {
        finishPreloader();
      }, delay);
    };

    const handleWindowLoaded = () => {
      scheduleExitAfterFloor();
    };

    if (document.readyState === 'complete') {
      scheduleExitAfterFloor();
    } else {
      window.addEventListener('load', handleWindowLoaded, { once: true });
    }

    const remainingCeiling = Math.max(MIN_MOUNT_DISPLAY_MS, MAX_NAV_WAIT_MS - mountedAt);
    maxTimerId = window.setTimeout(() => {
      finishPreloader();
    }, remainingCeiling);

    return () => {
      cancelled = true;
      window.removeEventListener('load', handleWindowLoaded);
      if (minTimerId) window.clearTimeout(minTimerId);
      if (maxTimerId) window.clearTimeout(maxTimerId);
      if (exitFailsafeId) window.clearTimeout(exitFailsafeId);
    };
  }, []);

  return null;
}
