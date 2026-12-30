import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight, CheckCircle2, Info, MapPin, ShieldCheck } from 'lucide-react';
import { useCatalog } from '../../context/CatalogContext';
import { ApiErrorState, EmptyCatalogState, LoadingSkeletonGrid } from '../common/AsyncState';
import PriceWithUsd from '../common/PriceWithUsd';

const HUB_TABS = [
  { id: 'all', label: 'All One-Way Drops' },
  { id: 'jaipur', label: 'Jaipur One-Way (10)' },
  { id: 'delhi', label: 'Delhi / NCR One-Way (5)' }
];

export default function AllInclusiveOneWaySection({
  id = 'one-way-fixed-fares',
  selectedFixedSlug = '',
  selectedVehicleSlug = '',
  onSelectFixedRoute
}) {
  const {
    oneWayFares,
    oneWayFaresLoading,
    oneWayFaresError,
    reloadOneWayFares
  } = useCatalog();

  const [activeHub, setActiveHub] = useState('all');

  const visibleRoutes = useMemo(() => {
    if (activeHub === 'all') return oneWayFares;
    return oneWayFares.filter((item) => item.hub === activeHub);
  }, [oneWayFares, activeHub]);

  const jaipurCount = oneWayFares.filter((r) => r.hub === 'jaipur').length;
  const delhiCount = oneWayFares.filter((r) => r.hub === 'delhi').length;

  const getTabLabel = (tab) => {
    if (tab.id === 'all') return `All Fixed Drops (${oneWayFares.length})`;
    if (tab.id === 'jaipur') return `Jaipur Pickup (${jaipurCount})`;
    if (tab.id === 'delhi') return `Delhi / NCR Pickup (${delhiCount})`;
    return tab.label;
  };

  return (
    <section className="section oneway-fares-section" id={id}>
      <div className="container">
        <div className="section-header oneway-section-head">
          <div>
            <span className="section-kicker">
              <ShieldCheck size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
              NO HIDDEN CHARGES · FIXED ONE-WAY DROP · AC CABS
            </span>
            <h2>Jaipur &amp; Delhi / NCR One-Way Cab Fares (All-Inclusive)</h2>
            <p className="muted" style={{ maxWidth: 680 }}>
              Fixed point-to-point AC cab fares covering cab charge, fuel, driver allowance, toll taxes &amp; state border taxes — select any car tier to lock your one-way drop.
            </p>
          </div>
          <div className="oneway-hub-tabs" role="tablist" aria-label="Filter fixed one-way cab fares by hub">
            {HUB_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeHub === tab.id}
                className={`oneway-hub-tab ${activeHub === tab.id ? 'is-active' : ''}`}
                onClick={() => setActiveHub(tab.id)}
              >
                {getTabLabel(tab)}
              </button>
            ))}
          </div>
        </div>

        {oneWayFaresLoading && oneWayFares.length === 0 ? (
          <LoadingSkeletonGrid count={6} columns={3} compact />
        ) : oneWayFaresError && oneWayFares.length === 0 ? (
          <ApiErrorState message={oneWayFaresError} onRetry={reloadOneWayFares} />
        ) : visibleRoutes.length === 0 ? (
          <EmptyCatalogState title="No fixed one-way cab fares published yet" />
        ) : (
          <div className="oneway-fare-grid">
            {visibleRoutes.map((item) => {
              const isSelectedCard = selectedFixedSlug === item.slug;
              const tiers = [
                {
                  key: 'sedan',
                  vehicleSlug: 'swift-dzire',
                  label: 'Sedan (Dzire / Etios)',
                  priceINR: item.sedanINR
                },
                {
                  key: 'suv',
                  vehicleSlug: 'maruti-ertiga',
                  label: 'SUV (Ertiga)',
                  priceINR: item.suvINR
                },
                {
                  key: 'crysta',
                  vehicleSlug: 'innova-crysta',
                  label: 'Innova Crysta',
                  priceINR: item.crystaINR
                }
              ];

              return (
                <article
                  key={item.slug}
                  className={`oneway-fare-card ${isSelectedCard ? 'is-selected-route' : ''}`}
                >
                  <div className="oneway-card-top">
                    <span className="oneway-hub-badge">
                      <MapPin size={12} /> {item.hub === 'delhi' ? 'DELHI NCR PICKUP' : 'JAIPUR PICKUP'}
                    </span>
                    <span className="oneway-dist-pill">{item.distanceLabel || `~${item.distanceKm} km`}</span>
                  </div>

                  <h3>{item.route}</h3>

                  <div className="oneway-cab-tiers">
                    {tiers.map((tier) => {
                      const isActiveTier =
                        isSelectedCard &&
                        (tier.vehicleSlug === selectedVehicleSlug ||
                          (tier.key === 'sedan' && ['swift-dzire', 'toyota-etios'].includes(selectedVehicleSlug)));
                      const targetHref = `/book-a-ride?fixedRoute=${encodeURIComponent(item.slug)}&vehicle=${encodeURIComponent(tier.vehicleSlug)}#route-trip-builder`;

                      return onSelectFixedRoute ? (
                        <button
                          key={tier.key}
                          type="button"
                          className={`oneway-tier-btn ${isActiveTier ? 'is-active' : ''}`}
                          onClick={() => onSelectFixedRoute(item.slug, tier.vehicleSlug, true)}
                        >
                          <span className="oneway-tier-name">{tier.label}</span>
                          <PriceWithUsd amount={tier.priceINR} className="price-dual-right" />
                        </button>
                      ) : (
                        <Link
                          key={tier.key}
                          to={targetHref}
                          className="oneway-tier-btn"
                        >
                          <span className="oneway-tier-name">{tier.label}</span>
                          <PriceWithUsd amount={tier.priceINR} className="price-dual-right" />
                        </Link>
                      );
                    })}
                  </div>

                  <div className="oneway-card-footer">
                    <small>Toll, tax, driver &amp; fuel included · Parking extra</small>
                    {onSelectFixedRoute ? (
                      <button
                        type="button"
                        className={`route-card-quote ${isSelectedCard ? 'is-selected-btn' : ''}`}
                        onClick={() => onSelectFixedRoute(item.slug, selectedVehicleSlug || 'swift-dzire', true)}
                      >
                        {isSelectedCard ? (
                          <>Selected Below <ArrowDown size={14} /></>
                        ) : (
                          <>Book One-Way <ArrowRight size={14} /></>
                        )}
                      </button>
                    ) : (
                      <Link
                        to={`/book-a-ride?fixedRoute=${encodeURIComponent(item.slug)}&vehicle=swift-dzire#route-trip-builder`}
                        className="route-card-quote"
                      >
                        Book Fixed Drop <ArrowRight size={14} />
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div className="oneway-terms-card">
          <div className="oneway-terms-head">
            <Info size={16} aria-hidden="true" />
            <strong>Important Terms &amp; Conditions (All-Inclusive One-Way Cab Fares)</strong>
          </div>
          <ul className="oneway-terms-list">
            <li>
              <CheckCircle2 size={14} aria-hidden="true" />
              <span><strong>Included:</strong> Cab fare, fuel charges, driver allowance, all toll taxes, and state border taxes.</span>
            </li>
            <li>
              <CheckCircle2 size={14} aria-hidden="true" />
              <span><strong>Excluded:</strong> Airport/railway station parking charges and any extra detour or sightseeing stops.</span>
            </li>
            <li>
              <CheckCircle2 size={14} aria-hidden="true" />
              <span><strong>Pickup &amp; Drop:</strong> Single pickup from Jaipur / Delhi NCR city limits to single drop within destination city limits.</span>
            </li>
            <li>
              <CheckCircle2 size={14} aria-hidden="true" />
              <span><strong>Note:</strong> Rates may vary during peak seasons, long weekends, or major festivals.</span>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
