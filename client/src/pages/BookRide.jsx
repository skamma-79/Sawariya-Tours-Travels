import { useLanguage } from '../context/LanguageContext';
import BookRideForm from '../components/fleet/BookRideForm';

export default function BookRide() {
  const { t } = useLanguage();

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 780 }}>
        <h1>{t('pages.bookRideTitle')}</h1>
        <BookRideForm sourcePage="/book-a-ride" />
      </div>
    </section>
  );
}
