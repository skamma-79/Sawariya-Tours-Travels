import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import {
  createCity,
  createMood,
  createState,
  deleteCity,
  deleteMood,
  deleteState,
  fetchAdminMoods,
  fetchAdminStates,
  updateCity,
  updateMood,
  updateState
} from '../../services/api';
import { useCatalog } from '../../context/CatalogContext';
import { ApiErrorState, LoadingSkeletonGrid } from '../../components/common/AsyncState';
import AdminImageField from '../components/AdminImageField';

export default function DestinationsMoodsPanel({ uploadConfig, onNotify, onRequestConfirm, onDataChanged }) {
  const { reloadStates, reloadMoods } = useCatalog();
  const [subTab, setSubTab] = useState('states');
  const [states, setStates] = useState([]);
  const [cities, setCities] = useState([]);
  const [moods, setMoods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editStateSlug, setEditStateSlug] = useState('');
  const [stateForm, setStateForm] = useState({ name: '', themeName: '', tagline: '', heroImage: '', idealDuration: '4–6 Days', showInExplore: true });

  const [editCityId, setEditCityId] = useState('');
  const [cityForm, setCityForm] = useState({ name: '', stateSlug: 'rajasthan', subtitle: '', description: '', image: '', attractionsText: '', isFeaturedHome: false });

  const [editMoodSlug, setEditMoodSlug] = useState('');
  const [moodForm, setMoodForm] = useState({ name: '', eyebrow: '', tagline: '', description: '', image: '', icon: 'Sparkles', layout: 'classic-split' });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [sRes, mRes] = await Promise.all([fetchAdminStates(), fetchAdminMoods()]);
      setStates(sRes?.data?.data?.items || sRes?.data?.items || []);
      setCities(sRes?.data?.data?.cities || sRes?.data?.cities || []);
      setMoods(mRes?.data?.data?.items || mRes?.data?.items || []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load destinations & moods.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleStateSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editStateSlug) await updateState(editStateSlug, stateForm);
      else await createState(stateForm);
      onNotify(editStateSlug ? 'State updated.' : 'State created.');
      setEditStateSlug('');
      setStateForm({ name: '', themeName: '', tagline: '', heroImage: '', idealDuration: '4–6 Days', showInExplore: true });
      await load();
      reloadStates?.();
      onDataChanged?.();
    } catch (err) {
      onNotify(err?.response?.data?.message || 'Unable to save state.', true);
    }
  };

  const handleCitySubmit = async (e) => {
    e.preventDefault();
    try {
      const attractions = cityForm.attractionsText.split(',').map((a) => a.trim()).filter(Boolean);
      const payload = {
        name: cityForm.name,
        stateSlug: cityForm.stateSlug,
        subtitle: cityForm.subtitle,
        description: cityForm.description,
        image: cityForm.image,
        homeCardImage: cityForm.image,
        attractions,
        highlights: attractions.slice(0, 3),
        isFeaturedHome: Boolean(cityForm.isFeaturedHome)
      };
      if (editCityId) await updateCity(editCityId, payload);
      else await createCity(payload);
      onNotify(editCityId ? 'City updated.' : 'City created.');
      setEditCityId('');
      setCityForm({ name: '', stateSlug: 'rajasthan', subtitle: '', description: '', image: '', attractionsText: '', isFeaturedHome: false });
      await load();
      reloadStates?.();
      onDataChanged?.();
    } catch (err) {
      onNotify(err?.response?.data?.message || 'Unable to save city.', true);
    }
  };

  const handleMoodSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editMoodSlug) await updateMood(editMoodSlug, moodForm);
      else await createMood(moodForm);
      onNotify(editMoodSlug ? 'Mood updated.' : 'Mood created.');
      setEditMoodSlug('');
      setMoodForm({ name: '', eyebrow: '', tagline: '', description: '', image: '', icon: 'Sparkles', layout: 'classic-split' });
      await load();
      reloadMoods?.();
      onDataChanged?.();
    } catch (err) {
      onNotify(err?.response?.data?.message || 'Unable to save mood.', true);
    }
  };

  if (loading) return <LoadingSkeletonGrid count={3} columns={3} compact />;
  if (error) return <ApiErrorState message={error} onRetry={load} />;

  return (
    <div>
      <div className="segmented-control" style={{ marginBottom: '1.25rem' }}>
        <button type="button" className={subTab === 'states' ? 'selected' : ''} onClick={() => setSubTab('states')}>States ({states.length})</button>
        <button type="button" className={subTab === 'cities' ? 'selected' : ''} onClick={() => setSubTab('cities')}>Cities ({cities.length})</button>
        <button type="button" className={subTab === 'moods' ? 'selected' : ''} onClick={() => setSubTab('moods')}>Travel Moods ({moods.length})</button>
      </div>

      {subTab === 'states' && (
        <div className="admin-split-layout">
          <div tabindex="0" role="region" aria-label="States table" className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>State</th><th>Cities</th><th>Duration</th><th>Actions</th></tr></thead>
              <tbody>
                {states.map((s) => (
                  <tr key={s.slug}>
                    <th><strong>{s.name}</strong><div className="muted" style={{ fontSize: '0.76rem', fontWeight: 400 }}>{s.slug}</div></th>
                    <td data-label="Cities">{(s.cities || []).length}</td>
                    <td data-label="Duration">{s.idealDuration || '—'}</td>
                    <td data-label="Actions">
                      <div className="admin-row-actions">
                        <button type="button" className="btn btn-outline" style={{ padding: '0.3rem 0.65rem', fontSize: '0.78rem' }} onClick={() => {
                          setEditStateSlug(s.slug);
                          setStateForm({ name: s.name || '', themeName: s.themeName || '', tagline: s.tagline || '', heroImage: s.heroImage || '', idealDuration: s.idealDuration || '', showInExplore: s.showInExplore !== false });
                        }}><Pencil size={13} /> Edit</button>
                        <button type="button" className="btn btn-outline" style={{ padding: '0.3rem 0.65rem', fontSize: '0.78rem', color: '#991b1b' }} onClick={() => onRequestConfirm({
                          title: `Delete state ${s.name}?`,
                          description: 'This deletes the state and all linked child cities.',
                          onConfirm: async () => { await deleteState(s.slug); onNotify('State deleted.'); await load(); reloadStates?.(); onDataChanged?.(); }
                        })}><Trash2 size={13} /> Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <form className="admin-form-panel" onSubmit={handleStateSubmit}>
            <h3>{editStateSlug ? `Edit State (${editStateSlug})` : 'Add Destination State'}</h3>
            <div className="form-group"><label className="label" htmlFor="st-name">Name *</label><input id="st-name" required className="input" value={stateForm.name} onChange={(e) => setStateForm({ ...stateForm, name: e.target.value })} /></div>
            <div className="grid-2" style={{ gap: '0.75rem' }}>
              <div className="form-group"><label className="label" htmlFor="st-theme">Theme Subtitle</label><input id="st-theme" className="input" value={stateForm.themeName} onChange={(e) => setStateForm({ ...stateForm, themeName: e.target.value })} /></div>
              <div className="form-group"><label className="label" htmlFor="st-dur">Ideal Duration</label><input id="st-dur" className="input" value={stateForm.idealDuration} onChange={(e) => setStateForm({ ...stateForm, idealDuration: e.target.value })} /></div>
            </div>
            <div className="form-group"><label className="label" htmlFor="st-tag">Tagline</label><input id="st-tag" className="input" value={stateForm.tagline} onChange={(e) => setStateForm({ ...stateForm, tagline: e.target.value })} /></div>
            <AdminImageField id="st-img" label="Hero Image URL" value={stateForm.heroImage} onChange={(val) => setStateForm({ ...stateForm, heroImage: val })} uploadConfig={uploadConfig} />
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="submit" className="btn btn-primary">{editStateSlug ? 'Update State' : 'Add State'}</button>
              {editStateSlug && <button type="button" className="btn btn-outline" onClick={() => setEditStateSlug('')}>Cancel</button>}
            </div>
          </form>
        </div>
      )}

      {subTab === 'cities' && (
        <div className="admin-split-layout">
          <div tabindex="0" role="region" aria-label="Cities table" className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>City</th><th>State</th><th>Subtitle</th><th>Actions</th></tr></thead>
              <tbody>
                {cities.map((c) => (
                  <tr key={c._id || `${c.stateSlug}-${c.slug}`}>
                    <th><strong>{c.name}</strong></th>
                    <td data-label="State">{c.stateSlug}</td>
                    <td data-label="Subtitle">{c.subtitle || '—'}</td>
                    <td data-label="Actions">
                      <div className="admin-row-actions">
                        <button type="button" className="btn btn-outline" style={{ padding: '0.3rem 0.65rem', fontSize: '0.78rem' }} onClick={() => {
                          setEditCityId(c._id || c.slug);
                          setCityForm({ name: c.name || '', stateSlug: c.stateSlug || 'rajasthan', subtitle: c.subtitle || '', description: c.description || '', image: c.image || '', attractionsText: (c.attractions || []).map((a) => (typeof a === 'string' ? a : a?.name || '')).filter(Boolean).join(', '), isFeaturedHome: Boolean(c.isFeaturedHome) });
                        }}><Pencil size={13} /> Edit</button>
                        <button type="button" className="btn btn-outline" style={{ padding: '0.3rem 0.65rem', fontSize: '0.78rem', color: '#991b1b' }} onClick={() => onRequestConfirm({
                          title: `Delete city ${c.name}?`,
                          description: `Removes ${c.name} (${c.stateSlug}) permanently.`,
                          onConfirm: async () => { await deleteCity(c._id || c.slug, c.stateSlug); onNotify('City deleted.'); await load(); reloadStates?.(); onDataChanged?.(); }
                        })}><Trash2 size={13} /> Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <form className="admin-form-panel" onSubmit={handleCitySubmit}>
            <h3>{editCityId ? 'Edit City' : 'Add City'}</h3>
            <div className="grid-2" style={{ gap: '0.75rem' }}>
              <div className="form-group"><label className="label" htmlFor="city-name">City Name *</label><input id="city-name" required className="input" value={cityForm.name} onChange={(e) => setCityForm({ ...cityForm, name: e.target.value })} /></div>
              <div className="form-group"><label className="label" htmlFor="city-state">Parent State *</label>
                <select id="city-state" className="select" value={cityForm.stateSlug} onChange={(e) => setCityForm({ ...cityForm, stateSlug: e.target.value })}>
                  {states.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group"><label className="label" htmlFor="city-sub">Subtitle</label><input id="city-sub" className="input" value={cityForm.subtitle} onChange={(e) => setCityForm({ ...cityForm, subtitle: e.target.value })} /></div>
            <div className="form-group"><label className="label" htmlFor="city-attr">Attractions (comma separated)</label><input id="city-attr" className="input" value={cityForm.attractionsText} onChange={(e) => setCityForm({ ...cityForm, attractionsText: e.target.value })} /></div>
            <AdminImageField id="city-img" label="City Image URL" value={cityForm.image} onChange={(val) => setCityForm({ ...cityForm, image: val })} uploadConfig={uploadConfig} />
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="submit" className="btn btn-primary">{editCityId ? 'Update City' : 'Add City'}</button>
              {editCityId && <button type="button" className="btn btn-outline" onClick={() => setEditCityId('')}>Cancel</button>}
            </div>
          </form>
        </div>
      )}

      {subTab === 'moods' && (
        <div className="admin-split-layout">
          <div tabindex="0" role="region" aria-label="Travel moods table" className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Mood</th><th>Eyebrow</th><th>Actions</th></tr></thead>
              <tbody>
                {moods.map((m) => (
                  <tr key={m.slug}>
                    <th><strong>{m.name}</strong><div className="muted" style={{ fontSize: '0.76rem', fontWeight: 400 }}>{m.slug}</div></th>
                    <td data-label="Eyebrow">{m.eyebrow || m.tagline || '—'}</td>
                    <td data-label="Actions">
                      <div className="admin-row-actions">
                        <button type="button" className="btn btn-outline" style={{ padding: '0.3rem 0.65rem', fontSize: '0.78rem' }} onClick={() => {
                          setEditMoodSlug(m.slug);
                          setMoodForm({ name: m.name || '', eyebrow: m.eyebrow || '', tagline: m.tagline || '', description: m.description || '', image: m.image || '', icon: m.icon || 'Sparkles', layout: m.layout || 'classic-split' });
                        }}><Pencil size={13} /> Edit</button>
                        <button type="button" className="btn btn-outline" style={{ padding: '0.3rem 0.65rem', fontSize: '0.78rem', color: '#991b1b' }} onClick={() => onRequestConfirm({
                          title: `Delete mood ${m.name}?`,
                          description: 'Removes this travel mood profile permanently.',
                          onConfirm: async () => { await deleteMood(m.slug); onNotify('Mood deleted.'); await load(); reloadMoods?.(); onDataChanged?.(); }
                        })}><Trash2 size={13} /> Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <form className="admin-form-panel" onSubmit={handleMoodSubmit}>
            <h3>{editMoodSlug ? `Edit Mood (${editMoodSlug})` : 'Add Travel Mood'}</h3>
            <div className="form-group"><label className="label" htmlFor="mood-name">Mood Name *</label><input id="mood-name" required className="input" value={moodForm.name} onChange={(e) => setMoodForm({ ...moodForm, name: e.target.value })} /></div>
            <div className="form-group"><label className="label" htmlFor="mood-eye">Eyebrow</label><input id="mood-eye" className="input" value={moodForm.eyebrow} onChange={(e) => setMoodForm({ ...moodForm, eyebrow: e.target.value })} /></div>
            <div className="form-group"><label className="label" htmlFor="mood-tag">Tagline / Description</label><input id="mood-tag" className="input" value={moodForm.tagline} onChange={(e) => setMoodForm({ ...moodForm, tagline: e.target.value })} /></div>
            <AdminImageField id="mood-img" label="Mood Image URL" value={moodForm.image} onChange={(val) => setMoodForm({ ...moodForm, image: val })} uploadConfig={uploadConfig} />
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="submit" className="btn btn-primary"><Plus size={14} /> {editMoodSlug ? 'Update Mood' : 'Add Mood'}</button>
              {editMoodSlug && <button type="button" className="btn btn-outline" onClick={() => setEditMoodSlug('')}>Cancel</button>}
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
