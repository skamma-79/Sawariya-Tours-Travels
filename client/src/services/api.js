import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  timeout: 12000
});

export const fetchPackages = (params) => api.get('/packages', { params });
export const fetchPackageBySlug = (slug) => api.get(`/packages/${slug}`);
export const fetchVehicles = () => api.get('/vehicles');
export const submitInquiry = (payload) => api.post('/inquiries', payload);
export const estimateFare = (payload) => api.post('/pricing/estimate', payload);
export const fetchMyBookings = (token) =>
  api.get('/bookings/my', { headers: { Authorization: `Bearer ${token}` } });

export default api;
