import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck, CarFront, Compass, LayoutDashboard, LogIn, LogOut,
  MapPin, MessageSquareQuote, Package as PackageIcon, Route as RouteIcon, ShieldAlert, X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchAdminOverview, fetchAdminUploadConfig } from '../services/api';
import { ApiErrorState, LoadingSkeletonGrid } from '../components/common/AsyncState';
import { updatePageMeta } from '../utils/seo';
import AdminConfirmDialog from './components/AdminConfirmDialog';
import VehiclesPanel from './panels/VehiclesPanel';
import PackagesPanel from './panels/PackagesPanel';
import DestinationsMoodsPanel from './panels/DestinationsMoodsPanel';
import RoutesPricingPanel from './panels/RoutesPricingPanel';
import InquiriesBookingsPanel from './panels/InquiriesBookingsPanel';
import ReviewsModerationPanel from './panels/ReviewsModerationPanel';
import './AdminDashboard.css';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'vehicles', label: 'Fleet Vehicles', icon: CarFront },
  { id: 'packages', label: 'Tour Packages', icon: PackageIcon },
  { id: 'destinations', label: 'States, Cities & Moods', icon: Compass },
  { id: 'routes', label: 'Routes & Pricing', icon: RouteIcon },
  { id: 'operations', label: 'Inquiries & Bookings', icon: CalendarCheck },
  { id: 'reviews', label: 'Guest Reviews', icon: MessageSquareQuote }
];

