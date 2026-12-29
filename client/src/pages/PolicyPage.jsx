import { Link, useParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';

const POLICIES = {
  terms: {
    title: 'Terms & Conditions',
    updated: 'Effective 2026 · Sawariya Tour and Travels',
    intro: 'All private chauffeur tours, intercity transfers, and optional hotel stay arrangements operated by Sawariya Tour and Travels (SawariyaToursTravels.in) are governed by clear written quotations and mutual trip confirmation.',
    sections: [
      {
        heading: 'Scope of Service & Quotations',
        points: [
          'Indicative prices shown across packages and fleet cards are starting estimates; final binding rates are provided in your written trip quotation.',
          'Standard outstation chauffeur billing uses a 250 km per calendar day minimum unless a fixed multi-day circuit or point-to-point drop fare is explicitly agreed.',
          'Highway tolls, state border entry permits, parking fees, and daily driver allowance (bata) are itemized upfront—either billed at actuals or bundled when stated.'
        ]
      },
      {
        heading: 'Itinerary, Timings & Vehicle Care',
        points: [
          'Sightseeing stops follow the agreed daily route and local monument/temple opening hours; reasonable custom photo or meal stops are welcomed.',
          'Luggage and passenger counts must stay within the booked vehicle category capacity (4 pax for Sedan, 6 pax for Ertiga, 7 pax for Innova Crysta).',
          'Any disputes are subject to the jurisdiction of courts in Delhi, Uttar Pradesh & Rajasthan, India.'
        ]
      }
    ]
  },
  privacy: {
    title: 'Privacy Policy',
    updated: 'Effective 2026 · Sawariya Tour and Travels',
    intro: 'We respect your privacy and collect only the details genuinely needed to prepare accurate tour quotations, assign your chauffeur, and coordinate seamless pickups.',
    sections: [
      {
        heading: 'Information We Collect',
        points: [
          'Contact details you submit voluntarily: name, phone/WhatsApp number, and optional email address.',
          'Trip preferences: travel dates, pickup/drop locations, flight or train arrival details (only if shared), group size, and hotel category preference.',
          'Browser preferences stored locally on your device: currency selection, language choice, theme preference, and saved trip shortlist (`localStorage`).'
        ]
      },
      {
        heading: 'How Your Data Is Used & Protected',
        points: [
          'We never sell, rent, or trade traveller contact details to third-party marketing lists.',
          'Necessary pickup information is shared only with your assigned chauffeur and confirmed hotel partner (when hotel arrangement is requested).',
          'To update or delete an inquiry record at any time, contact info@sawariyatourstravels.in or +91 7374817474.'
        ]
      }
    ]
  },
  cancellation: {
    title: 'Cancellation Policy',
    updated: 'Effective 2026 · Clear Slab-Based Terms',
    intro: 'Travel plans can change. Below are our standard cancellation slabs applied to the vehicle booking advance once a trip is confirmed in writing:',
    sections: [
      {
        heading: 'Standard Vehicle & Tour Cancellation Slabs',
        points: [
          '15 days or more before trip start: Free cancellation — 100% of the vehicle booking advance is refunded.',
          '7 to 14 days before trip start: 25% of the vehicle booking advance is retained; 75% is refunded.',
          '3 to 6 days before trip start: 50% of the vehicle booking advance is retained; 50% is refunded.',
          'Within 48 hours of pickup or no-show: Booking advance (or minimum 1-day vehicle tariff) is non-refundable.'
        ]
      },
      {
        heading: 'Hotels, Permits & Peak-Season Exceptions',
        points: [
          'If hotels, desert camps, houseboats, or jungle safari permits were booked at your request, third-party partner cancellation rules apply strictly at actuals.',
          'Peak travel windows (20 December – 5 January, major festivals, or long weekends) may carry stricter hotel/fleet deadlines, which are always disclosed before you confirm.'
        ]
      }
    ]
  },
  refund: {
    title: 'Refund Policy',
    updated: 'Effective 2026 · 5–7 Working Days Processing',
    intro: 'All eligible cancellations and overpayments are refunded promptly without hidden administrative deductions beyond the applicable cancellation slab.',
    sections: [
      {
        heading: 'Refund Timeline & Method',
        points: [
          'Approved refunds are processed within 5 to 7 working days from the date your written cancellation request is acknowledged.',
          'Refunds are credited back to the original payment source (UPI, NEFT/IMPS bank transfer, or card/payment gateway once enabled).',
          'International currency transfers are settled based on the confirmed INR amount minus any intermediary bank/FX fees charged by payment networks.'
        ]
      },
      {
        heading: 'Non-Refundable Components',
        points: [
          'Already-issued monument tickets, national park safari permits, state border taxes paid in advance, and non-refundable hotel deposits cannot be refunded.',
          'Unused sightseeing days after trip commencement are generally non-refundable unless mutually rescheduled with our dispatch desk.'
        ]
      }
    ]
  },
  payment: {
    title: 'Payment Policy',
    updated: 'Effective 2026 · Transparent Milestone Schedule',
    intro: 'Sawariya Tour and Travels keeps payment milestones simple and transparent for both domestic Indian families and international travellers.',
    sections: [
      {
        heading: 'Advance Deposit & Balance Schedule',
        points: [
          'Booking Confirmation Advance: 25% to 30% of the agreed package/vehicle quote to lock your chauffeur, vehicle, and itinerary dates (higher advance may apply if peak-season hotels are bundled).',
          'Balance Payment: Settled upon trip start / arrival pickup—or in agreed milestones for multi-week India circuits.',
          'Foreign currency prices displayed on the website (USD, EUR, GBP, AUD, NZD, CAD, JPY, AED) are live indicative estimates; final invoicing and settlement can be reviewed in INR.'
        ]
      },
      {
        heading: 'Accepted Payment Methods',
        points: [
          'Phase 1: Direct UPI, NEFT/IMPS bank transfer, and INR cash settlement on confirmation.',
          'Phase 3: Online card & UPI checkout via verified Razorpay/Paytm payment gateway with backend signature verification.'
        ]
      }
    ]
  },
  booking: {
    title: 'Booking Policy',
    updated: 'Effective 2026 · Confirmation Workflow',
    intro: 'Submitting an enquiry or Custom Trip Builder form sends a quotation request—a booking is confirmed only after availability verification and written confirmation from our Delhi, UP & Rajasthan team.',
    sections: [
      {
        heading: 'How Confirmation Works',
        points: [
          'Step 1 — Enquiry: Submit your route, travel dates, passenger count, and whether you prefer car-only or car + hotel stay.',
          'Step 2 — Itemized Quote: Receive a clear written breakdown covering vehicle model, inclusions, exclusions, tolls/permits policy, and optional hotel tiers.',
          'Step 3 — Lock Your Booking: Confirm via advance deposit; we share chauffeur name, phone number, and vehicle registration prior to pickup.'
        ]
      },
      {
        heading: 'Optional Hotel Add-Ons & Modifications',
        points: [
          'Hotel stays (3★, 4★, 5★, Heritage Havelis, Desert Camps, Houseboats) are arranged on request and confirmed separately subject to room availability.',
          'Date or route changes requested at least 7 days in advance are accommodated wherever vehicle availability permits.'
        ]
      }
    ]
  }
};

const POLICY_NAV = [
  ['terms', 'Terms & Conditions'],
  ['privacy', 'Privacy Policy'],
  ['cancellation', 'Cancellation Policy'],
  ['refund', 'Refund Policy'],
  ['payment', 'Payment Policy'],
  ['booking', 'Booking Policy']
];

export default function PolicyPage() {
  const { policyKey } = useParams();
  const activeKey = POLICIES[policyKey] ? policyKey : 'terms';
  const content = POLICIES[activeKey];

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 900 }}>
        <span className="section-kicker"><ShieldCheck size={14} /> {content.updated}</span>
        <h1>{content.title}</h1>
        <p className="muted" style={{ fontSize: '1.02rem', marginBottom: '1.75rem' }}>{content.intro}</p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1.75rem' }}>
          {POLICY_NAV.map(([key, label]) => (
            <Link
              key={key}
              to={`/policies/${key}`}
              className={`btn ${activeKey === key ? 'btn-primary' : 'btn-outline'}`}
              style={{ padding: '0.45rem 0.9rem', fontSize: '0.8rem' }}
            >
              {label}
            </Link>
          ))}
        </div>

        <div style={{ display: 'grid', gap: '1.25rem' }}>
          {content.sections.map((section) => (
            <article className="card" key={section.heading}>
              <div className="card-body">
                <h2 style={{ fontSize: '1.35rem', marginBottom: '0.75rem' }}>{section.heading}</h2>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '0.65rem' }}>
                  {section.points.map((point) => (
                    <li key={point} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.55rem', color: 'var(--theme-muted)', fontSize: '0.93rem' }}>
                      <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 4, color: 'var(--theme-primary)' }} />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>

        <div style={{ marginTop: '1.75rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
          <Link to="/contact" className="btn btn-primary">Questions? Contact Us <ArrowRight size={15} /></Link>
          <a href="tel:7374817474" className="btn btn-outline">Call +91 7374817474</a>
        </div>
      </div>
    </section>
  );
}
