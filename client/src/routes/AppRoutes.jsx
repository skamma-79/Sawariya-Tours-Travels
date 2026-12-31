import { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, Navigate, useParams } from 'react-router-dom';
import Home from '../pages/Home';
import { LoadingSkeletonGrid } from '../components/common/AsyncState';
import { SUPPORTED_LANGUAGES } from '../i18n';
import { useLanguage } from '../context/LanguageContext';

const ExploreIndia = lazy(() => import('../pages/ExploreIndia'));
const StateDetails = lazy(() => import('../pages/StateDetails'));
const CityDetails = lazy(() => import('../pages/CityDetails'));
const Packages = lazy(() => import('../pages/Packages'));
const PackageDetails = lazy(() => import('../pages/PackageDetails'));
const CustomTrip = lazy(() => import('../pages/CustomTrip'));
const VehicleRental = lazy(() => import('../pages/VehicleRental'));
const BookRide = lazy(() => import('../pages/BookRide'));
const TravelByMood = lazy(() => import('../pages/TravelByMood'));
const TravelStories = lazy(() => import('../pages/TravelStories'));
const AboutContact = lazy(() => import('../pages/AboutContact'));
const CustomerDashboard = lazy(() => import('../pages/CustomerDashboard'));
const AuthPage = lazy(() => import('../pages/AuthPage'));
const PolicyPage = lazy(() => import('../pages/PolicyPage'));
const AdminDashboard = lazy(() => import('../admin/AdminDashboard'));
const NotFound = lazy(() => import('../pages/NotFound'));

const NON_DEFAULT_LANG_CODES = SUPPORTED_LANGUAGES.map((l) => l.code).filter((code) => code !== 'en');

function RouteLoader() {
  return (
    <section className="section">
      <div className="container">
        <LoadingSkeletonGrid count={3} columns={3} compact />
      </div>
    </section>
  );
}

function EnglishRedirect() {
  const { '*': splat = '' } = useParams();
  return <Navigate to={splat ? `/${splat}` : '/'} replace />;
}

function LocaleRouteSync({ code, children }) {
  const { language, setLanguage, clearRouteLanguage } = useLanguage();
  useEffect(() => {
    if (code && language !== code) {
      setLanguage(code, { persist: false });
    }
    return () => {
      if (code) clearRouteLanguage?.();
    };
  }, [code, language, setLanguage, clearRouteLanguage]);
  return children;
}

function CoreRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/explore" element={<ExploreIndia />} />
      <Route path="/destinations" element={<Navigate to="/explore" replace />} />
      <Route path="/explore/:stateId" element={<StateDetails />} />
      <Route path="/explore/:stateId/:cityId" element={<CityDetails />} />
      <Route path="/packages" element={<Packages />} />
      <Route path="/packages/:slug" element={<PackageDetails />} />
      <Route path="/custom-trip" element={<CustomTrip />} />
      <Route path="/fleet" element={<VehicleRental />} />
      <Route path="/book-a-ride" element={<BookRide />} />
      <Route path="/travel-by-mood" element={<TravelByMood />} />
      <Route path="/travel-styles" element={<Navigate to="/travel-by-mood" replace />} />
      <Route path="/stories" element={<TravelStories />} />
      <Route path="/about" element={<AboutContact />} />
      <Route path="/contact" element={<AboutContact />} />
      <Route path="/my-bookings" element={<CustomerDashboard />} />
      <Route path="/login" element={<AuthPage initialMode="login" />} />
      <Route path="/register" element={<AuthPage initialMode="register" />} />
      <Route path="/policies/:policyKey" element={<PolicyPage />} />
      <Route path="/admin" element={<AdminDashboard />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<RouteLoader />}>
      <Routes>
        <Route path="/en" element={<Navigate to="/" replace />} />
        <Route path="/en/*" element={<EnglishRedirect />} />
        {NON_DEFAULT_LANG_CODES.map((code) => (
          <Route
            key={code}
            path={`/${code}/*`}
            element={(
              <LocaleRouteSync code={code}>
                <CoreRoutes />
              </LocaleRouteSync>
            )}
          />
        ))}
        <Route path="/*" element={<CoreRoutes />} />
      </Routes>
    </Suspense>
  );
}
