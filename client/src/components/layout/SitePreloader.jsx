import { useEffect } from 'react';

export default function SitePreloader() {
  useEffect(() => {
    window.__SAWARIYA_PRELOADER_MOUNTED__ = true;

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
  }, []);

  return null;
}
