import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Home from '../pages/Home';
import { LoadingSkeletonGrid } from '../components/common/AsyncState';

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

function RouteLoader() {
  return (
    <section className="section">
      <div className="container">
        <LoadingSkeletonGrid count={3} columns={3} compact />
      </div>
    </section>
  );
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<RouteLoader />}>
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
    </Suspense>
  );
}
