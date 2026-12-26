import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CarFront, MapPin } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import BookRideForm from '../components/fleet/BookRideForm';
import CarRentalBuilder from '../components/fleet/CarRentalBuilder';

export default function BookRide() {
  const [searchParams] = useSearchParams();
  const { t } = useLanguage();

  const shouldDefaultCityMode = Boolean(
    searchParams.get('pickup') || searchParams.get('destination') || searchParams.get('city')
  );
  const [mode, setMode] = useState(shouldDefaultCityMode ? 'city' : 'rental');

  useEffect(() => {
    const paramMode = searchParams.get('mode');
    if (paramMode === 'rental' || searchParams.get('chauffeur')) {
      setMode('rental');
    } else if (searchParams.get('pickup') || searchParams.get('destination') || searchParams.get('city')) {
      setMode('city');
    }
  }, [searchParams]);

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 980 }}>
        <div className="book-ride-mode-head">
          <div>
            <h1>{mode === 'rental' ? t('pages.fleetTitle') : t('pages.bookRideTitle')}</h1>
            <p className="muted">
              {mode === 'rental'
                ? 'Flexible 12 Hours / 80 km car hire (with chauffeur checked by default — uncheck for car-only, no destination lock-in).'
                : 'Select your state and city to request a point-to-point ride or city sightseeing transfer.'}
            </p>
          </div>
          <div className="book-ride-mode-switch" role="tablist" aria-label="Choose booking mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'rental'}
              className={mode === 'rental' ? 'is-active' : ''}
              onClick={() => setMode('rental')}
            >
              <CarFront size={15} /> Flexible Car Rental (12h / 80km)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'city'}
              className={mode === 'city' ? 'is-active' : ''}
              onClick={() => setMode('city')}
            >
              <MapPin size={15} /> {t('pages.bookRideTitle')}
            </button>
          </div>
        </div>

        {mode === 'rental' ? (
          <CarRentalBuilder sourcePage="/book-a-ride" />
        ) : (
          <BookRideForm sourcePage="/book-a-ride" />
        )}
      </div>
    </section>
  );
}
