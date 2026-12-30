import { createContext, useContext, useEffect, useState } from 'react';

const FALLBACK_RATES = {
  INR: { symbol: '₹', rate: 1, label: 'INR (₹)' },
  USD: { symbol: '$', rate: 0.012, label: 'USD ($)' },
  EUR: { symbol: '€', rate: 0.011, label: 'EUR (€)' },
  GBP: { symbol: '£', rate: 0.0094, label: 'GBP (£)' },
  AUD: { symbol: 'A$', rate: 0.018, label: 'AUD (A$)' },
  NZD: { symbol: 'NZ$', rate: 0.02, label: 'NZD (NZ$)' },
  CAD: { symbol: 'C$', rate: 0.016, label: 'CAD (C$)' },
  JPY: { symbol: '¥', rate: 1.82, label: 'JPY (¥)' },
  AED: { symbol: 'AED ', rate: 0.044, label: 'AED' }
};

const CurrencyContext = createContext();

export function CurrencyProvider({ children }) {
  const [currency, setCurrency] = useState(() => localStorage.getItem('stt_currency') || 'INR');
  const [rates, setRates] = useState(FALLBACK_RATES);
  const [rateStatus, setRateStatus] = useState('loading');

  useEffect(() => {
    localStorage.setItem('stt_currency', currency);
  }, [currency]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const refreshRates = async () => {
      try {
        const response = await fetch('https://open.er-api.com/v6/latest/INR', { signal: controller.signal });
        if (!response.ok) throw new Error(`Exchange-rate service returned ${response.status}`);
        const payload = await response.json();
        if (payload.result !== 'success' || !payload.rates) throw new Error('Exchange-rate service returned an invalid response');
        const latestRates = Object.fromEntries(
          Object.entries(FALLBACK_RATES).map(([code, details]) => [
            code,
            { ...details, rate: code === 'INR' ? 1 : payload.rates[code] }
          ])
        );
        if (Object.values(latestRates).some((entry) => !Number.isFinite(entry.rate))) {
          throw new Error('Exchange-rate response is missing a supported currency');
        }
        if (active) {
          setRates(latestRates);
          setRateStatus('live');
        }
      } catch (error) {
        if (error.name === 'AbortError') return;
        console.error('Unable to refresh currency rates; showing indicative rates.', error);
        if (active) setRateStatus('fallback');
      }
    };

    refreshRates();
    const intervalId = window.setInterval(refreshRates, 60 * 60 * 1000);
    return () => {
      active = false;
      controller.abort();
      window.clearInterval(intervalId);
    };
  }, []);

  const formatAmountInCurrency = (amountInINR, targetCode = currency) => {
    const code = rates[targetCode] ? targetCode : 'INR';
    const info = rates[code] || FALLBACK_RATES.INR;
    const raw = (Number(amountInINR) || 0) * info.rate;
    const locale = code === 'INR' ? 'en-IN' : 'en-US';
    if (code === 'INR') {
      const roundedPaise = Math.round(raw * 100) / 100;
      const hasFraction = Math.abs(roundedPaise - Math.round(roundedPaise)) > 0.001;
      return `${info.symbol}${roundedPaise.toLocaleString('en-IN', hasFraction ? { minimumFractionDigits: 1, maximumFractionDigits: 2 } : { maximumFractionDigits: 0 })}`;
    }
    if (raw > 0 && ((raw < 1) || (raw < 10 && code !== 'JPY'))) {
      return `${info.symbol}${raw.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
    const converted = Math.round(raw);
    return `${info.symbol}${converted.toLocaleString(locale)}`;
  };

  const formatPrice = (amountInINR) => formatAmountInCurrency(amountInINR, currency);
  const formatUsd = (amountInINR) => `${formatAmountInCurrency(amountInINR, 'USD')} USD`;

  return (
    <CurrencyContext.Provider
      value={{ currency, setCurrency, formatPrice, formatUsd, formatAmountInCurrency, currencies: rates, rateStatus }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export const useCurrency = () => useContext(CurrencyContext);