export default function AdminDashboard() {
  const { user, isAuthenticated, loading: authLoading, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState('');
  const [uploadConfig, setUploadConfig] = useState(null);
  const [toast, setToast] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  useEffect(() => {
    updatePageMeta({
      title: 'Admin Operations Dashboard | Sawariya Tour and Travels',
      description: 'Protected admin dashboard for managing vehicles, packages, destinations, routes, pricing, bookings, inquiries, and reviews.',
      canonicalPath: '/admin',
      robots: 'noindex, nofollow'
    });
  }, []);

  const notify = useCallback((message, isError = false) => {
    setToast({ message, isError });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const loadOverview = useCallback(async () => {
    if (!isAuthenticated || user?.role !== 'admin') return;
    setStatsLoading(true);
    setStatsError('');
    try {
      const [ovRes, upRes] = await Promise.all([
        fetchAdminOverview(),
        fetchAdminUploadConfig().catch(() => null)
      ]);
      setStats(ovRes?.data?.data?.stats || ovRes?.data?.stats || null);
      setUploadConfig(upRes?.data?.data || null);
    } catch (err) {
      setStatsError(err?.response?.data?.message || 'Unable to load admin overview.');
    } finally {
      setStatsLoading(false);
    }
  }, [isAuthenticated, user?.role]);

  useEffect(() => {
    if (!authLoading && isAuthenticated && user?.role === 'admin') {
      loadOverview();
    }
  }, [authLoading, isAuthenticated, user?.role, loadOverview]);

  const handleConfirm = async () => {
    if (!confirmState?.onConfirm) return;
    setConfirmBusy(true);
    try {
      await confirmState.onConfirm();
      setConfirmState(null);
    } catch (err) {
      notify(err?.response?.data?.message || 'Action failed.', true);
    } finally {
      setConfirmBusy(false);
    }
  };

  if (authLoading) {
    return (
      <section className="admin-shell">
        <div className="container">
          <LoadingSkeletonGrid count={3} columns={3} compact />
        </div>
      </section>
    );
  }

  if (!isAuthenticated) {
    return (
      <section className="section">
        <div className="container" style={{ maxWidth: 520 }}>
          <div className="card">
            <div className="card-body" style={{ padding: '2rem', textAlign: 'center' }}>
              <span className="section-kicker"><ShieldAlert size={14} /> ADMIN AUTHENTICATION REQUIRED</span>
              <h1>Admin Sign In Required</h1>
              <p className="muted">Please sign in with an administrator account to manage inventory, bookings, and pricing rules.</p>
              <Link to="/login?redirect=/admin" className="btn btn-primary" style={{ marginTop: '0.75rem' }}>
                <LogIn size={16} /> Sign In as Admin
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (user?.role !== 'admin') {
    return (
      <section className="section">
        <div className="container" style={{ maxWidth: 540 }}>
          <div className="card">
            <div className="card-body" style={{ padding: '2rem', textAlign: 'center' }}>
              <span className="section-kicker"><ShieldAlert size={14} /> 403 ACCESS RESTRICTED</span>
              <h1>Administrator Role Required</h1>
              <p className="muted">
                You are signed in as <strong>{user?.email}</strong> ({user?.role}). Only administrator accounts can access `/admin`.
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: '1rem', flexWrap: 'wrap' }}>
                <Link to="/my-bookings" className="btn btn-primary">Go to My Bookings</Link>
                <button type="button" className="btn btn-outline" onClick={logout}><LogOut size={15} /> Sign Out</button>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="admin-shell">
      <div className="container">
        <div className="admin-header-bar">
          <div>
            <span className="section-kicker">— &nbsp; OPERATIONS CONSOLE · RBAC VERIFIED</span>
            <h1>Admin Operations Dashboard</h1>
            <p className="muted" style={{ margin: 0 }}>
              Signed in as <strong>{user?.name || user?.email}</strong> · Live MongoDB catalog, pricing &amp; booking controls.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Link to="/" className="btn btn-outline">View Website</Link>
            <button type="button" className="btn btn-outline" onClick={logout}><LogOut size={15} /> Sign Out</button>
          </div>
        </div>

        <div className="admin-tabs" role="tablist" aria-label="Admin modules">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`admin-tab-${tab.id}`}
                aria-selected={selected}
                className="admin-tab-btn"
                onClick={() => setActiveTab(tab.id)}
              >
                <Icon size={15} aria-hidden="true" /> {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === 'overview' && (
          <div>
            {statsLoading && !stats ? (
              <LoadingSkeletonGrid count={4} columns={4} compact />
            ) : statsError ? (
              <ApiErrorState message={statsError} onRetry={loadOverview} />
            ) : stats ? (
              <>
                <div className="admin-stat-grid">
                  <article className="admin-stat-card">
                    <small>Total Inquiries</small>
                    <strong>{stats.totalInquiries}</strong>
                  </article>
                  <article className="admin-stat-card">
                    <small>Pending Inquiries</small>
                    <strong>{stats.pendingInquiries}</strong>
                  </article>
                  <article className="admin-stat-card">
                    <small>Total Bookings</small>
                    <strong>{stats.totalBookings}</strong>
                  </article>
                  <article className="admin-stat-card">
                    <small>Active Vehicles</small>
                    <strong>{stats.activeVehicles} / {stats.totalVehicles}</strong>
                  </article>
                  <article className="admin-stat-card">
                    <small>Published Packages</small>
                    <strong>{stats.publishedPackages} / {stats.totalPackages}</strong>
                  </article>
                  <article className="admin-stat-card">
                    <small>States &amp; Cities</small>
                    <strong>{stats.totalStates} · {stats.totalCities}</strong>
                  </article>
                  <article className="admin-stat-card">
                    <small>Outstation Routes</small>
                    <strong>{stats.totalRoutes}</strong>
                  </article>
                  <article className="admin-stat-card">
                    <small>Pending Reviews</small>
                    <strong>{stats.pendingReviews}</strong>
                  </article>
                </div>

                <div className="grid-3">
                  <div className="card">
                    <div className="card-body">
                      <h3><CalendarCheck size={17} style={{ verticalAlign: '-3px', marginRight: 6 }} />Inquiries &amp; Bookings</h3>
                      <p className="muted" style={{ fontSize: '0.86rem' }}>
                        {stats.pendingInquiries} pending inquiries and {stats.pendingBookings} bookings awaiting confirmation.
                      </p>
                      <button type="button" className="btn btn-primary" onClick={() => setActiveTab('operations')}>Open Queue</button>
                    </div>
                  </div>
                  <div className="card">
                    <div className="card-body">
                      <h3><MapPin size={17} style={{ verticalAlign: '-3px', marginRight: 6 }} />Routes &amp; Pricing</h3>
                      <p className="muted" style={{ fontSize: '0.86rem' }}>
                        Manage {stats.totalRoutes} corridors, chauffeur daily rate, GST %, and custom itinerary rates.
                      </p>
                      <button type="button" className="btn btn-primary" onClick={() => setActiveTab('routes')}>Configure Rates</button>
                    </div>
                  </div>
                  <div className="card">
                    <div className="card-body">
                      <h3><MessageSquareQuote size={17} style={{ verticalAlign: '-3px', marginRight: 6 }} />Review Moderation</h3>
                      <p className="muted" style={{ fontSize: '0.86rem' }}>
                        {stats.pendingReviews} pending submissions and {stats.approvedReviews} published guest reviews.
                      </p>
                      <button type="button" className="btn btn-primary" onClick={() => setActiveTab('reviews')}>Moderate Reviews</button>
                    </div>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        )}

        {activeTab === 'vehicles' && (
          <VehiclesPanel uploadConfig={uploadConfig} onNotify={notify} onRequestConfirm={setConfirmState} onDataChanged={loadOverview} />
        )}
        {activeTab === 'packages' && (
          <PackagesPanel uploadConfig={uploadConfig} onNotify={notify} onRequestConfirm={setConfirmState} onDataChanged={loadOverview} />
        )}
        {activeTab === 'destinations' && (
          <DestinationsMoodsPanel uploadConfig={uploadConfig} onNotify={notify} onRequestConfirm={setConfirmState} onDataChanged={loadOverview} />
        )}
        {activeTab === 'routes' && (
          <RoutesPricingPanel onNotify={notify} onRequestConfirm={setConfirmState} onDataChanged={loadOverview} />
        )}
        {activeTab === 'operations' && (
          <InquiriesBookingsPanel onNotify={notify} onRequestConfirm={setConfirmState} onDataChanged={loadOverview} />
        )}
        {activeTab === 'reviews' && (
          <ReviewsModerationPanel onNotify={notify} onRequestConfirm={setConfirmState} onDataChanged={loadOverview} />
        )}
      </div>

      <AdminConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title || 'Confirm action'}
        description={confirmState?.description || ''}
        busy={confirmBusy}
        onConfirm={handleConfirm}
        onCancel={() => !confirmBusy && setConfirmState(null)}
      />

      {toast && (
        <div className={`admin-toast ${toast.isError ? 'is-error' : ''}`} role="status">
          <span>{toast.message}</span>
          <button type="button" aria-label="Dismiss notification" style={{ background: 'none', border: 0, color: '#fff', cursor: 'pointer' }} onClick={() => setToast(null)}>
            <X size={15} />
          </button>
        </div>
      )}
    </section>
  );
}
