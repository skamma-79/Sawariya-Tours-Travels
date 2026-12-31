import React from 'react';
import ReactDOM from 'react-dom/client';
import i18n, { ensureLocaleLoaded, INITIAL_LANGUAGE } from './i18n';
import './styles/tokens.css';
import './styles/global.css';
import App from './App';

function mountApp() {
  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}

if (INITIAL_LANGUAGE === 'en') {
  mountApp();
} else {
  ensureLocaleLoaded(INITIAL_LANGUAGE)
    .then((loaded) => i18n.changeLanguage(loaded))
    .finally(mountApp);
}
