import { Routes, Route, Navigate } from 'react-router-dom';
import Home from '../pages/Home';
import ExploreIndia from '../pages/ExploreIndia';
import StateDetails from '../pages/StateDetails';
import CityDetails from '../pages/CityDetails';
import Packages from '../pages/Packages';
import PackageDetails from '../pages/PackageDetails';
import CustomTrip from '../pages/CustomTrip';
import VehicleRental from '../pages/VehicleRental';
import BookRide from '../pages/BookRide';
import TravelByMood from '../pages/TravelByMood';
import TravelStories from '../pages/TravelStories';
import AboutContact from '../pages/AboutContact';
import CustomerDashboard from '../pages/CustomerDashboard';
import PolicyPage from '../pages/PolicyPage';
import AdminDashboard from '../admin/AdminDashboard';
import NotFound from '../pages/NotFound';

export default function AppRoutes() {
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
      <Route path="/policies/:policyKey" element={<PolicyPage />} />
      <Route path="/admin" element={<AdminDashboard />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
