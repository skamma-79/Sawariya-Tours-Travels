import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Award, Briefcase, Calendar, Mail, MapPin, Phone } from 'lucide-react';
import WhatsAppIcon from '../components/layout/WhatsAppIcon';
import { FOUNDER_PROFILE } from '../data/brand';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';
import { submitInquiry } from '../services/api';
import {
  collectValidationErrors,
  validateEmailField,
  validateNameField,
  validatePhoneField,
  validateRequiredText
} from '../utils/inquiryValidation';
import { buildBreadcrumbListSchema, getSiteUrl, resolveAbsoluteUrl, updatePageMeta } from '../utils/seo';
import PageBreadcrumb from '../components/common/PageBreadcrumb';
import { buildWhatsAppUrl } from '../utils/whatsapp';
import './AboutContact.css';

export default function AboutContact() {
  const { pathname } = useLocation();
  const isContactRoute = pathname === '/contact';
  const { currency } = useCurrency();
  const { language } = useLanguage();
  const [status, setStatus] = useState('');
  const [form, setForm] = useState({ name: '', phone: '', email: '', message: '' });
  const [fieldErrors, setFieldErrors] = useState({});

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) setFieldErrors((prev) => ({ ...prev, [key]: '' }));
  };

  useEffect(() => {
    const siteUrl = getSiteUrl();
    const activePath = isContactRoute ? '/contact' : '/about';
    const travelAgencyEntity = {
      '@type': 'TravelAgency',
      '@id': `${siteUrl}/#travelagency`,
      name: 'Sawariya Tour and Travels',
      url: siteUrl,
      logo: resolveAbsoluteUrl('/images/og-sawariya-india-tours.jpg'),
      image: resolveAbsoluteUrl('/images/og-sawariya-india-tours.jpg'),
      priceRange: '₹₹–₹₹₹',
      foundingDate: String(FOUNDER_PROFILE.foundedYear),
      founder: {
        '@type': 'Person',
        name: FOUNDER_PROFILE.name,
        email: FOUNDER_PROFILE.email
      },
      email: FOUNDER_PROFILE.companyEmail,
      telephone: ['+91-7374817474', '+91-8561997438'],
      areaServed: ['Delhi', 'Uttar Pradesh', 'Rajasthan', 'India'],
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Jaipur',
        addressRegion: 'Rajasthan',
        postalCode: '302001',
        addressCountry: 'IN'
      },
      openingHoursSpecification: [
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
          opens: '00:00',
          closes: '23:59'
        }
      ],
      contactPoint: {
        '@type': 'ContactPoint',
        telephone: '+91-7374817474',
        email: FOUNDER_PROFILE.companyEmail,
        contactType: 'reservations and customer support'
      }
    };

    const pageSchema = isContactRoute
      ? {
          '@type': 'ContactPage',
          name: 'Contact Sawariya Tour and Travels',
          description: 'Reservations phone, WhatsApp, and direct quotation inquiry desk for private India tours and chauffeur-driven cabs.',
          url: resolveAbsoluteUrl('/contact'),
          mainEntity: travelAgencyEntity
        }
      : {
          '@type': 'AboutPage',
          name: 'About Sawariya Tour and Travels',
          description: `Company overview and founder profile for ${FOUNDER_PROFILE.name} (operating private India chauffeur tours since ${FOUNDER_PROFILE.foundedYear}).`,
          url: resolveAbsoluteUrl('/about'),
          mainEntity: travelAgencyEntity
        };

    updatePageMeta({
      title: isContactRoute
        ? 'Contact & Private Cab Inquiry Desk | Sawariya Travels'
        : `About Us — Private Tours Since ${FOUNDER_PROFILE.foundedYear} | Sawariya Travels`,
      description: isContactRoute
        ? 'Contact Sawariya Tour and Travels by phone (+91 7374817474), WhatsApp or email for private India tour quotes, outstation cabs & corporate billing.'
        : `Founded in ${FOUNDER_PROFILE.foundedYear} by ${FOUNDER_PROFILE.name} (${FOUNDER_PROFILE.experienceYears} years experience), Sawariya Tour and Travels provides private chauffeur tours across India.`,
      canonicalPath: activePath,
      robots: 'index, follow',
      image: '/images/og-sawariya-india-tours.jpg',
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          buildBreadcrumbListSchema([
            { name: 'Home', path: '/' },
            { name: isContactRoute ? 'Contact' : 'About', path: activePath }
          ]),
          pageSchema
        ].filter(Boolean)
      }
    });
  }, [isContactRoute]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const check = collectValidationErrors([
      ['name', validateNameField(form.name)],
      ['phone', validatePhoneField(form.phone)],
      ['email', validateEmailField(form.email, { required: true })],
      ['message', validateRequiredText(form.message, 'Message', { min: 5 })]
    ]);
    if (!check.valid) {
      setFieldErrors(check.errors);
      setStatus(check.summary);
      return;
    }
    setFieldErrors({});
    try {
      const res = await submitInquiry({
        ...form,
        serviceCategory: 'General Contact',
        sourcePage: isContactRoute ? '/contact' : '/about'
      });
      const refId = res?.data?.data?.inquiry?.referenceId || res?.data?.inquiry?.referenceId;
      setStatus(`Thank you! Your inquiry${refId ? ` (${refId})` : ''} has been received. We will reach out shortly.`);
      setForm({ name: '', phone: '', email: '', message: '' });
    } catch {
      setStatus(`Backend not reachable right now — please call ${FOUNDER_PROFILE.phones.join(' / ')} or email ${FOUNDER_PROFILE.email}.`);
    }
  };

  const whatsappUrl = buildWhatsAppUrl({
    page: isContactRoute ? '/contact' : '/about',
    item: isContactRoute ? 'Direct Booking & Quote Support' : 'General Tour & Chauffeur Inquiry',
    currency,
    language
  });

  return (
    <section className="section about-page-section">
      <div className="container">
        <PageBreadcrumb items={[{ name: 'Home', path: '/' }, { name: isContactRoute ? 'Contact' : 'About', path: isContactRoute ? '/contact' : '/about' }]} />
        <div className="about-page-head">
          <span className="section-kicker">
            {isContactRoute
              ? '— \u00A0 RESERVATIONS, QUOTATIONS & SUPPORT DESK'
              : `— \u00A0 SINCE ${FOUNDER_PROFILE.foundedYear} · ${FOUNDER_PROFILE.baseCity.toUpperCase()}`}
          </span>
          <h1>{isContactRoute ? 'Contact Sawariya Tour and Travels' : 'About Sawariya Tour and Travels'}</h1>
          <p className="muted">
            {isContactRoute
              ? `Reach our Delhi, UP & Rajasthan reservations desk by phone (+91 ${FOUNDER_PROFILE.phones[0]} / +91 ${FOUNDER_PROFILE.phones[1]}), WhatsApp, or email for written private tour quotations, local car rentals, and outstation cab support.`
              : `Established in ${FOUNDER_PROFILE.foundedYear} by ${FOUNDER_PROFILE.name}, delivering private AC chauffeur tours, curated multi-city journeys, and transparent car rentals across India.`}
          </p>
        </div>

        <div className="about-layout-grid">
          <div className="about-info-col">
            {isContactRoute ? (
              <article className="founder-bio-card">
                <div className="founder-bio-top">
                  <span className="founder-monogram" aria-hidden="true">ST</span>
                  <div>
                    <span className="founder-role">DIRECT RESERVATIONS &amp; DESK CHANNELS</span>
                    <h2>Book Quotes, Cabs &amp; Corporate Inquiries</h2>
                  </div>
                </div>

                <div className="founder-stat-pills">
                  <span><Phone size={13} /> Direct Phone &amp; WhatsApp</span>
                  <span><Mail size={13} /> Written Quotations</span>
                  <span><MapPin size={13} /> Delhi · UP · Rajasthan</span>
                </div>

                <p>
                  Whether you need a custom Golden Triangle itinerary, a point-to-point outstation cab, a flexible 6h–12h chauffeur rental, or corporate travel assistance, share your dates and passenger count to receive a transparent itemized quote.
                </p>

                <div className="founder-contact-list">
                  <a href={`mailto:${FOUNDER_PROFILE.companyEmail}`}>
                    <Mail size={15} />
                    <span><strong>Reservations &amp; Privacy Desk:</strong> {FOUNDER_PROFILE.companyEmail}</span>
                  </a>
                  <a href={`mailto:${FOUNDER_PROFILE.email}`}>
                    <Mail size={15} />
                    <span><strong>Founder Escalation ({FOUNDER_PROFILE.name}):</strong> {FOUNDER_PROFILE.email}</span>
                  </a>
                  <a href={`tel:${FOUNDER_PROFILE.phones[0]}`}>
                    <Phone size={15} />
                    <span><strong>Phone / WhatsApp:</strong> +91 {FOUNDER_PROFILE.phones[0]}, +91 {FOUNDER_PROFILE.phones[1]}</span>
                  </a>
                  <div>
                    <MapPin size={15} />
                    <span><strong>Service Hubs:</strong> Delhi / NCR, Uttar Pradesh (Agra, Varanasi, Ayodhya, Mathura), Rajasthan (Jaipur, Udaipur) &amp; Pan-India</span>
                  </div>
                </div>

                <div style={{ marginTop: '1rem', display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
                  <a href={whatsappUrl} target="_blank" rel="noreferrer" className="btn btn-whatsapp">
                    <WhatsAppIcon size={16} /> Chat on WhatsApp
                  </a>
                  <Link to="/custom-trip" className="btn btn-primary">Plan Custom Trip</Link>
                  <Link to="/book-a-ride" className="btn btn-outline">Outstation Cab Rates</Link>
                  <Link to="/packages" className="btn btn-outline">Tour Packages</Link>
                  <Link to="/fleet" className="btn btn-outline">View Chauffeur Fleet</Link>
                  <Link to="/policies/booking" className="btn btn-outline">Booking Policy</Link>
                  <Link to="/about" className="btn btn-outline">About Company</Link>
                </div>
              </article>
            ) : (
              <article className="founder-bio-card">
                <div className="founder-bio-top">
                  <span className="founder-monogram" aria-hidden="true">RS</span>
                  <div>
                    <span className="founder-role">{FOUNDER_PROFILE.role}</span>
                    <h2>{FOUNDER_PROFILE.name}</h2>
                  </div>
                </div>

                <div className="founder-stat-pills">
                  <span><Calendar size={13} /> Since {FOUNDER_PROFILE.foundedYear}</span>
                  <span><Award size={13} /> {FOUNDER_PROFILE.experienceYears} Years Experience</span>
                  <span><Briefcase size={13} /> Multi-Business Owner</span>
                </div>

                <p>
                  <strong>{FOUNDER_PROFILE.name}</strong> is a Delhi, UP &amp; Rajasthan-based entrepreneur who owns and operates multiple business ventures, with <strong>Sawariya Tour and Travels</strong> serving as one of his flagship hospitality and travel enterprises.
                </p>
                <p>
                  Backed by <strong>{FOUNDER_PROFILE.experienceYears} years of hands-on industry experience</strong>, he founded <strong>Sawariya Tour and Travels in {FOUNDER_PROFILE.foundedYear} (since {FOUNDER_PROFILE.foundedYear})</strong> with a clear mission: transparent pricing, well-maintained private AC vehicles, courteous highway chauffeurs, and personal support for both domestic families and international travellers.
                </p>
                <p>
                  From private airport pickups in Delhi / NCR to heritage circuits across Rajasthan and spiritual journeys in Varanasi, Ayodhya, and Mathura, guests can book vehicle-only chauffeur hire or optional 3★, 4★, and 5★ stays with clear written confirmation.
                </p>

                <div className="founder-contact-list">
                  <a href={`mailto:${FOUNDER_PROFILE.email}`}>
                    <Mail size={15} />
                    <span><strong>Founder Email:</strong> {FOUNDER_PROFILE.email}</span>
                  </a>
                  <a href={`tel:${FOUNDER_PROFILE.phones[0]}`}>
                    <Phone size={15} />
                    <span><strong>Phone / WhatsApp:</strong> +91 {FOUNDER_PROFILE.phones[0]}, +91 {FOUNDER_PROFILE.phones[1]}</span>
                  </a>
                  <div>
                    <MapPin size={15} />
                    <span><strong>Office &amp; Service Hubs:</strong> Delhi / NCR, Uttar Pradesh (Agra, Varanasi, Ayodhya, Mathura), Rajasthan (Jaipur, Udaipur) &amp; Pan-India</span>
                  </div>
                </div>

                <div style={{ marginTop: '1rem', display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
                  <Link to="/packages" className="btn btn-primary">Explore Tour Packages</Link>
                  <Link to="/explore" className="btn btn-outline">India Destinations</Link>
                  <Link to="/fleet" className="btn btn-outline">Compare Chauffeur Fleet</Link>
                  <Link to="/book-a-ride" className="btn btn-outline">Book Outstation Ride</Link>
                  <Link to="/custom-trip" className="btn btn-outline">Custom Trip Builder</Link>
                  <Link to="/contact" className="btn btn-outline">Contact Operations Desk</Link>
                  <a href={whatsappUrl} target="_blank" rel="noreferrer" className="btn btn-whatsapp">
                    <WhatsAppIcon size={16} /> Chat on WhatsApp
                  </a>
                </div>
              </article>
            )}
          </div>

          <form id="send-inquiry" className="card about-inquiry-card" noValidate onSubmit={handleSubmit}>
            <div className="card-body">
              <span className="section-kicker">— &nbsp; DIRECT CONTACT</span>
              <h2>Send an Inquiry</h2>
              <p className="muted" style={{ fontSize: '0.86rem', marginBottom: '1rem' }}>
                Share your contact details and travel question — our Delhi, UP &amp; Rajasthan desk responds promptly.
              </p>

              <div className="form-group">
                <label className="label" htmlFor="contact-name">Name *</label>
                <input
                  id="contact-name"
                  required
                  className={`input ${fieldErrors.name ? 'is-invalid' : ''}`}
                  placeholder="Your full name"
                  value={form.name}
                  onChange={(e) => updateField('name', e.target.value)}
                />
                {fieldErrors.name && <span className="field-error-msg">{fieldErrors.name}</span>}
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="label" htmlFor="contact-phone">Phone Number (10 digits) *</label>
                  <input
                    id="contact-phone"
                    type="tel"
                    inputMode="numeric"
                    required
                    className={`input ${fieldErrors.phone ? 'is-invalid' : ''}`}
                    placeholder="10-digit mobile number (e.g. 9876543210)"
                    value={form.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                  />
                  {fieldErrors.phone && <span className="field-error-msg">{fieldErrors.phone}</span>}
                </div>
                <div className="form-group">
                  <label className="label" htmlFor="contact-email">Email ID *</label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    className={`input ${fieldErrors.email ? 'is-invalid' : ''}`}
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={(e) => updateField('email', e.target.value)}
                  />
                  {fieldErrors.email && <span className="field-error-msg">{fieldErrors.email}</span>}
                </div>
              </div>

              <div className="form-group">
                <label className="label" htmlFor="contact-message">Message *</label>
                <textarea
                  id="contact-message"
                  required
                  className={`textarea ${fieldErrors.message ? 'is-invalid' : ''}`}
                  rows="4"
                  placeholder="Tell us about your route, dates, vehicle preference, or question..."
                  value={form.message}
                  onChange={(e) => updateField('message', e.target.value)}
                />
                {fieldErrors.message && <span className="field-error-msg">{fieldErrors.message}</span>}
              </div>

              {Object.values(fieldErrors).some(Boolean) && status && (
                <div className="form-validation-banner" role="alert">{status}</div>
              )}

              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                Send Inquiry
              </button>
              {status && !Object.values(fieldErrors).some(Boolean) && (
                <p style={{ marginTop: 12, fontWeight: 600 }}>{status}</p>
              )}
            </div>
          </form>
        </div>

        <aside className="city-stay-box" style={{ marginTop: '2.25rem' }}>
          <div>
            <span className="section-kicker">— &nbsp; WHAT HAPPENS AFTER YOU ENQUIRE</span>
            <h2>Written Quotes, Confirmed Chauffeurs &amp; Service Standards</h2>
            <p className="muted">
              Submitting an inquiry carries no payment obligation. Once routes, vehicle class (Swift Dzire, Etios, Ertiga, or Innova Crysta), and optional 3★–5★ stays are finalized, guests receive written fare terms, vehicle details, and chauffeur contact coordination ahead of pickup.
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <Link to="/policies/booking" className="btn btn-outline">Booking Policy</Link>
            <Link to="/policies/cancellation" className="btn btn-outline">Cancellation Policy</Link>
            <Link to="/custom-trip" className="btn btn-primary">Plan Custom Itinerary</Link>
          </div>
        </aside>
      </div>
    </section>
  );
}
