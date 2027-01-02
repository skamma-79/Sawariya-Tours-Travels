import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell, CalendarCheck, CarFront, CheckCheck, Compass, LayoutDashboard, LogIn, LogOut,
  MapPin, MessageSquareQuote, Package as PackageIcon, Route as RouteIcon, ShieldAlert, X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  fetchAdminNotifications,
  fetchAdminOverview,
  fetchAdminUploadConfig,
  markAdminNotificationRead,
  markAllAdminNotificationsRead
} from '../services/api';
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
  const [notifications, setNotifications] = useState([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [focusedReviewId, setFocusedReviewId] = useState('');
  const notifWrapRef = useRef(null);

  useEffect(() => {
    updatePageMeta({
      title: 'Admin Operations Dashboard | Sawariya Tour and Travels',
      description: 'Protected admin dashboard for managing vehicles, packages, destinations, routes, pricing, bookings, inquiries, and reviews.',
      canonicalPath: '/admin',
      robots: 'noindex, nofollow'
    });
  }, []);

  const notify = useCallback((message, optionsOrIsError = false) => {
    const opts = typeof optionsOrIsError === 'boolean'
      ? { isError: optionsOrIsError }
      : (optionsOrIsError || {});
    setToast({
      message,
      isError: Boolean(opts.isError),
      actionLabel: opts.actionLabel || '',
      onAction: typeof opts.onAction === 'function' ? opts.onAction : null,
      durationMs: opts.durationMs || (opts.actionLabel ? 10000 : 4000)
    });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = window.setTimeout(() => setToast(null), toast.durationMs || 4000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const loadNotifications = useCallback(async () => {
    if (!isAuthenticated || user?.role !== 'admin') return;
    try {
      const res = await fetchAdminNotifications({ limit: 15 });
      const data = res?.data?.data || {};
      setNotifications(data.items || []);
      setUnreadNotifications(Number(data.unreadCount) || 0);
    } catch {
      // Non-blocking poll
    }
  }, [isAuthenticated, user?.role]);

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
      loadNotifications();
      const pollTimer = window.setInterval(() => {
        loadNotifications();
      }, 30000);
      return () => window.clearInterval(pollTimer);
    }
    return undefined;
  }, [authLoading, isAuthenticated, user?.role, loadOverview, loadNotifications]);

  useEffect(() => {
    if (!notifOpen) return undefined;
    const handleOutside = (e) => {
      if (notifWrapRef.current && !notifWrapRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setNotifOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [notifOpen]);

  const handleOpenNotification = async (notif) => {
    setNotifOpen(false);
    try {
      if (!notif.isRead) {
        await markAdminNotificationRead(notif._id);
      }
    } catch {
      // Keep UI responsive
    }
    loadNotifications();
    loadOverview();
    if (notif.reviewId) {
      setActiveTab('reviews');
      setFocusedReviewId(String(notif.reviewId));
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    try {
      await markAllAdminNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadNotifications(0);
    } catch (err) {
      notify(err?.response?.data?.message || 'Unable to clear notifications.', true);
    }
  };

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
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <div className="admin-notif-wrap" ref={notifWrapRef}>
              <button
                type="button"
                className="btn btn-outline admin-notif-btn"
                aria-expanded={notifOpen}
                aria-controls="admin-notifications-popover"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  loadNotifications();
                }}
              >
                <Bell size={16} aria-hidden="true" />
                <span>Alerts</span>
                {unreadNotifications > 0 && (
                  <span className="admin-notif-count" aria-label={`${unreadNotifications} unread alerts`}>
                    {unreadNotifications}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div id="admin-notifications-popover" className="admin-notif-popover" role="region" aria-label="Review notifications">
                  <div className="admin-notif-pop-head">
                    <strong>Notifications ({unreadNotifications} new)</strong>
                    {unreadNotifications > 0 && (
                      <button type="button" className="admin-notif-clear" onClick={handleMarkAllNotificationsRead}>
                        <CheckCheck size={14} /> Mark all read
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <p className="muted" style={{ padding: '1rem', margin: 0, fontSize: '0.84rem' }}>
                      No guest review notifications yet.
                    </p>
                  ) : (
                    <ul className="admin-notif-list">
                      {notifications.map((n) => (
                        <li key={n._id}>
                          <button
                            type="button"
                            className={`admin-notif-item ${n.isRead ? 'is-seen' : 'is-unread'}`}
                            onClick={() => handleOpenNotification(n)}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, width: '100%' }}>
                              <strong>{n.title || 'New guest review received'}</strong>
                              {!n.isRead && <span className="admin-chip is-new" style={{ fontSize: '0.65rem' }}>NEW</span>}
                            </div>
                            <span>{n.message}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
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
                {tab.id === 'reviews' && (stats?.unreadReviews > 0 || stats?.pendingReviews > 0) && (
                  <span className="admin-tab-badge">
                    {stats?.unreadReviews > 0 ? `${stats.unreadReviews} new` : stats.pendingReviews}
                  </span>
                )}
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
                    <small>Guest Reviews (New / Pending)</small>
                    <strong>{stats.unreadReviews ?? 0} / {stats.pendingReviews}</strong>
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
          <ReviewsModerationPanel
            onNotify={notify}
            onRequestConfirm={setConfirmState}
            onDataChanged={() => {
              loadOverview();
              loadNotifications();
            }}
            focusedReviewId={focusedReviewId}
            onClearFocusedReview={() => setFocusedReviewId('')}
          />
        )}
      </div>

      <AdminConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title || 'Confirm action'}
        description={confirmState?.description || ''}
        confirmLabel={confirmState?.confirmLabel || 'Confirm Delete'}
        busy={confirmBusy}
        onConfirm={handleConfirm}
        onCancel={() => !confirmBusy && setConfirmState(null)}
      />

      {toast && (
        <div className={`admin-toast ${toast.isError ? 'is-error' : ''}`} role="status" aria-live="polite">
          <span>{toast.message}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {toast.actionLabel && toast.onAction && (
              <button
                type="button"
                className="admin-toast-action"
                onClick={async () => {
                  const fn = toast.onAction;
                  setToast(null);
                  try {
                    await fn();
                  } catch (err) {
                    notify(err?.response?.data?.message || 'Unable to undo action.', true);
                  }
                }}
              >
                {toast.actionLabel}
              </button>
            )}
            <button type="button" aria-label="Dismiss notification" style={{ background: 'none', border: 0, color: '#fff', cursor: 'pointer' }} onClick={() => setToast(null)}>
              <X size={15} />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
