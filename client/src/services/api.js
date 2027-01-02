import axios from 'axios';

const AUTH_TOKEN_KEY = 'stt_auth_token';

function normalizeApiBaseUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) {
    return import.meta.env.DEV ? 'http://localhost:5000/api' : '/api';
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
  }
  return trimmed;
}

const baseURL = normalizeApiBaseUrl(
  import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ''
);

export function getAuthToken() {
  try {
    return window.localStorage.getItem(AUTH_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) window.localStorage.setItem(AUTH_TOKEN_KEY, token);
    else window.localStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    // Ignore storage restriction errors cleanly
  }
}

export function clearAuthToken() {
  setAuthToken('');
}

const api = axios.create({
  baseURL,
  timeout: 45000
});

api.interceptors.request.use((config) => {
  const nextConfig = { ...config };
  const token = getAuthToken();
  if (token && !nextConfig.headers?.Authorization) {
    nextConfig.headers = {
      ...nextConfig.headers,
      Authorization: `Bearer ${token}`
    };
  }
  return nextConfig;
});

api.interceptors.response.use(
  (response) => {
    const contentType = String(response?.headers?.['content-type'] || '').toLowerCase();
    const isHtmlPayload =
      contentType.includes('text/html') ||
      (typeof response?.data === 'string' && /^\s*<!doctype\s+html|^\s*<html/i.test(response.data));

    if (isHtmlPayload) {
      const htmlError = new Error(
        'Backend API returned HTML instead of JSON. Configure VITE_API_URL in Vercel or add a /api proxy rewrite.'
      );
      htmlError.code = 'HTML_RESPONSE_ERROR';
      htmlError.response = response;
      return Promise.reject(htmlError);
    }

    return response;
  },
  (error) => Promise.reject(error)
);

export const fetchPackages = (params) => api.get('/packages', { params });
export const fetchPackageBySlug = (slug) => api.get(`/packages/${slug}`);
export const fetchVehicles = (params) => api.get('/vehicles', { params });
export const fetchVehicleBySlug = (slugOrId) => api.get(`/vehicles/${slugOrId}`);
export const fetchMoods = (params) => api.get('/moods', { params });
export const fetchMoodBySlug = (slugOrId) => api.get(`/moods/${slugOrId}`);
export const fetchStates = (params) => api.get('/destinations/states', { params });
export const fetchStateBySlug = (slug) => api.get(`/destinations/states/${slug}`);
export const fetchCityBySlug = (stateSlug, citySlug) =>
  api.get(`/destinations/states/${stateSlug}/cities/${citySlug}`);
export const fetchRoutes = (params) => api.get('/routes', { params });
export const fetchOneWayFares = (params) => api.get('/routes/one-way-fares', { params });
export const fetchRouteBySlug = (slug) => api.get(`/routes/${slug}`);
export const fetchPricingConfig = () => api.get('/pricing/config');

// Auth endpoints
export const registerUser = (payload) => api.post('/auth/register', payload);
export const loginUser = (payload) => api.post('/auth/login', payload);
export const fetchCurrentUser = () => api.get('/auth/me');

// Inquiry & Booking endpoints
export const submitInquiry = (payload) => api.post('/inquiries', payload);
export const estimateFare = (payload, config) => api.post('/pricing/estimate', payload, config);
export const createBooking = (payload) => api.post('/bookings', payload);
export const fetchMyBookings = (token) =>
  api.get('/bookings/my', token ? { headers: { Authorization: `Bearer ${token}` } } : undefined);
export const fetchBookingById = (id) => api.get(`/bookings/${id}`);
export const cancelBooking = (id, payload) => api.patch(`/bookings/${id}/cancel`, payload || {});

// Review endpoints
export const fetchReviews = (params) => api.get('/reviews', { params });
export const submitReview = (payload, idempotencyKey) =>
  api.post(
    '/reviews',
    payload,
    idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : undefined
  );

// Admin Overview & Config
export const fetchAdminOverview = () => api.get('/admin/overview');
export const fetchAdminUploadConfig = () => api.get('/admin/upload-config');
export const updatePricingConfig = (payload) => api.put('/pricing/config', payload);

