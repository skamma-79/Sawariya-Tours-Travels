import { Link } from 'react-router-dom';
import { CarFront, Check, Hotel, Users } from 'lucide-react';
import PriceWithUsd from '../common/PriceWithUsd';

export default function PackageTierPreview({
  pkg,
  variant = 'card',
  selectedTierKey = '',
  onSelectTier
}) {
  const tiers = Array.isArray(pkg?.tiers) ? pkg.tiers : [];
  if (!tiers.length) return null;

  if (variant === 'selector') {
    const activeKey = selectedTierKey || tiers[0]?.key || tiers[0]?.label;
    return (
      <div className="pkg-tier-selector" role="radiogroup" aria-label={`Select package tier for ${pkg.title}`}>
        <div className="pkg-tier-selector-head">
          <span className="label" style={{ margin: 0 }}>Select Package Category &amp; Private Car</span>
          <small>{tiers[0]?.guestScope || '1–2 Guests | Total Fare'}</small>
        </div>
        <div className="pkg-tier-options-grid">
          {tiers.map((tier) => {
            const tierKey = tier.key || tier.label;
            const isSelected = String(tierKey).toLowerCase() === String(activeKey).toLowerCase();
            return (
              <button
                key={tierKey}
                type="button"
                role="radio"
                aria-checked={isSelected}
                className={`pkg-tier-option ${isSelected ? 'is-active' : ''}`}
                onClick={() => onSelectTier?.(tier)}
              >
                <div className="pkg-tier-opt-top">
                  <span className="pkg-tier-badge">
                    {isSelected && <Check size={12} style={{ marginRight: 3, verticalAlign: '-1px' }} />}
                    {tier.label}
                  </span>
                  <PriceWithUsd amount={tier.priceINR} className="price-dual-right" />
                </div>
                <div className="pkg-tier-opt-meta">
                  <span><CarFront size={13} /> {tier.vehicle}</span>
                  {tier.hotel && <span><Hotel size={13} /> {tier.hotel}</span>}
                  {tier.guestScope && <span><Users size={13} /> {tier.guestScope}</span>}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="pkg-tier-preview">
      {(pkg.arrival || pkg.departure) && (
        <div className="pkg-route-endpoints">
          {pkg.arrival && <span><strong>Arrival:</strong> {pkg.arrival}</span>}
          {pkg.departure && <span><strong>Departure:</strong> {pkg.departure}</span>}
        </div>
      )}
      <div className="pkg-tier-rows">
        {tiers.map((tier) => {
          const tierKey = tier.key || tier.label;
          return (
            <Link
              key={tierKey}
              to={`/packages/${pkg.slug}?tier=${encodeURIComponent(tierKey)}`}
              className="pkg-tier-row"
            >
              <div className="pkg-tier-row-info">
                <strong>{tier.label} · {tier.hotel || 'AC Car + Chauffeur'}</strong>
                <small>{tier.vehicle}</small>
              </div>
              <PriceWithUsd amount={tier.priceINR} className="price-dual-right" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
