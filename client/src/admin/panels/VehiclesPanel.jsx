import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import {
  createVehicle,
  deleteVehicle,
  fetchAdminVehicles,
  updateVehicle
} from '../../services/api';
import { useCatalog } from '../../context/CatalogContext';
import { ApiErrorState, EmptyCatalogState, LoadingSkeletonGrid } from '../../components/common/AsyncState';
import AdminImageField from '../components/AdminImageField';

const EMPTY_VEHICLE = {
  name: '',
  shortName: '',
  category: 'Sedan',
  passengers: '4 Pax',
  luggage: '2 Bags',
  rental12h80kmINR: 1800,
  chauffeurFee12hINR: 0,
  extraHourINR: 150,
  ratePerKmINR: 12,
  perDayMinINR: 2400,
  heroImage: '',
  status: 'Available',
  active: true,
  idealFor: '',
  cabinNote: ''
};

export default function VehiclesPanel({ uploadConfig, onNotify, onRequestConfirm, onDataChanged }) {
  const { reloadVehicles } = useCatalog();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [editingSlug, setEditingSlug] = useState('');
  const [form, setForm] = useState(EMPTY_VEHICLE);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminVehicles();
      setItems(res?.data?.data?.items || res?.data?.items || []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load vehicles.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((v) => {
      if (statusFilter !== 'All' && v.status !== statusFilter) return false;
      if (!q) return true;
      return (v.name || '').toLowerCase().includes(q) || (v.category || '').toLowerCase().includes(q);
    });
  }, [items, search, statusFilter]);

  const startEdit = (v) => {
    setEditingSlug(v.slug || v._id);
    setForm({
      name: v.name || '',
      shortName: v.shortName || '',
      category: v.category || 'Sedan',
      passengers: v.passengers ?? v.specs?.passengers ?? '4 Pax',
      luggage: v.luggage ?? v.specs?.luggage ?? '2 Bags',
      rental12h80kmINR: v.rental12h80kmINR ?? v.pricing?.rental12h80kmINR ?? 1800,
      chauffeurFee12hINR: v.chauffeurFee12hINR ?? v.pricing?.chauffeurFee12hINR ?? 0,
      extraHourINR: v.extraHourINR ?? v.pricing?.extraHourINR ?? 150,
      ratePerKmINR: v.ratePerKmINR ?? v.pricing?.ratePerKmINR ?? 12,
      perDayMinINR: v.perDayMinINR ?? v.pricing?.perDayMinINR ?? 2400,
      heroImage: v.heroImage || '',
      status: v.status || 'Available',
      active: v.active !== false,
      idealFor: v.idealFor || '',
      cabinNote: v.cabinNote || ''
    });
  };

  const resetForm = () => {
    setEditingSlug('');
    setForm(EMPTY_VEHICLE);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        shortName: form.shortName || undefined,
        category: form.category,
        specs: { passengers: form.passengers, luggage: form.luggage, ac: true, acLabel: 'AC' },
        pricing: {
          rental12h80kmINR: Number(form.rental12h80kmINR),
          chauffeurFee12hINR: Number(form.chauffeurFee12hINR),
          extraHourINR: Number(form.extraHourINR),
          ratePerKmINR: Number(form.ratePerKmINR),
          perDayMinINR: Number(form.perDayMinINR)
        },
        heroImage: form.heroImage,
        gallery: form.heroImage ? [{ label: 'Exterior Front', src: form.heroImage }] : [],
        status: form.status,
        active: Boolean(form.active),
        idealFor: form.idealFor,
        cabinNote: form.cabinNote
      };

      if (editingSlug) {
        await updateVehicle(editingSlug, payload);
        onNotify('Vehicle updated cleanly.');
      } else {
        await createVehicle(payload);
        onNotify('Vehicle added to fleet.');
      }
      resetForm();
      await load();
      reloadVehicles?.();
      onDataChanged?.();
    } catch (err) {
      onNotify(err?.response?.data?.message || 'Unable to save vehicle.', true);
    } finally {
      setSaving(false);
    }
  };

  const askDelete = (v) => {
    onRequestConfirm({
      title: `Delete ${v.name}?`,
      description: 'This removes the vehicle from MongoDB permanently.',
      onConfirm: async () => {
        await deleteVehicle(v.slug || v._id);
        onNotify(`${v.name} deleted.`);
        if (editingSlug === (v.slug || v._id)) resetForm();
        await load();
        reloadVehicles?.();
        onDataChanged?.();
      }
    });
  };

  if (loading) return <LoadingSkeletonGrid count={3} columns={3} compact />;
  if (error) return <ApiErrorState message={error} onRetry={load} />;

  return (
    <div className="admin-split-layout">
      <div>
        <div className="admin-toolbar">
          <div className="admin-toolbar-controls">
            <input
              type="search"
              className="input"
              placeholder="Search vehicles…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="All">All Statuses</option>
              <option value="Available">Available</option>
              <option value="Limited">Limited</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Booked">Booked</option>
              <option value="Unavailable">Unavailable</option>
            </select>
          </div>
          <button type="button" className="btn btn-outline" onClick={resetForm}>
            <Plus size={15} /> New Vehicle
          </button>
        </div>

        {!filtered.length ? (
          <EmptyCatalogState title="No vehicles match your filter" />
        ) : (
          <div tabindex="0" role="region" aria-label="Fleet vehicles table" className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Vehicle</th>
                  <th>12h / 80km</th>
                  <th>Per Km / Extra Hr</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((v) => (
                  <tr key={v.slug || v._id}>
                    <th>
                      <strong>{v.name}</strong>
                      <div className="muted" style={{ fontSize: '0.78rem', fontWeight: 400 }}>{v.category} · {v.passengers}</div>
                    </th>
                    <td data-label="12h / 80km">₹{v.rental12h80kmINR} (Driver Incl.)</td>
                    <td data-label="Per Km">₹{v.ratePerKmINR}/km · +₹{v.extraHourINR}/hr</td>
                    <td data-label="Status">
                      <span className={`admin-chip ${v.active === false ? 'is-muted' : v.status === 'Available' ? 'is-success' : ''}`}>
                        {v.active === false ? 'Inactive' : v.status}
                      </span>
                    </td>
                    <td data-label="Actions">
                      <div className="admin-row-actions">
                        <button type="button" className="btn btn-outline" style={{ padding: '0.3rem 0.65rem', fontSize: '0.78rem' }} onClick={() => startEdit(v)}>
                          <Pencil size={13} /> Edit
                        </button>
                        <button type="button" className="btn btn-outline" style={{ padding: '0.3rem 0.65rem', fontSize: '0.78rem', color: '#991b1b' }} onClick={() => askDelete(v)}>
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

      <form className="admin-form-panel" onSubmit={handleSubmit}>
        <h3>{editingSlug ? `Edit Vehicle (${editingSlug})` : 'Add Fleet Vehicle'}</h3>
        <div className="grid-2" style={{ gap: '0.75rem' }}>
          <div className="form-group">
            <label className="label" htmlFor="veh-name">Vehicle Name *</label>
            <input id="veh-name" required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="label" htmlFor="veh-cat">Category</label>
            <select id="veh-cat" className="select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option value="Sedan">Sedan</option>
              <option value="SUV / MUV">SUV / MUV</option>
              <option value="MPV">MPV</option>
              <option value="Premium MPV / SUV">Premium MPV / SUV</option>
              <option value="Tempo Traveller">Tempo Traveller</option>
            </select>
          </div>
        </div>

        <div className="grid-2" style={{ gap: '0.75rem' }}>
          <div className="form-group">
            <label className="label" htmlFor="veh-pax">Passengers</label>
            <input id="veh-pax" className="input" value={form.passengers} onChange={(e) => setForm({ ...form, passengers: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="label" htmlFor="veh-lug">Luggage</label>
            <input id="veh-lug" className="input" value={form.luggage} onChange={(e) => setForm({ ...form, luggage: e.target.value })} />
          </div>
        </div>

        <div className="grid-2" style={{ gap: '0.75rem' }}>
          <div className="form-group">
            <label className="label" htmlFor="veh-base">12h/80km Base (INR)</label>
            <input id="veh-base" type="number" min="500" className="input" value={form.rental12h80kmINR} onChange={(e) => setForm({ ...form, rental12h80kmINR: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="label" htmlFor="veh-drv">12h Chauffeur Fee (INR)</label>
            <input id="veh-drv" type="number" min="0" className="input" value={form.chauffeurFee12hINR} onChange={(e) => setForm({ ...form, chauffeurFee12hINR: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="label" htmlFor="veh-hr">Extra Hour (INR)</label>
            <input id="veh-hr" type="number" step="any" min="0" className="input" value={form.extraHourINR} onChange={(e) => setForm({ ...form, extraHourINR: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="label" htmlFor="veh-km">Rate / Km (INR)</label>
            <input id="veh-km" type="number" step="any" min="1" className="input" value={form.ratePerKmINR} onChange={(e) => setForm({ ...form, ratePerKmINR: e.target.value })} />
          </div>
        </div>

        <AdminImageField
          id="veh-hero-img"
          label="Hero Image URL"
          value={form.heroImage}
          onChange={(val) => setForm({ ...form, heroImage: val })}
          uploadConfig={uploadConfig}
        />

        <div className="grid-2" style={{ gap: '0.75rem' }}>
          <div className="form-group">
            <label className="label" htmlFor="veh-status">Availability</label>
            <select id="veh-status" className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="Available">Available</option>
              <option value="Limited">Limited</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Booked">Booked</option>
              <option value="Unavailable">Unavailable</option>
            </select>
          </div>
          <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: '1.6rem' }}>
            <input id="veh-active" type="checkbox" checked={Boolean(form.active)} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
            <label htmlFor="veh-active" style={{ fontWeight: 600 }}>Visible in Public Fleet</label>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : editingSlug ? 'Update Vehicle' : 'Add Vehicle'}
          </button>
          {editingSlug && (
            <button type="button" className="btn btn-outline" onClick={resetForm}>Cancel Edit</button>
          )}
        </div>
      </form>
    </div>
  );
}
