import { useState } from 'react';
import { submitInquiry } from '../services/api';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';

export default function CustomTrip() {
  const { formatPrice, currency } = useCurrency();
  const { language } = useLanguage();
  const [step, setStep] = useState(1);
  const [status, setStatus] = useState('');
  const [form, setForm] = useState({
    destinationState: 'Rajasthan', cities: 'Jaipur, Udaipur', days: 4, nights: 3,
    adults: 2, children: 0, accommodation: 'Standard Stay', vehicle: 'Maruti Suzuki Ertiga',
    preferences: '', name: '', phone: '', email: ''
  });

  const estimateINR = (Number(form.days) || 1) * 3800 + (form.accommodation === 'No hotel required' ? 0 : Number(form.nights) * 2800);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus('Submitting...');
    try {
      await submitInquiry({
        ...form,
        serviceCategory: 'Custom Trip Builder',
        sourcePage: '/custom-trip',
        preferredLanguage: language,
        preferredCurrency: currency,
        estimatedAmountINR: estimateINR
      });
      setStatus('Inquiry saved! Our team will review and share your final quotation shortly.');
    } catch {
      setStatus('Could not reach backend server yet. Please use WhatsApp or Call (7374817474) for instant confirmation.');
    }
  };

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 760 }}>
        <h1>Custom Trip Builder (8-Step Wizard)</h1>
        <p className="muted">Step {step} of 8 — Note: Generated estimates are quotation requests, not confirmed bookings.</p>
        <form className="card" onSubmit={handleSubmit}><div className="card-body">
          {step === 1 && <div className="form-group"><label className="label">1. Destination State &amp; Cities</label><input className="input" value={form.destinationState} onChange={(e) => setForm({ ...form, destinationState: e.target.value })} placeholder="State" /><input className="input" style={{ marginTop: 8 }} value={form.cities} onChange={(e) => setForm({ ...form, cities: e.target.value })} placeholder="Cities to visit" /></div>}
          {step === 2 && <div className="grid-2"><div className="form-group"><label className="label">2. Days</label><input type="number" className="input" min="1" value={form.days} onChange={(e) => setForm({ ...form, days: e.target.value })} /></div><div className="form-group"><label className="label">Nights</label><input type="number" className="input" min="0" value={form.nights} onChange={(e) => setForm({ ...form, nights: e.target.value })} /></div></div>}
          {step === 3 && <div className="grid-2"><div className="form-group"><label className="label">3. Adults</label><input type="number" className="input" min="1" value={form.adults} onChange={(e) => setForm({ ...form, adults: e.target.value })} /></div><div className="form-group"><label className="label">Children</label><input type="number" className="input" min="0" value={form.children} onChange={(e) => setForm({ ...form, children: e.target.value })} /></div></div>}
          {step === 4 && <div className="form-group"><label className="label">4. Accommodation</label><select className="select" value={form.accommodation} onChange={(e) => setForm({ ...form, accommodation: e.target.value })}><option>No hotel required</option><option>Budget stay</option><option>Standard Stay</option><option>Premium hotel</option><option>Luxury hotel</option></select></div>}
          {step === 5 && <div className="form-group"><label className="label">5. Vehicle Preference</label><select className="select" value={form.vehicle} onChange={(e) => setForm({ ...form, vehicle: e.target.value })}><option>Maruti Suzuki Swift Dzire</option><option>Toyota Etios</option><option>Maruti Suzuki Ertiga</option><option>Toyota Innova Crysta</option></select></div>}
          {step === 6 && <div className="form-group"><label className="label">6. Additional Preferences</label><textarea className="textarea" rows="4" value={form.preferences} onChange={(e) => setForm({ ...form, preferences: e.target.value })} placeholder="Sightseeing, food, extra stops, special requests..." /></div>}
          {step === 7 && <div><h3>7. Trip Summary</h3><p>{form.destinationState} ({form.cities}) • {form.days}D/{form.nights}N • {form.adults} Adults, {form.children} Children • {form.vehicle} • {form.accommodation}</p><h4>Indicative Quotation Estimate: {formatPrice(estimateINR)}</h4></div>}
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
