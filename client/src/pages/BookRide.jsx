import { useState } from 'react';
import { submitInquiry } from '../services/api';

const CATEGORIES = [
  'Local city ride', 'Airport pickup', 'Airport drop', 'Outstation one-way',
  'Outstation round-trip', 'Same-day return', 'Multi-day vehicle rental',
  'Full-day sightseeing', 'Multi-city travel', 'Private chauffeur-driven tour'
];

export default function BookRide() {
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState({
    tripCategory: CATEGORIES[0], pickup: '', destination: '', pickupDate: '',
    pickupTime: '', passengers: 2, vehicle: 'Swift Dzire', name: '', phone: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await submitInquiry({ ...form, serviceCategory: 'Ride Booking', sourcePage: '/book-a-ride' });
      setMsg('Ride request received! Our team will confirm availability and final fare.');
    } catch {
      setMsg('Backend offline right now. Please call 7374817474 or WhatsApp us.');
    }
  };

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 720 }}>
        <h1>Book a Ride</h1>
        <form className="card" onSubmit={handleSubmit}><div className="card-body">
          <div className="form-group"><label className="label">Trip Category</label><select className="select" value={form.tripCategory} onChange={(e) => setForm({ ...form, tripCategory: e.target.value })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
          <div className="grid-2">
            <div className="form-group"><label className="label">Pickup Location</label><input required className="input" value={form.pickup} onChange={(e) => setForm({ ...form, pickup: e.target.value })} /></div>
            <div className="form-group"><label className="label">Destination</label><input required className="input" value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} /></div>
          </div>
          <div className="grid-2">
            <div className="form-group"><label className="label">Pickup Date</label><input type="date" className="input" value={form.pickupDate} onChange={(e) => setForm({ ...form, pickupDate: e.target.value })} /></div>
            <div className="form-group"><label className="label">Pickup Time</label><input type="time" className="input" value={form.pickupTime} onChange={(e) => setForm({ ...form, pickupTime: e.target.value })} /></div>
          </div>
          <div className="grid-2">
            <div className="form-group"><label className="label">Name</label><input required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="form-group"><label className="label">Phone</label><input required className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          </div>
          <button type="submit" className="btn btn-primary">Submit Ride Request</button>
          {msg && <p style={{ marginTop: 12, fontWeight: 600 }}>{msg}</p>}
        </div></form>
      </div>
    </section>
  );
}
