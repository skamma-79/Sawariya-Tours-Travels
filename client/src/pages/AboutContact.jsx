import { useState } from 'react';
import { submitInquiry } from '../services/api';

export default function AboutContact() {
  const [status, setStatus] = useState('');
  const [form, setForm] = useState({ name: '', phone: '', email: '', message: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await submitInquiry({ ...form, serviceCategory: 'General Contact', sourcePage: '/contact' });
      setStatus('Thank you! Your inquiry has been saved.');
    } catch {
      setStatus('Backend not reachable yet — please call 7374817474 / 8561997438.');
    }
  };

  return (
    <section className="section">
      <div className="container grid-2">
        <div>
          <h1>About Sawariya Tours and Travels</h1>
          <p>Founded by <strong>Rohit Savariya</strong> in Jaipur, Rajasthan, Sawariya Tours and Travels (Legal Name: Sawariya Tour &amp; Travel) provides transparent, private chauffeur-driven tours, airport transfers, and customized domestic India itineraries.</p>
          <p><strong>Phone / WhatsApp:</strong> 7374817474, 8561997438</p>
          <p><strong>Service Hubs:</strong> Jaipur (Home Base), Delhi / NCR, Agra, Varanasi, Ayodhya &amp; Pan-India.</p>
        </div>
        <form className="card" onSubmit={handleSubmit}><div className="card-body">
          <h3>Send an Inquiry</h3>
          <div className="form-group"><label className="label">Name</label><input required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="form-group"><label className="label">Phone</label><input required className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div className="form-group"><label className="label">Message</label><textarea required className="textarea" rows="4" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></div>
          <button type="submit" className="btn btn-primary">Send Inquiry</button>
          {status && <p style={{ marginTop: 10 }}>{status}</p>}
        </div></form>
      </div>
    </section>
  );
}
