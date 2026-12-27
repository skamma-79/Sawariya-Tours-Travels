import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Trash2, XCircle } from 'lucide-react';
import { approveAdminReview, deleteAdminReview, fetchAdminReviews } from '../../services/api';
import { useCatalog } from '../../context/CatalogContext';
import { ApiErrorState, EmptyCatalogState, LoadingSkeletonGrid } from '../../components/common/AsyncState';

export default function ReviewsModerationPanel({ onNotify, onRequestConfirm, onDataChanged }) {
  const { reloadReviews } = useCatalog();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('All');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminReviews();
      setReviews(res?.data?.data?.items || res?.data?.items || []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load reviews.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => {
    if (filter === 'Pending') return reviews.filter((r) => !r.approved);
    if (filter === 'Approved') return reviews.filter((r) => r.approved);
    return reviews;
  }, [reviews, filter]);

  const handleToggleApprove = async (rev) => {
    try {
      await approveAdminReview(rev._id || rev.slug, { approved: !rev.approved });
      onNotify(!rev.approved ? 'Review approved & published.' : 'Review unpublished.');
      await load();
      reloadReviews?.();
      onDataChanged?.();
    } catch (err) {
      onNotify(err?.response?.data?.message || 'Unable to update review.', true);
    }
  };

  if (loading) return <LoadingSkeletonGrid count={3} columns={3} compact />;
  if (error) return <ApiErrorState message={error} onRetry={load} />;

  return (
    <div>
      <div className="admin-toolbar">
        <div className="segmented-control">
          <button type="button" className={filter === 'All' ? 'selected' : ''} onClick={() => setFilter('All')}>All ({reviews.length})</button>
          <button type="button" className={filter === 'Pending' ? 'selected' : ''} onClick={() => setFilter('Pending')}>Pending ({reviews.filter((r) => !r.approved).length})</button>
          <button type="button" className={filter === 'Approved' ? 'selected' : ''} onClick={() => setFilter('Approved')}>Approved ({reviews.filter((r) => r.approved).length})</button>
        </div>
      </div>

      {!filtered.length ? (
        <EmptyCatalogState title="No reviews in this filter" />
      ) : (
        <div tabindex="0" role="region" aria-label="Guest reviews moderation table" className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Guest</th>
                <th>Rating &amp; Feedback</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((rev) => (
                <tr key={rev._id || rev.slug}>
                  <th>
                    <strong>{rev.customerName || rev.name}</strong>
                    <div className="muted" style={{ fontSize: '0.76rem', fontWeight: 400 }}>{rev.location || 'India'} · {rev.trip}</div>
                  </th>
                  <td data-label="Review">
                    <strong>{rev.rating}.0 ★</strong>
                    <p style={{ margin: '0.25rem 0 0', fontSize: '0.84rem' }}>{rev.reviewText || rev.message}</p>
                  </td>
                  <td data-label="Status">
                    <span className={`admin-chip ${rev.approved ? 'is-success' : 'is-danger'}`}>
                      {rev.approved ? 'Approved' : 'Pending Moderation'}
                    </span>
                  </td>
                  <td data-label="Actions">
                    <div className="admin-row-actions">
                      <button type="button" className="btn btn-outline" style={{ padding: '0.3rem 0.65rem', fontSize: '0.78rem' }} onClick={() => handleToggleApprove(rev)}>
                        {rev.approved ? <><XCircle size={13} /> Hide</> : <><CheckCircle2 size={13} /> Approve</>}
                      </button>
                      <button type="button" className="btn btn-outline" style={{ padding: '0.3rem 0.65rem', fontSize: '0.78rem', color: '#991b1b' }} onClick={() => onRequestConfirm({
                        title: `Delete review from ${rev.customerName || rev.name}?`,
                        description: 'Permanently deletes this guest review.',
                        onConfirm: async () => { await deleteAdminReview(rev._id || rev.slug); onNotify('Review deleted.'); await load(); reloadReviews?.(); onDataChanged?.(); }
                      })}>
                        <Trash2 size={13} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