// Admin Vehicles CRUD
export const fetchAdminVehicles = () => api.get('/admin/vehicles');
export const createVehicle = (payload) => api.post('/vehicles', payload);
export const updateVehicle = (slugOrId, payload) => api.put(`/vehicles/${slugOrId}`, payload);
export const deleteVehicle = (slugOrId) => api.delete(`/vehicles/${slugOrId}`);

// Admin Packages CRUD
export const fetchAdminPackages = () => api.get('/admin/packages');
export const createPackage = (payload) => api.post('/packages', payload);
export const updatePackage = (slugOrId, payload) => api.put(`/packages/${slugOrId}`, payload);
export const deletePackage = (slugOrId) => api.delete(`/packages/${slugOrId}`);

// Admin Destinations (States & Cities) & Moods CRUD
export const fetchAdminStates = () => api.get('/admin/destinations/states');
export const createState = (payload) => api.post('/destinations/states', payload);
export const updateState = (slugOrId, payload) => api.put(`/destinations/states/${slugOrId}`, payload);
export const deleteState = (slugOrId) => api.delete(`/destinations/states/${slugOrId}`);
export const createCity = (payload) => api.post('/destinations/cities', payload);
export const updateCity = (idOrSlug, payload) => api.put(`/destinations/cities/${idOrSlug}`, payload);
export const deleteCity = (idOrSlug, stateSlug) =>
  api.delete(`/destinations/cities/${idOrSlug}`, stateSlug ? { params: { stateSlug } } : undefined);

export const fetchAdminMoods = () => api.get('/admin/moods');
export const createMood = (payload) => api.post('/moods', payload);
export const updateMood = (slugOrId, payload) => api.put(`/moods/${slugOrId}`, payload);
export const deleteMood = (slugOrId) => api.delete(`/moods/${slugOrId}`);

// Admin Routes CRUD
export const fetchAdminRoutes = () => api.get('/admin/routes');
export const createRoute = (payload) => api.post('/routes', payload);
export const updateRoute = (slugOrId, payload) => api.put(`/routes/${slugOrId}`, payload);
export const deleteRoute = (slugOrId) => api.delete(`/routes/${slugOrId}`);

// Admin Inquiries, Bookings & Reviews Moderation
export const fetchAdminInquiries = (params) => api.get('/admin/inquiries', { params });
export const updateAdminInquiry = (id, payload) => api.patch(`/admin/inquiries/${id}`, payload);
export const deleteAdminInquiry = (id) => api.delete(`/admin/inquiries/${id}`);

export const fetchAdminBookings = (params) => api.get('/admin/bookings', { params });
export const updateAdminBooking = (id, payload) => api.patch(`/admin/bookings/${id}`, payload);
export const deleteAdminBooking = (id) => api.delete(`/admin/bookings/${id}`);

export const fetchAdminReviews = (params) => api.get('/admin/reviews', { params });
export const fetchAdminReviewById = (id) => api.get(`/admin/reviews/${id}`);
export const markAdminReviewRead = (id, isRead = true) => api.patch(`/admin/reviews/${id}/read`, { isRead });
export const moderateAdminReview = (id, payload) => api.patch(`/admin/reviews/${id}/moderate`, payload);
export const approveAdminReview = (id, payload) => api.patch(`/admin/reviews/${id}/approve`, payload);
export const deleteAdminReview = (id) => api.delete(`/admin/reviews/${id}`);
export const restoreAdminReview = (id) => api.patch(`/admin/reviews/${id}/restore`);
export const permanentDeleteAdminReview = (id) => api.delete(`/admin/reviews/${id}/permanent`);

// Admin Notifications
export const fetchAdminNotifications = (params) => api.get('/admin/notifications', { params });
export const markAdminNotificationRead = (id) => api.patch(`/admin/notifications/${id}/read`);
export const markAllAdminNotificationsRead = () => api.patch('/admin/notifications/read-all');

export default api;
