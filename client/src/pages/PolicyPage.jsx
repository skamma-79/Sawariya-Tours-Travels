import { useParams } from 'react-router-dom';

const POLICY_COPY = {
  terms: { title: 'Terms & Conditions', body: 'All services by Sawariya Tours and Travels (Sawariya Tour & Travel) are subject to availability, transparent written quotation, and confirmation prior to trip dispatch.' },
  privacy: { title: 'Privacy Policy', body: 'We collect only necessary contact and trip details to respond to your inquiry and coordinate chauffeur services. Location sharing (future feature) requires explicit user consent.' },
  cancellation: { title: 'Cancellation Policy', body: 'Cancellation terms depend on vehicle category, season, and hotel partner policies, communicated clearly on your booking confirmation.' },
  refund: { title: 'Refund Policy', body: 'Eligible refunds are processed to the original payment method after backend verification and deducting any non-refundable partner charges.' },
  payment: { title: 'Payment Policy', body: 'Phase 1 operates on manual booking confirmation. Online payment gateway (UPI, Cards, Razorpay/Paytm) with strict backend signature verification will be active in Phase 3.' },
  booking: { title: 'Booking Policy', body: 'Custom trip builder estimates are quotation requests, not confirmed bookings. A booking is confirmed only after written confirmation from Sawariya Tours and Travels.' }
};

export default function PolicyPage() {
  const { policyKey } = useParams();
  const content = POLICY_COPY[policyKey] || POLICY_COPY.terms;
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 800 }}>
        <h1>{content.title}</h1>
        <p style={{ marginTop: '1rem' }}>{content.body}</p>
      </div>
    </section>
  );
}
