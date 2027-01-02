import { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  AlertTriangle, CheckCircle2, Eye, EyeOff, Lock, Mail, MailOpen,
  RotateCcw, Search, ShieldCheck, Star, Trash2, X
} from 'lucide-react';
import {
  deleteAdminReview,
  fetchAdminReviewById,
  fetchAdminReviews,
  markAdminReviewRead,
  moderateAdminReview,
  permanentDeleteAdminReview,
  restoreAdminReview
} from '../../services/api';
import { useCatalog } from '../../context/CatalogContext';
import { ApiErrorState, EmptyCatalogState, LoadingSkeletonGrid } from '../../components/common/AsyncState';

const STATUS_TABS = [
  { key: 'all', label: 'All Active', filterType: 'status' },
  { key: 'unread', label: 'New / Unread', filterType: 'readState' },
  { key: 'seen', label: 'Seen', filterType: 'readState' },
  { key: 'pending', label: 'Pending', filterType: 'status' },
  { key: 'approved', label: 'Approved', filterType: 'status' },
  { key: 'hidden', label: 'Hidden', filterType: 'status' },
  { key: 'deleted', label: 'Trash / Deleted', filterType: 'status' }
];

function formatShortDate(value) {
  if (!value) return '—';
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function getStatusBadgeMeta(rev) {
  if (rev.deletedAt) return { label: 'Deleted (Soft)', className: 'is-danger' };
  if (rev.status === 'approved') return { label: 'Approved', className: 'is-success' };
  if (rev.status === 'hidden') return { label: 'Hidden', className: 'is-muted' };
  return { label: 'Pending', className: 'is-warning' };
}

function ReviewDetailModal({ review, loading, onClose, onModerate, onToggleRead, onSoftDelete, onRestore, onPermanentDelete }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (review) {
      if (!dialog.open) {
        if (typeof dialog.showModal === 'function') dialog.showModal();
        else dialog.setAttribute('open', '');
      }
    } else if (dialog.open) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    }
  }, [review]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    const handleClose = () => {
      dialog.returnValue = '';
      if (review) onClose?.();
    };
    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [review, onClose]);

  const statusMeta = review ? getStatusBadgeMeta(review) : null;

  return (
    <dialog
      ref={dialogRef}
      className="admin-detail-dialog"
      aria-labelledby={titleId}
      {...({ closedby: 'any' })}
    >
      {review && (
        <div className="admin-detail-body">
          <div className="admin-detail-header">
            <div>
              <span className="section-kicker" style={{ marginBottom: '0.2rem' }}>GUEST REVIEW INSPECTION</span>
              <h2 id={titleId} style={{ fontSize: '1.35rem', margin: 0 }}>
                {review.customerName || review.name}
              </h2>
            </div>
            <button
              type="button"
              className="admin-icon-btn"
              aria-label="Close review details"
              onClick={() => onClose?.()}
            >
              <X size={18} />
            </button>
          </div>

          {loading ? (
            <p className="muted" style={{ margin: '1rem 0' }}>Loading review details…</p>
          ) : (
            <>
              <div className="admin-detail-badges">
                <span className={`admin-chip ${review.isRead ? 'is-muted' : 'is-new'}`}>
                  {review.isRead ? 'Seen' : 'NEW'}
                </span>
                {statusMeta && (
                  <span className={`admin-chip ${statusMeta.className}`}>
                    {statusMeta.label}
                  </span>
                )}
                {review.verified ? (
                  <span className="admin-chip is-success">
                    <ShieldCheck size={12} aria-hidden="true" /> Verified Traveller ({review.verification?.bookingNumber || 'Booking'})
                  </span>
                ) : (
                  <span className="admin-chip is-muted">
                    {review.verificationSource === 'legacy_seed' ? 'Pre-seeded Sample' : 'Customer Submitted'}
                  </span>
                )}
                {review.riskScore >= 25 && (
                  <span className="admin-chip is-warning">
                    <AlertTriangle size={12} aria-hidden="true" /> Risk Score {review.riskScore}/100
                  </span>
                )}
              </div>

              <div className="admin-detail-rating" aria-label={`${review.rating} out of 5 stars`}>
                {Array.from({ length: 5 }, (_, idx) => (
                  <Star
                    key={idx}
                    size={18}
                    fill={idx < Number(review.rating) ? '#d97706' : 'none'}
                    color={idx < Number(review.rating) ? '#d97706' : '#94a3b8'}
                  />
                ))}
                <strong>{review.rating}.0 / 5</strong>
              </div>

              <blockquote className="admin-detail-quote">
                {review.reviewText || review.message}
              </blockquote>

              <dl className="admin-detail-specs">
                <div>
                  <dt>Location</dt>
                  <dd>{review.location || [review.city, review.country].filter(Boolean).join(', ') || 'India'}</dd>
                </div>
                <div>
                  <dt>Service / Trip</dt>
                  <dd>{review.serviceType || review.trip || 'Private Chauffeur Tour'}</dd>
                </div>
                <div>
                  <dt>Submitted At</dt>
                  <dd>{formatShortDate(review.createdAt)}</dd>
                </div>
                <div>
                  <dt>Read Status</dt>
                  <dd>{review.isRead ? `Seen (${formatShortDate(review.readAt)})` : 'Unread'}</dd>
                </div>
                {review.customerEmail && (
                  <div>
                    <dt><Lock size={12} aria-hidden="true" /> Private Email</dt>
                    <dd>{review.customerEmail} <small className="muted">(Not shown publicly)</small></dd>
                  </div>
                )}
                {review.moderatedAt && (
                  <div>
                    <dt>Last Moderated</dt>
                    <dd>{formatShortDate(review.moderatedAt)}{review.moderatedBy ? ` by ${review.moderatedBy}` : ''}</dd>
                  </div>
                )}
                {review.riskFlags?.length > 0 && (
                  <div>
                    <dt>Moderation Signals</dt>
                    <dd>{review.riskFlags.join(', ')}</dd>
                  </div>
                )}
              </dl>

              <div className="admin-detail-actions">
                {review.deletedAt ? (
                  <>
                    <button type="button" className="btn btn-primary" onClick={() => onRestore(review)}>
                      <RotateCcw size={15} /> Restore Review
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{ color: '#991b1b', borderColor: '#fca5a5' }}
                      onClick={() => onPermanentDelete(review)}
                    >
                      <Trash2 size={15} /> Purge Permanently
                    </button>
                  </>
                ) : (
                  <>
                    {review.status !== 'approved' && (
                      <button type="button" className="btn btn-primary" onClick={() => onModerate(review, 'approved')}>
                        <CheckCircle2 size={15} /> Approve &amp; Publish
                      </button>
                    )}
                    {review.status !== 'hidden' && (
                      <button type="button" className="btn btn-outline" onClick={() => onModerate(review, 'hidden')}>
                        <EyeOff size={15} /> Hide from Public
                      </button>
                    )}
                    <button type="button" className="btn btn-outline" onClick={() => onToggleRead(review)}>
                      {review.isRead ? <><Mail size={15} /> Mark Unread</> : <><MailOpen size={15} /> Mark Read</>}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{ color: '#991b1b' }}
                      onClick={() => onSoftDelete(review)}
                    >
                      <Trash2 size={15} /> Delete
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </dialog>
  );
}

export default function ReviewsModerationPanel({
  onNotify,
  onRequestConfirm,
  onDataChanged,
  focusedReviewId = '',
  onClearFocusedReview
}) {
  const { reloadReviews } = useCatalog();
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState({ total: 0, unread: 0, seen: 0, pending: 0, approved: 0, hidden: 0, deleted: 0, avgApprovedRating: null, summary: null });
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeFilter, setActiveFilter] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);

  const [detailReview, setDetailReview] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 240);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const tabDef = STATUS_TABS.find((t) => t.key === activeFilter) || STATUS_TABS[0];
      const params = {
        status: tabDef.filterType === 'status' ? activeFilter : 'all',
        readState: tabDef.filterType === 'readState' ? activeFilter : 'all',
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
        page,
        limit: 10
      };
      const res = await fetchAdminReviews(params);
      const data = res?.data?.data || res?.data || {};
      setReviews(data.items || []);
      if (data.stats) setStats(data.stats);
      if (data.pagination) setPagination(data.pagination);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load reviews.');
    } finally {
      setLoading(false);
    }
  }, [activeFilter, debouncedSearch, page]);

  useEffect(() => { load(); }, [load]);

  const openDetailModal = useCallback(async (reviewOrId) => {
    const targetId = typeof reviewOrId === 'string' ? reviewOrId : (reviewOrId?._id || reviewOrId?.slug);
    if (!targetId) return;
    if (typeof reviewOrId === 'object' && reviewOrId) {
      setDetailReview(reviewOrId);
    } else {
      setDetailReview({ _id: targetId, customerName: 'Loading…', rating: 5, reviewText: '' });
    }
    setDetailLoading(true);
    try {
      const res = await fetchAdminReviewById(targetId);
      const fetched = res?.data?.data?.review;
      if (fetched) setDetailReview(fetched);
      await load();
      onDataChanged?.();
    } catch (err) {
      onNotify(err?.response?.data?.message || 'Unable to load review details.', true);
      setDetailReview(null);
    } finally {
      setDetailLoading(false);
    }
  }, [load, onDataChanged, onNotify]);

  useEffect(() => {
    if (focusedReviewId) {
      openDetailModal(focusedReviewId);
      onClearFocusedReview?.();
    }
  }, [focusedReviewId, openDetailModal, onClearFocusedReview]);

  const handleModerate = async (rev, nextStatus) => {
    try {
      const res = await moderateAdminReview(rev._id || rev.slug, { status: nextStatus });
      const updated = res?.data?.data?.review;
      onNotify(nextStatus === 'approved' ? 'Review approved & published.' : 'Review hidden from public website.');
      if (detailReview && String(detailReview._id) === String(rev._id) && updated) {
        setDetailReview(updated);
      }
      await load();
      reloadReviews?.();
      onDataChanged?.();
    } catch (err) {
      onNotify(err?.response?.data?.message || 'Unable to update moderation status.', true);
    }
  };

  const handleToggleRead = async (rev) => {
    const nextIsRead = !rev.isRead;
    try {
      const res = await markAdminReviewRead(rev._id || rev.slug, nextIsRead);
      const updated = res?.data?.data?.review;
      onNotify(nextIsRead ? 'Review marked as seen.' : 'Review marked as unread.');
      if (detailReview && String(detailReview._id) === String(rev._id) && updated) {
        setDetailReview(updated);
      }
      await load();
      onDataChanged?.();
    } catch (err) {
      onNotify(err?.response?.data?.message || 'Unable to update read status.', true);
    }
  };

  const handleRestore = async (rev) => {
    try {
      await restoreAdminReview(rev._id || rev.slug);
      onNotify('Review restored cleanly.');
      if (detailReview && String(detailReview._id) === String(rev._id)) {
        setDetailReview(null);
      }
      await load();
      reloadReviews?.();
      onDataChanged?.();
    } catch (err) {
      onNotify(err?.response?.data?.message || 'Unable to restore review.', true);
    }
  };

  const requestSoftDelete = (rev) => {
    onRequestConfirm({
      title: `Delete review from ${rev.customerName || rev.name}?`,
      description: 'The review will be removed from public view and archived. You can undo right after deleting.',
      confirmLabel: 'Delete Review',
      onConfirm: async () => {
        await deleteAdminReview(rev._id || rev.slug);
        if (detailReview && String(detailReview._id) === String(rev._id)) {
          setDetailReview(null);
        }
        await load();
        reloadReviews?.();
        onDataChanged?.();
        onNotify('Review deleted successfully.', {
          actionLabel: 'Undo',
          durationMs: 10000,
          onAction: async () => {
            await restoreAdminReview(rev._id || rev.slug);
            await load();
            reloadReviews?.();
            onDataChanged?.();
            onNotify('Review restored successfully.');
          }
        });
      }
    });
  };

  const requestPermanentDelete = (rev) => {
    onRequestConfirm({
      title: `Permanently purge review from ${rev.customerName || rev.name}?`,
      description: 'This permanently erases the review record from MongoDB and CANNOT be undone.',
      confirmLabel: 'Purge Permanently',
      onConfirm: async () => {
        await permanentDeleteAdminReview(rev._id || rev.slug);
        if (detailReview && String(detailReview._id) === String(rev._id)) {
          setDetailReview(null);
        }
        onNotify('Review permanently deleted.');
        await load();
        reloadReviews?.();
        onDataChanged?.();
      }
    });
  };

  const getTabCount = (key) => {
    if (key === 'all') return stats.total;
    if (key === 'unread') return stats.unread;
    if (key === 'seen') return stats.seen;
    if (key === 'pending') return stats.pending;
    if (key === 'approved') return stats.approved;
    if (key === 'hidden') return stats.hidden;
    if (key === 'deleted') return stats.deleted || 0;
    return 0;
  };

  if (loading && !reviews.length && !stats.total) {
    return <LoadingSkeletonGrid count={3} columns={3} compact />;
  }
  if (error) return <ApiErrorState message={error} onRetry={load} />;

  return (
    <div>
      {/* 6 Dynamic Database Review Summary Stats */}
      <div className="admin-stat-grid" style={{ marginBottom: '1.25rem' }}>
        <article className="admin-stat-card">
          <small>Total Reviews</small>
          <strong>{stats.total}</strong>
        </article>
        <article className="admin-stat-card">
          <small>New / Unread</small>
          <strong style={{ color: stats.unread > 0 ? '#166534' : undefined }}>{stats.unread}</strong>
        </article>
        <article className="admin-stat-card">
          <small>Pending Moderation</small>
          <strong>{stats.pending}</strong>
        </article>
        <article className="admin-stat-card">
          <small>Approved Published</small>
          <strong>{stats.approved}</strong>
        </article>
        <article className="admin-stat-card">
          <small>Hidden Reviews</small>
          <strong>{stats.hidden}</strong>
        </article>
        <article className="admin-stat-card">
          <small>Average Approved Rating</small>
          <strong>
            {stats.avgApprovedRating !== null && stats.avgApprovedRating !== undefined
              ? `${Number(stats.avgApprovedRating).toFixed(1)} ★`
              : '—'}
          </strong>
        </article>
      </div>

      {/* Filters + Search */}
      <div className="admin-toolbar">
        <div className="segmented-control" role="tablist" aria-label="Review queue filters">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={activeFilter === tab.key}
              className={activeFilter === tab.key ? 'selected' : ''}
              onClick={() => {
                setActiveFilter(tab.key);
                setPage(1);
              }}
            >
              {tab.label} ({getTabCount(tab.key)})
            </button>
          ))}
        </div>

        <search className="admin-toolbar-controls" style={{ justifyContent: 'flex-end' }}>
          <div className="admin-search-wrap">
            <Search size={15} className="admin-search-icon" aria-hidden="true" />
            <input
              type="search"
              className="input admin-search-input"
              aria-label="Search guest reviews"
              placeholder="Search name, city, service, text…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
        </search>
      </div>

      {!reviews.length ? (
        <EmptyCatalogState
          title={debouncedSearch ? 'No reviews match your search' : `No ${activeFilter === 'all' ? 'active' : activeFilter} reviews`}
          description={debouncedSearch ? 'Try clearing or shortening your search query.' : undefined}
        />
      ) : (
        <>
          <div tabIndex={0} role="region" aria-label="Guest reviews moderation table" className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Guest &amp; Signals</th>
                  <th>Rating &amp; Feedback</th>
                  <th>Moderation &amp; Verification</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {reviews.map((rev) => {
                  const statusMeta = getStatusBadgeMeta(rev);
                  const isNewRow = !rev.isRead && !rev.deletedAt;
                  return (
                    <tr key={rev._id || rev.slug} className={isNewRow ? 'admin-review-row-new' : ''}>
                      <th>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          {isNewRow ? (
                            <span className="admin-chip is-new">NEW</span>
                          ) : (
                            <span className="admin-chip is-muted" style={{ fontSize: '0.68rem' }}>Seen</span>
                          )}
                          <strong>{rev.customerName || rev.name}</strong>
                        </div>
                        <div className="muted" style={{ fontSize: '0.76rem', fontWeight: 400, marginTop: 4 }}>
                          {rev.location || 'India'} · {rev.serviceType || rev.trip}
                        </div>
                        <div className="muted" style={{ fontSize: '0.72rem', fontWeight: 400, marginTop: 2 }}>
                          {formatShortDate(rev.createdAt)}
                        </div>
                      </th>
                      <td data-label="Review">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <strong>{rev.rating}.0 ★</strong>
                          {rev.riskScore >= 25 && (
                            <span
                              className="admin-chip is-warning"
                              title={`Risk flags: ${(rev.riskFlags || []).join(', ')}`}
                            >
                              <AlertTriangle size={11} aria-hidden="true" /> Flagged ({rev.riskScore})
                            </span>
                          )}
                        </div>
                        <p style={{ margin: '0.3rem 0 0', fontSize: '0.84rem', maxWidth: 440 }}>
                          {(rev.reviewText || rev.message || '').slice(0, 180)}
                          {(rev.reviewText || rev.message || '').length > 180 ? '…' : ''}
                        </p>
                      </td>
                      <td data-label="Status">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 5, alignItems: 'flex-start' }}>
                          <span className={`admin-chip ${statusMeta.className}`}>
                            {statusMeta.label}
                          </span>
                          {rev.verified ? (
                            <span className="admin-chip is-success" style={{ fontSize: '0.7rem' }}>
                              <ShieldCheck size={11} aria-hidden="true" /> Verified Traveller
                            </span>
                          ) : (
                            <span className="admin-chip is-muted" style={{ fontSize: '0.7rem' }}>
                              {rev.verificationSource === 'legacy_seed' ? 'Pre-seeded' : 'Customer Submitted'}
                            </span>
                          )}
                        </div>
                      </td>
                      <td data-label="Actions">
                        <div className="admin-row-actions">
                          <button
                            type="button"
                            className="btn btn-outline"
                            style={{ padding: '0.3rem 0.6rem', fontSize: '0.78rem' }}
                            onClick={() => openDetailModal(rev)}
                          >
                            <Eye size={13} /> Details
                          </button>
                          {rev.deletedAt ? (
                            <>
                              <button
                                type="button"
                                className="btn btn-outline"
                                style={{ padding: '0.3rem 0.6rem', fontSize: '0.78rem', color: '#166534' }}
                                onClick={() => handleRestore(rev)}
                              >
                                <RotateCcw size={13} /> Restore
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline"
                                style={{ padding: '0.3rem 0.6rem', fontSize: '0.78rem', color: '#991b1b' }}
                                onClick={() => requestPermanentDelete(rev)}
                              >
                                <Trash2 size={13} /> Purge
                              </button>
                            </>
                          ) : (
                            <>
                              {rev.status !== 'approved' && (
                                <button
                                  type="button"
                                  className="btn btn-outline"
                                  style={{ padding: '0.3rem 0.6rem', fontSize: '0.78rem', color: '#166534' }}
                                  onClick={() => handleModerate(rev, 'approved')}
                                >
                                  <CheckCircle2 size={13} /> Approve
                                </button>
                              )}
                              {rev.status !== 'hidden' && (
                                <button
                                  type="button"
                                  className="btn btn-outline"
                                  style={{ padding: '0.3rem 0.6rem', fontSize: '0.78rem' }}
                                  onClick={() => handleModerate(rev, 'hidden')}
                                >
                                  <EyeOff size={13} /> Hide
                                </button>
                              )}
                              <button
                                type="button"
                                className="btn btn-outline"
                                style={{ padding: '0.3rem 0.6rem', fontSize: '0.78rem' }}
                                onClick={() => handleToggleRead(rev)}
                                title={rev.isRead ? 'Mark as unread' : 'Mark as read'}
                              >
                                {rev.isRead ? <Mail size={13} /> : <MailOpen size={13} />}
                                {rev.isRead ? 'Unread' : 'Mark Read'}
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline"
                                style={{ padding: '0.3rem 0.6rem', fontSize: '0.78rem', color: '#991b1b' }}
                                onClick={() => requestSoftDelete(rev)}
                              >
                                <Trash2 size={13} /> Delete
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 && (
            <div className="admin-pagination">
              <span className="muted" style={{ fontSize: '0.84rem' }}>
                Showing page {pagination.page} of {pagination.totalPages} ({pagination.total} matching)
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      <ReviewDetailModal
        review={detailReview}
        loading={detailLoading}
        onClose={() => setDetailReview(null)}
        onModerate={handleModerate}
        onToggleRead={handleToggleRead}
        onSoftDelete={requestSoftDelete}
        onRestore={handleRestore}
        onPermanentDelete={requestPermanentDelete}
      />
    </div>
  );
}
