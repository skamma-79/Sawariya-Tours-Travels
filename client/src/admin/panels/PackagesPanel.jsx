import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Star, Trash2 } from 'lucide-react';
import {
  createPackage,
  deletePackage,
  fetchAdminPackages,
  updatePackage
} from '../../services/api';
import { useCatalog } from '../../context/CatalogContext';
import { ApiErrorState, EmptyCatalogState, LoadingSkeletonGrid } from '../../components/common/AsyncState';
import AdminImageField from '../components/AdminImageField';

const EMPTY_PKG = {
  title: '',
  state: 'rajasthan',
  category: 'Rajasthan',
  duration: '4 Days / 3 Nights',
  days: 4,
  nights: 3,
  citiesText: 'Jaipur, Udaipur',
  vehicle: 'Maruti Suzuki Ertiga',
  priceINR: 18500,
  priceBasis: 'Per vehicle · Private AC car',
  hotelInfo: 'Optional 3★ / 4★ / 5★ stays available',
  heroImage: '',
  featured: false,
  published: true,
  itinerary: [{ day: 'Day 01', title: 'Arrival & Sightseeing', detail: 'Pickup and private local sightseeing.' }]
};

export default function PackagesPanel({ uploadConfig, onNotify, onRequestConfirm, onDataChanged }) {
  const { reloadPackages } = useCatalog();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [pubFilter, setPubFilter] = useState('All');

  const [editingSlug, setEditingSlug] = useState('');
  const [form, setForm] = useState(EMPTY_PKG);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminPackages();
      setItems(res?.data?.data?.items || res?.data?.items || []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load packages.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((p) => {
      if (pubFilter === 'Published' && !p.published) return false;
      if (pubFilter === 'Draft' && p.published) return false;
      if (!q) return true;
      return (p.title || '').toLowerCase().includes(q) || (p.state || '').toLowerCase().includes(q);
    });
  }, [items, search, pubFilter]);

  const startEdit = (pkg) => {
    setEditingSlug(pkg.slug || pkg._id);
    setForm({
      title: pkg.title || '',
      state: pkg.state || 'rajasthan',
      category: pkg.category || 'Rajasthan',
      duration: pkg.duration || '4 Days / 3 Nights',
      days: pkg.days || 4,
      nights: pkg.nights ?? 3,
      citiesText: (pkg.cities || []).join(', '),
      vehicle: pkg.vehicle || 'Maruti Suzuki Ertiga',
      priceINR: pkg.priceINR || 18500,
      priceBasis: pkg.priceBasis || 'Per vehicle · Private AC car',
      hotelInfo: pkg.hotelInfo || '',
      heroImage: pkg.heroImage || pkg.images?.[0]?.src || '',
      featured: Boolean(pkg.featured),
      published: pkg.published !== false,
      itinerary: Array.isArray(pkg.itinerary) && pkg.itinerary.length
        ? pkg.itinerary
        : [{ day: 'Day 01', title: 'Arrival', detail: '' }]
    });
  };

  const resetForm = () => {
    setEditingSlug('');
    setForm(EMPTY_PKG);
  };

  const toggleFlag = async (pkg, field) => {
    try {
      await updatePackage(pkg.slug || pkg._id, { [field]: !pkg[field] });
      onNotify(`${pkg.title} updated.`);
      await load();
      reloadPackages?.();
      onDataChanged?.();
    } catch (err) {
      onNotify(err?.response?.data?.message || 'Unable to update package.', true);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cities = form.citiesText.split(',').map((c) => c.trim()).filter(Boolean);
      const cleanItinerary = (form.itinerary || []).filter((stop) => stop.title?.trim());
      const payload = {
        title: form.title,
        state: form.state,
        category: form.category,
        duration: form.duration,
        days: Number(form.days) || 1,
        nights: Number(form.nights) || 0,
        cities,
        vehicle: form.vehicle,
        priceINR: Number(form.priceINR) || 0,
        priceBasis: form.priceBasis,
        hotelInfo: form.hotelInfo,
        heroImage: form.heroImage,
        images: form.heroImage ? [{ label: form.title, src: form.heroImage }] : [],
        featured: Boolean(form.featured),
        published: Boolean(form.published),
        itinerary: cleanItinerary
      };

      if (editingSlug) {
        await updatePackage(editingSlug, payload);
        onNotify('Package updated cleanly.');
      } else {
        await createPackage(payload);
        onNotify('Package created cleanly.');
      }
      resetForm();
      await load();
      reloadPackages?.();
      onDataChanged?.();
    } catch (err) {
      onNotify(err?.response?.data?.message || 'Unable to save package.', true);
    } finally {
      setSaving(false);
    }
  };

  const askDelete = (pkg) => {
    onRequestConfirm({
      title: `Delete ${pkg.title}?`,
      description: 'This permanently deletes the tour package from MongoDB.',
      onConfirm: async () => {
        await deletePackage(pkg.slug || pkg._id);
        onNotify(`${pkg.title} deleted.`);
        if (editingSlug === (pkg.slug || pkg._id)) resetForm();
        await load();
        reloadPackages?.();
        onDataChanged?.();
      }
    });
  };

  const updateStop = (idx, field, val) => {
    setForm((prev) => ({
      ...prev,
      itinerary: prev.itinerary.map((item, i) => (i === idx ? { ...item, [field]: val } : item))
    }));
  };

  if (loading) return <LoadingSkeletonGrid count={3} columns={3} compact />;
  if (error) return <ApiErrorState message={error} onRetry={load} />;

  return (
    <div className="admin-split-layout">
      <div>
        <div className="admin-toolbar">
          <div className="admin-toolbar-controls">
            <input type="search" className="input" placeholder="Search packages…" value={search} onChange={(e) => setSearch(e.target.value)} />
            <select className="select" value={pubFilter} onChange={(e) => setPubFilter(e.target.value)}>
              <option value="All">All Packages</option>
              <option value="Published">Published</option>
              <option value="Draft">Unpublished / Draft</option>
            </select>
          </div>
          <button type="button" className="btn btn-outline" onClick={resetForm}>
            <Plus size={15} /> New Package
          </button>
        </div>

        {!filtered.length ? (
          <EmptyCatalogState title="No tour packages found" />
        ) : (
          <div tabindex="0" role="region" aria-label="Tour packages table" className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>State / Category</th>
                  <th>Price</th>
                  <th>Visibility</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.slug || p._id}>
                    <th>
                      <strong>{p.title}</strong>
                      <div className="muted" style={{ fontSize: '0.76rem', fontWeight: 400 }}>{p.duration}</div>
                    </th>
                    <td data-label="Category">{p.state} · {p.category}</td>
                    <td data-label="Price">₹{p.priceINR}</td>
                    <td data-label="Visibility">
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        <button type="button" className={`admin-chip ${p.published ? 'is-success' : 'is-muted'}`} style={{ border: 0, cursor: 'pointer' }} onClick={() => toggleFlag(p, 'published')}>
                          {p.published ? 'Published' : 'Unpublished'}
                        </button>
                        <button type="button" className={`admin-chip ${p.featured ? '' : 'is-muted'}`} style={{ border: 0, cursor: 'pointer' }} onClick={() => toggleFlag(p, 'featured')}>
                          <Star size={11} /> {p.featured ? 'Featured' : 'Standard'}
                        </button>
                      </div>
                    </td>
                    <td data-label="Actions">
                      <div className="admin-row-actions">
                        <button type="button" className="btn btn-outline" style={{ padding: '0.3rem 0.65rem', fontSize: '0.78rem' }} onClick={() => startEdit(p)}>
                          <Pencil size={13} /> Edit
                        </button>
                        <button type="button" className="btn btn-outline" style={{ padding: '0.3rem 0.65rem', fontSize: '0.78rem', color: '#991b1b' }} onClick={() => askDelete(p)}>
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
        <h3>{editingSlug ? `Edit Package (${editingSlug})` : 'Create Tour Package'}</h3>
        <div className="form-group">
          <label className="label" htmlFor="pkg-title">Package Title *</label>
          <input id="pkg-title" required className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </div>
        <div className="grid-2" style={{ gap: '0.75rem' }}>
          <div className="form-group">
            <label className="label" htmlFor="pkg-state">State Slug *</label>
            <input id="pkg-state" required className="input" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="label" htmlFor="pkg-cat">Category *</label>
            <input id="pkg-cat" required className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="label" htmlFor="pkg-dur">Duration Label *</label>
            <input id="pkg-dur" required className="input" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="label" htmlFor="pkg-price">Price (INR) *</label>
            <input id="pkg-price" required type="number" min="500" className="input" value={form.priceINR} onChange={(e) => setForm({ ...form, priceINR: e.target.value })} />
          </div>
        </div>
        <div className="grid-2" style={{ gap: '0.75rem' }}>
          <div className="form-group">
            <label className="label" htmlFor="pkg-cities">Cities (comma separated)</label>
            <input id="pkg-cities" className="input" value={form.citiesText} onChange={(e) => setForm({ ...form, citiesText: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="label" htmlFor="pkg-veh">Vehicle</label>
            <input id="pkg-veh" className="input" value={form.vehicle} onChange={(e) => setForm({ ...form, vehicle: e.target.value })} />
          </div>
        </div>

        <AdminImageField
          id="pkg-hero-img"
          label="Package Cover Image URL"
          value={form.heroImage}
          onChange={(val) => setForm({ ...form, heroImage: val })}
          uploadConfig={uploadConfig}
        />

        <div style={{ margin: '0.8rem 0', padding: '0.8rem', borderRadius: 10, border: '1px solid var(--theme-border)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <strong style={{ fontSize: '0.86rem' }}>Itinerary Days ({form.itinerary.length})</strong>
            <button
              type="button"
              className="btn btn-outline"
              style={{ padding: '0.25rem 0.6rem', fontSize: '0.76rem' }}
              onClick={() => setForm((prev) => ({
                ...prev,
                itinerary: [...prev.itinerary, { day: `Day ${String(prev.itinerary.length + 1).padStart(2, '0')}`, title: '', detail: '' }]
              }))}
            >
              <Plus size={12} /> Add Day
            </button>
          </div>
          {form.itinerary.map((stop, idx) => (
            <div key={idx} style={{ display: 'grid', gap: 6, paddingBottom: 8, marginBottom: 8, borderBottom: '1px dashed var(--theme-border)' }}>
              <div style={{ display: 'flex', gap: 6 }}>
                <input className="input" style={{ maxWidth: 95 }} placeholder="Day 01" value={stop.day} onChange={(e) => updateStop(idx, 'day', e.target.value)} />
                <input className="input" placeholder="Stop Title" value={stop.title} onChange={(e) => updateStop(idx, 'title', e.target.value)} />
                {form.itinerary.length > 1 && (
                  <button type="button" className="btn btn-outline" style={{ padding: '0.3rem 0.5rem', color: '#991b1b' }} onClick={() => setForm((prev) => ({ ...prev, itinerary: prev.itinerary.filter((_, i) => i !== idx) }))}>
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
              <input className="input" placeholder="Day highlights / sightseeing detail" value={stop.detail} onChange={(e) => updateStop(idx, 'detail', e.target.value)} />
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 16, marginBottom: '1rem', flexWrap: 'wrap' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
            <input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} />
            Published
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
            <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} />
            Featured
          </label>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : editingSlug ? 'Update Package' : 'Create Package'}
          </button>
          {editingSlug && (
            <button type="button" className="btn btn-outline" onClick={resetForm}>Cancel Edit</button>
          )}
        </div>
      </form>
    </div>
  );
}
