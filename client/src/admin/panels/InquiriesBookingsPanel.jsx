import { useCallback, useEffect, useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import {
  deleteAdminBooking,
  deleteAdminInquiry,
  fetchAdminBookings,
  fetchAdminInquiries,
  updateAdminBooking,
  updateAdminInquiry
} from '../../services/api';
import { ApiErrorState, EmptyCatalogState, LoadingSkeletonGrid } from '../../components/common/AsyncState';

const INQUIRY_STATUSES = [
  'Inquiry Received',
  'Pending Confirmation',
  'Quotation Sent',
  'Awaiting Advance Payment',
  'Confirmed',
  'Driver Assigned',
  'Trip In Progress',
  'Completed',
  'Cancelled'
];

const BOOKING_STATUSES = ['Pending Confirmation', 'Confirmed', 'Driver Assigned', 'In Progress', 'Completed', 'Cancelled'];
const PAYMENT_STATUSES = ['Unpaid', 'Advance Paid', 'Paid in Full', 'Refund Pending', 'Refunded'];

export default function InquiriesBookingsPanel({ onNotify, onRequestConfirm, onDataChanged }) {
  const [view, setView] = useState('bookings');
  const [inquiries, setInquiries] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [inqRes, bkRes] = await Promise.all([fetchAdminInquiries(), fetchAdminBookings()]);
      setInquiries(inqRes?.data?.data?.items || inqRes?.data?.items || []);
      setBookings(bkRes?.data?.data?.items || bkRes?.data?.items || []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load inquiries & bookings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filteredInquiries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inquiries.filter((i) => {
      if (statusFilter !== 'All' && i.status !== statusFilter) return false;
      if (!q) return true;
      return (i.name || '').toLowerCase().includes(q) || (i.phone || '').toLowerCase().includes(q) || (i.referenceId || '').toLowerCase().includes(q);
    });
  }, [inquiries, search, statusFilter]);

  const filteredBookings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'All' && b.bookingStatus !== statusFilter) return false;
      if (!q) return true;
      return (b.bookingNumber || '').toLowerCase().includes(q) || (b.customerName || '').toLowerCase().includes(q) || (b.packageTitle || '').toLowerCase().includes(q);
    });
  }, [bookings, search, statusFilter]);

  if (loading) return <LoadingSkeletonGrid count={3} columns={3} compact />;
  if (error) return <ApiErrorState message={error} onRetry={load} />;

  return (
    <div>
      <div className="admin-toolbar">
        <div className="segmented-control">
          <button type="button" className={view === 'bookings' ? 'selected' : ''} onClick={() => { setView('bookings'); setStatusFilter('All'); }}>Bookings ({bookings.length})</button>
          <button type="button" className={view === 'inquiries' ? 'selected' : ''} onClick={() => { setView('inquiries'); setStatusFilter('All'); }}>Inquiries ({inquiries.length})</button>
        </div>

        <div className="admin-toolbar-controls">
          <input type="search" className="input" placeholder="Search guest, ref ID, phone…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <select className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="All">All Statuses</option>
            {(view === 'bookings' ? BOOKING_STATUSES : INQUIRY_STATUSES).map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {view === 'bookings' ? (
        !filteredBookings.length ? (
          <EmptyCatalogState title="No matching bookings" />
        ) : (
          <div tabindex="0" role="region" aria-label="Bookings management table" className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Ref &amp; Guest</th>
                  <th>Trip / Vehicle</th>
                  <th>Amount</th>
                  <th>Booking Status</th>
                  <th>Payment Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredBookings.map((b) => (
                  <tr key={b._id}>
                    <th>
                      <strong>{b.bookingNumber}</strong>
                      <div className="muted" style={{ fontSize: '0.78rem', fontWeight: 400 }}>{b.customerName} · {b.customerPhone || b.customerEmail}</div>
                    </th>
                    <td data-label="Trip">{b.packageTitle || b.routeSlug || b.bookingType}<br /><small className="muted">{b.vehicleName || '—'}</small></td>
                    <td data-label="Amount"><strong>₹{b.finalAmountINR}</strong></td>
                    <td data-label="Status">
                      <select
                        aria-label={`Booking status for ${b.bookingNumber}`}
                        className="select"
                        style={{ minWidth: 165 }}
                        value={b.bookingStatus}
                        onChange={async (e) => {
                          await updateAdminBooking(b._id, { bookingStatus: e.target.value });
                          onNotify(`${b.bookingNumber} status updated.`);
                          await load();
                          onDataChanged?.();
                        }}
                      >
                        {BOOKING_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                    <td data-label="Payment">
                      <select
                        aria-label={`Payment status for ${b.bookingNumber}`}
                        className="select"
                        style={{ minWidth: 145 }}
                        value={b.paymentStatus}
                        onChange={async (e) => {
                          await updateAdminBooking(b._id, { paymentStatus: e.target.value });
                          onNotify(`${b.bookingNumber} payment updated.`);
                          await load();
                        }}
                      >
                        {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                    <td data-label="Actions">
                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{ padding: '0.3rem 0.65rem', fontSize: '0.78rem', color: '#991b1b' }}
                        onClick={() => onRequestConfirm({
                          title: `Delete booking ${b.bookingNumber}?`,
                          description: 'Permanently removes this booking record.',
                          onConfirm: async () => { await deleteAdminBooking(b._id); onNotify('Booking deleted.'); await load(); onDataChanged?.(); }
                        })}
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : !filteredInquiries.length ? (
        <EmptyCatalogState title="No matching inquiries" />
      ) : (
        <div tabindex="0" role="region" aria-label="Inquiries management table" className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Guest &amp; Ref</th>
                <th>Service / Route</th>
                <th>Est. INR</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredInquiries.map((inq) => (
                <tr key={inq._id}>
                  <th>
                    <strong>{inq.name}</strong>
                    <div className="muted" style={{ fontSize: '0.76rem', fontWeight: 400 }}>{inq.referenceId || '—'} · {inq.phone}</div>
                  </th>
                  <td data-label="Service">{inq.serviceCategory || 'General'}<br /><small className="muted">{inq.selectedRoute || inq.cities || inq.pickup || '—'}</small></td>
                  <td data-label="Estimate">{inq.estimatedAmountINR ? `₹${inq.estimatedAmountINR}` : '—'}</td>
                  <td data-label="Status">
                    <select
                      aria-label={`Status for ${inq.name}`}
                      className="select"
                      style={{ minWidth: 175 }}
                      value={inq.status}
                      onChange={async (e) => {
                        await updateAdminInquiry(inq._id, { status: e.target.value });
                        onNotify(`Inquiry status updated to ${e.target.value}.`);
                        await load();
                        onDataChanged?.();
                      }}
                    >
                      {INQUIRY_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td data-label="Actions">
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{ padding: '0.3rem 0.65rem', fontSize: '0.78rem', color: '#991b1b' }}
                      onClick={() => onRequestConfirm({
                        title: `Delete inquiry from ${inq.name}?`,
                        description: 'Permanently removes this customer inquiry.',
                        onConfirm: async () => { await deleteAdminInquiry(inq._id); onNotify('Inquiry deleted.'); await load(); onDataChanged?.(); }
                      })}
                    >
                      <Trash2 size={13} /> Delete
                    </button>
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
