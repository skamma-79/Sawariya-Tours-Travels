import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { updatePageMeta } from '../utils/seo';

export default function TravelStories() {
  useEffect(() => {
    updatePageMeta({
      title: 'Travel Stories & India Field Guides | Sawariya Tour and Travels',
      description: 'Upcoming verified travel guides and real guest journey stories across Jaipur, Agra, Varanasi and Rajasthan with Sawariya Tour and Travels.',
      canonicalPath: '/stories',
      robots: 'noindex, follow'
    });
  }, []);

  return (
    <section className="section">
      <div className="container">
        <h1>Travel Stories &amp; Guides</h1>
        <p className="muted">Genuine customer journeys, Rajasthan destination guides, and travel tips will be published here as verified trips complete.</p>
        <div className="card" style={{ marginTop: '1rem' }}><div className="card-body">
          <h2 style={{ fontSize: '1.17rem' }}>Coming Soon: Verified Jaipur, Agra &amp; Varanasi Field Guides</h2>
          <p className="muted">No fabricated reviews or fake stories are displayed on Sawariya Tour and Travels.</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', marginTop: '0.9rem' }}>
            <Link to="/explore" className="btn btn-primary">Explore India Destinations <ArrowRight size={15} /></Link>
            <Link to="/packages" className="btn btn-outline">Browse Tour Packages</Link>
            <Link to="/custom-trip" className="btn btn-outline">Plan a Custom Trip</Link>
          </div>
        </div></div>
      </div>
    </section>
  );
}
