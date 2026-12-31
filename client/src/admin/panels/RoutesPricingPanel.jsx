import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Save, Trash2 } from 'lucide-react';
import {
  createRoute,
  deleteRoute,
  fetchAdminRoutes,
  updatePricingConfig,
  updateRoute
} from '../../services/api';
import { useCatalog } from '../../context/CatalogContext';
import { ApiErrorState, LoadingSkeletonGrid } from '../../components/common/AsyncState';

export default function RoutesPricingPanel({ onNotify, onRequestConfirm, onDataChanged }) {
  const { reloadRoutes } = useCatalog();
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editSlug, setEditSlug] = useState('');
  const [routeForm, setRouteForm] = useState({
    from: '',
    to: '',
    distanceKm: 250,
    estimatedDuration: '~4.5 hrs',
    stopLabel: '',
    stopExtraKm: 0
  });

  const [cfgForm, setCfgForm] = useState({
    driverAllowancePerDayINR: 300,
    gstRatePercent: 0,
    minimumDailyKm: 250,
    roundTripMultiplier: 1.8,
    rentalBaseHours: 12,
    rentalBaseKm: 80,
    customTripDailyVehicleINR: 3800,
    customTripNightlyHotelINR: 2800
  });
  const [savingCfg, setSavingCfg] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminRoutes();
      const body = res?.data?.data || res?.data || {};
      setRoutes(body.items || []);
      if (body.pricingConfig) {
        setCfgForm({
          driverAllowancePerDayINR: body.pricingConfig.driverAllowancePerDayINR ?? 300,
          gstRatePercent: body.pricingConfig.gstRatePercent ?? 0,
          minimumDailyKm: body.pricingConfig.minimumDailyKm ?? 250,
          roundTripMultiplier: body.pricingConfig.roundTripMultiplier ?? 1.8,
          rentalBaseHours: body.pricingConfig.rentalBaseHours ?? 12,
          rentalBaseKm: body.pricingConfig.rentalBaseKm ?? 80,
          customTripDailyVehicleINR: body.pricingConfig.customTripDailyVehicleINR ?? 3800,
          customTripNightlyHotelINR: body.pricingConfig.customTripNightlyHotelINR ?? 2800
        });
      }
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load routes & pricing config.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSaveRoute = async (e) => {
    e.preventDefault();
    try {
      const optionalStops = routeForm.stopLabel.trim()
        ? [{ label: routeForm.stopLabel.trim(), extraKm: Number(routeForm.stopExtraKm) || 0 }]
        : [];
      const payload = {
        from: routeForm.from,
        to: routeForm.to,
        distanceKm: Number(routeForm.distanceKm),
        estimatedDuration: routeForm.estimatedDuration,
        optionalStops
      };
      if (editSlug) await updateRoute(editSlug, payload);
      else await createRoute(payload);

      onNotify(editSlug ? 'Route updated.' : 'Route added.');
      setEditSlug('');
      setRouteForm({ from: '', to: '', distanceKm: 250, estimatedDuration: '~4.5 hrs', stopLabel: '', stopExtraKm: 0 });
      await load();
      reloadRoutes?.();
      onDataChanged?.();
    } catch (err) {
      onNotify(err?.response?.data?.message || 'Unable to save route.', true);
    }
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    setSavingCfg(true);
    try {
      await updatePricingConfig({
        driverAllowancePerDayINR: Number(cfgForm.driverAllowancePerDayINR),
        gstRatePercent: Number(cfgForm.gstRatePercent),
        minimumDailyKm: Number(cfgForm.minimumDailyKm),
        roundTripMultiplier: Number(cfgForm.roundTripMultiplier),
        rentalBaseHours: Number(cfgForm.rentalBaseHours),
        rentalBaseKm: Number(cfgForm.rentalBaseKm),
        customTripDailyVehicleINR: Number(cfgForm.customTripDailyVehicleINR),
        customTripNightlyHotelINR: Number(cfgForm.customTripNightlyHotelINR)
      });
      onNotify('Pricing configuration updated! Route & estimator fares now reflect new rules.');
      await load();
      reloadRoutes?.();
    } catch (err) {
      onNotify(err?.response?.data?.message || 'Unable to save pricing config.', true);
    } finally {
      setSavingCfg(false);
    }
  };

  if (loading) return <LoadingSkeletonGrid count={3} columns={3} compact />;
  if (error) return <ApiErrorState message={error} onRetry={load} />;

  return (
    <div style={{ display: 'grid', gap: '1.75rem' }}>
      <form className="admin-form-panel" onSubmit={handleSaveConfig}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: '1rem' }}>
          <div>
            <h3>Centralized Pricing Rules (`PricingConfig`)</h3>
            <p className="muted" style={{ fontSize: '0.84rem', margin: 0 }}>Controls backend chauffeur rate, GST %, minimum daily km, rental base thresholds, and custom trip defaults.</p>
          </div>
          <button type="submit" className="btn btn-primary" disabled={savingCfg}>
            <Save size={15} /> {savingCfg ? 'Saving…' : 'Save Pricing Config'}
          </button>
        </div>

        <div className="grid-4" style={{ gap: '0.75rem' }}>
          <div className="form-group"><label className="label" htmlFor="cfg-bata">Chauffeur Rate / Day (INR)</label><input id="cfg-bata" type="number" min="0" className="input" value={cfgForm.driverAllowancePerDayINR} onChange={(e) => setCfgForm({ ...cfgForm, driverAllowancePerDayINR: e.target.value })} /></div>
          <div className="form-group"><label className="label" htmlFor="cfg-gst">GST Rate (%)</label><input id="cfg-gst" type="number" step="0.5" min="0" max="50" className="input" value={cfgForm.gstRatePercent} onChange={(e) => setCfgForm({ ...cfgForm, gstRatePercent: e.target.value })} /></div>
          <div className="form-group"><label className="label" htmlFor="cfg-minkm">Minimum Daily Km</label><input id="cfg-minkm" type="number" min="50" className="input" value={cfgForm.minimumDailyKm} onChange={(e) => setCfgForm({ ...cfgForm, minimumDailyKm: e.target.value })} /></div>
          <div className="form-group"><label className="label" htmlFor="cfg-rt">Round-Trip Multiplier</label><input id="cfg-rt" type="number" step="0.05" min="1" max="3" className="input" value={cfgForm.roundTripMultiplier} onChange={(e) => setCfgForm({ ...cfgForm, roundTripMultiplier: e.target.value })} /></div>
          <div className="form-group"><label className="label" htmlFor="cfg-rhrs">Rental Base Hours</label><input id="cfg-rhrs" type="number" min="1" className="input" value={cfgForm.rentalBaseHours} onChange={(e) => setCfgForm({ ...cfgForm, rentalBaseHours: e.target.value })} /></div>
          <div className="form-group"><label className="label" htmlFor="cfg-rkm">Rental Base Km</label><input id="cfg-rkm" type="number" min="10" className="input" value={cfgForm.rentalBaseKm} onChange={(e) => setCfgForm({ ...cfgForm, rentalBaseKm: e.target.value })} /></div>
          <div className="form-group"><label className="label" htmlFor="cfg-ctday">Custom Trip / Day (INR)</label><input id="cfg-ctday" type="number" min="500" className="input" value={cfgForm.customTripDailyVehicleINR} onChange={(e) => setCfgForm({ ...cfgForm, customTripDailyVehicleINR: e.target.value })} /></div>
          <div className="form-group"><label className="label" htmlFor="cfg-cthotel">Custom Hotel / Night (INR)</label><input id="cfg-cthotel" type="number" min="0" className="input" value={cfgForm.customTripNightlyHotelINR} onChange={(e) => setCfgForm({ ...cfgForm, customTripNightlyHotelINR: e.target.value })} /></div>
        </div>
      </form>

      <div className="admin-split-layout">
        <div tabindex="0" role="region" aria-label="Popular outstation routes table" className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Corridor</th><th>Distance / Duration</th><th>Starting Fares</th><th>Actions</th></tr></thead>
            <tbody>
              {routes.map((r) => (
                <tr key={r.slug}>
                  <th><strong>{r.route}</strong><div className="muted" style={{ fontSize: '0.76rem', fontWeight: 400 }}>{r.slug}</div></th>
                  <td data-label="Distance">{r.distanceKm} km · {r.estimatedDuration}</td>
                  <td data-label="Fares">1-way ₹{r.oneWayFareINR} · Return ₹{r.roundTripFareINR}</td>
                  <td data-label="Actions">
                    <div className="admin-row-actions">
                      <button type="button" className="btn btn-outline" style={{ padding: '0.3rem 0.65rem', fontSize: '0.78rem' }} onClick={() => {
                        setEditSlug(r.slug);
                        setRouteForm({
                          from: r.from,
                          to: r.to,
                          distanceKm: r.distanceKm,
                          estimatedDuration: r.estimatedDuration,
                          stopLabel: r.optionalStops?.[0]?.label || '',
                          stopExtraKm: r.optionalStops?.[0]?.extraKm || 0
                        });
                      }}><Pencil size={13} /> Edit</button>
                      <button type="button" className="btn btn-outline" style={{ padding: '0.3rem 0.65rem', fontSize: '0.78rem', color: '#991b1b' }} onClick={() => onRequestConfirm({
                        title: `Delete route ${r.route}?`,
                        description: 'Removes this corridor from outstation routes.',
                        onConfirm: async () => { await deleteRoute(r.slug); onNotify('Route deleted.'); await load(); reloadRoutes?.(); onDataChanged?.(); }
                      })}><Trash2 size={13} /> Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <form className="admin-form-panel" onSubmit={handleSaveRoute}>
          <h3>{editSlug ? `Edit Route (${editSlug})` : 'Add Outstation Route'}</h3>
          <div className="grid-2" style={{ gap: '0.75rem' }}>
            <div className="form-group"><label className="label" htmlFor="rt-from">From City *</label><input id="rt-from" required className="input" value={routeForm.from} onChange={(e) => setRouteForm({ ...routeForm, from: e.target.value })} /></div>
            <div className="form-group"><label className="label" htmlFor="rt-to">To City *</label><input id="rt-to" required className="input" value={routeForm.to} onChange={(e) => setRouteForm({ ...routeForm, to: e.target.value })} /></div>
            <div className="form-group"><label className="label" htmlFor="rt-km">Distance (km) *</label><input id="rt-km" required type="number" min="1" className="input" value={routeForm.distanceKm} onChange={(e) => setRouteForm({ ...routeForm, distanceKm: e.target.value })} /></div>
            <div className="form-group"><label className="label" htmlFor="rt-dur">Est. Duration *</label><input id="rt-dur" required className="input" value={routeForm.estimatedDuration} onChange={(e) => setRouteForm({ ...routeForm, estimatedDuration: e.target.value })} /></div>
          </div>
          <div className="grid-2" style={{ gap: '0.75rem' }}>
            <div className="form-group"><label className="label" htmlFor="rt-stop">Optional Stopover Label</label><input id="rt-stop" className="input" value={routeForm.stopLabel} onChange={(e) => setRouteForm({ ...routeForm, stopLabel: e.target.value })} /></div>
            <div className="form-group"><label className="label" htmlFor="rt-stopkm">Stopover Extra Km</label><input id="rt-stopkm" type="number" min="0" className="input" value={routeForm.stopExtraKm} onChange={(e) => setRouteForm({ ...routeForm, stopExtraKm: e.target.value })} /></div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" className="btn btn-primary"><Plus size={14} /> {editSlug ? 'Update Route' : 'Add Route'}</button>
            {editSlug && <button type="button" className="btn btn-outline" onClick={() => setEditSlug('')}>Cancel</button>}
          </div>
        </form>
      </div>
    </div>
  );
}
