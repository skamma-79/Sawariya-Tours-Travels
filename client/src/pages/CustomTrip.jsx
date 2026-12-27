import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { submitInquiry } from '../services/api';
import { useCatalog } from '../context/CatalogContext';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';
import { useDebouncedEstimate } from '../hooks/useDebouncedEstimate';
import { ApiErrorState } from '../components/common/AsyncState';

const STATE_OPTIONS = [
  'Rajasthan',
  'Delhi / NCR',
  'Uttar Pradesh',
  'Goa',
  'Kerala',
  'Kashmir',
  'Himachal Pradesh',
  'Multi-State / Pan-India'
];

const ACCOMMODATION_OPTIONS = [
  'No hotel required',
  'Budget stay',
  'Standard Stay',
  'Premium hotel',
  'Luxury hotel'
];

export default function CustomTrip() {
  const [searchParams] = useSearchParams();
  const { vehicles } = useCatalog();
  const { formatPrice, currency } = useCurrency();
  const { language } = useLanguage();
  const [step, setStep] = useState(1);
  const [status, setStatus] = useState('');

  const vehicleOptions = vehicles.map((car) => car.name);

  const buildInitialForm = () => {
    const paramAccommodation = searchParams.get('accommodation');
    const paramVehicle = searchParams.get('vehicle');
    return {
      destinationState: searchParams.get('state') || 'Rajasthan',
      cities: searchParams.get('cities') || 'Jaipur, Udaipur',
      days: Number(searchParams.get('days')) || 4,
      nights: searchParams.get('nights') !== null ? Number(searchParams.get('nights')) : 3,
      adults: 2,
      children: 0,
      accommodation: ACCOMMODATION_OPTIONS.includes(paramAccommodation) ? paramAccommodation : 'Standard Stay',
      vehicle: paramVehicle || '',
      preferences: searchParams.get('preferences') || '',
      name: '',
      phone: '',
      email: ''
    };
  };

  const [form, setForm] = useState(buildInitialForm);
  const prefilledFrom = searchParams.get('state');

  useEffect(() => {
    if (!vehicles.length) return;
    setForm((prev) => {
      if (prev.vehicle && vehicleOptions.includes(prev.vehicle)) return prev;
      return {
        ...prev,
        vehicle: vehicleOptions.find((name) => name.includes('Ertiga')) || vehicleOptions[0] || ''
      };
    });
  }, [vehicles, vehicleOptions]);

  useEffect(() => {
    if (
      searchParams.get('state') ||
      searchParams.get('cities') ||
      searchParams.get('days') ||
      searchParams.get('nights') ||
      searchParams.get('accommodation') ||
      searchParams.get('vehicle') ||
      searchParams.get('preferences')
    ) {
      setForm((prev) => {
        const paramAccommodation = searchParams.get('accommodation');
        const paramVehicle = searchParams.get('vehicle');
        return {
          ...prev,
          destinationState: searchParams.get('state') || prev.destinationState,
          cities: searchParams.get('cities') || prev.cities,
          days: searchParams.get('days') ? Number(searchParams.get('days')) || prev.days : prev.days,
          nights: searchParams.get('nights') !== null ? Number(searchParams.get('nights')) : prev.nights,
          accommodation: ACCOMMODATION_OPTIONS.includes(paramAccommodation) ? paramAccommodation : prev.accommodation,
          vehicle: paramVehicle || prev.vehicle,
          preferences: searchParams.get('preferences') ?? prev.preferences
        };
      });
      setStep(1);
    }
  }, [searchParams]);

  const {
    estimate,
    loading: estimateLoading,
    error: estimateError,
    reload: reloadEstimate
  } = useDebouncedEstimate({
    mode: 'custom_trip',
    days: Number(form.days) || 1,
    nights: Number(form.nights) || 0,
    accommodation: form.accommodation,
    vehicle: form.vehicle || 'Maruti Suzuki Ertiga'
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus('Submitting...');
    try {
      await submitInquiry({
        ...form,
        serviceCategory: 'Custom Trip Builder',
        sourcePage: '/custom-trip',
        preferredLanguage: language,
        preferredCurrency: currency
      });
      setStatus('Inquiry saved! Our team will review and share your final quotation shortly.');
    } catch {
      setStatus('Could not reach backend server yet. Please use WhatsApp or Call (7374817474) for instant confirmation.');
    }
  };

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 760 }}>
        {prefilledFrom && (
          <span className="badge" style={{ marginBottom: 10 }}>
            Customizing {prefilledFrom} itinerary
          </span>
        )}
        <h1>Custom Trip Builder (8-Step Wizard)</h1>
        <p className="muted">Step {step} of 8 — Note: Generated estimates are quotation requests, not confirmed bookings.</p>
        <form className="card" onSubmit={handleSubmit}><div className="card-body">
          {step === 1 && (
            <div className="form-group">
              <label className="label">1. Destination State &amp; Cities</label>
              <select
                className="select"
                value={STATE_OPTIONS.includes(form.destinationState) ? form.destinationState : 'Multi-State / Pan-India'}
                onChange={(e) => setForm({ ...form, destinationState: e.target.value })}
              >
                {STATE_OPTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
              <input className="input" style={{ marginTop: 8 }} value={form.cities} onChange={(e) => setForm({ ...form, cities: e.target.value })} placeholder="Cities & places to visit" />
            </div>
          )}
          {step === 2 && <div className="grid-2"><div className="form-group"><label className="label">2. Days</label><input type="number" className="input" min="1" value={form.days} onChange={(e) => setForm({ ...form, days: e.target.value })} /></div><div className="form-group"><label className="label">Nights</label><input type="number" className="input" min="0" value={form.nights} onChange={(e) => setForm({ ...form, nights: e.target.value })} /></div></div>}
          {step === 3 && <div className="grid-2"><div className="form-group"><label className="label">3. Adults</label><input type="number" className="input" min="1" value={form.adults} onChange={(e) => setForm({ ...form, adults: e.target.value })} /></div><div className="form-group"><label className="label">Children</label><input type="number" className="input" min="0" value={form.children} onChange={(e) => setForm({ ...form, children: e.target.value })} /></div></div>}
          {step === 4 && <div className="form-group"><label className="label">4. Accommodation (Optional Hotel Stay)</label><select className="select" value={form.accommodation} onChange={(e) => setForm({ ...form, accommodation: e.target.value })}>{ACCOMMODATION_OPTIONS.map((option) => <option key={option}>{option}</option>)}</select></div>}
          {step === 5 && (
            <div className="form-group">
              <label className="label">5. Vehicle Preference</label>
              <select className="select" value={form.vehicle} onChange={(e) => setForm({ ...form, vehicle: e.target.value })}>
                {vehicleOptions.length ? (
                  vehicleOptions.map((option) => <option key={option}>{option}</option>)
                ) : (
                  <option value={form.vehicle || ''}>{form.vehicle || 'Loading fleet...'}</option>
                )}
              </select>
            </div>
          )}
          {step === 6 && <div className="form-group"><label className="label">6. Additional Preferences</label><textarea className="textarea" rows="4" value={form.preferences} onChange={(e) => setForm({ ...form, preferences: e.target.value })} placeholder="Sightseeing, hotel category, food, extra stops, special requests..." /></div>}
          {step === 7 && (
            <div>
              <h3>7. Trip Summary</h3>
              <p>{form.destinationState} ({form.cities}) • {form.days}D/{form.nights}N • {form.adults} Adults, {form.children} Children • {form.vehicle} • {form.accommodation}</p>
              {estimateError ? (
                <ApiErrorState message={estimateError} onRetry={reloadEstimate} />
              ) : (
                <h4>
                  Indicative Quotation Estimate:{' '}
                  {estimateLoading || !estimate ? 'Calculating…' : formatPrice(estimate.estimatedTotalINR)}
                </h4>
              )}
            </div>
          )}
          {step === 8 && <div><h3>8. Submit Inquiry</h3><div className="form-group"><label className="label">Full Name</label><input required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div><div className="form-group"><label className="label">Phone / WhatsApp</label><input required className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div><div className="form-group"><label className="label">Email (optional)</label><input type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div><button type="submit" className="btn btn-primary">Submit Quotation Request</button></div>}

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1.25rem' }}>
            <button type="button" className="btn btn-outline" disabled={step === 1} onClick={() => setStep(step - 1)}>Previous</button>
            {step < 8 && <button type="button" className="btn btn-primary" onClick={() => setStep(step + 1)}>Next Step</button>}
          </div>
          {status && <p style={{ marginTop: 12, fontWeight: 600 }}>{status}</p>}
        </div></form>
      </div>
    </section>
  );
}
