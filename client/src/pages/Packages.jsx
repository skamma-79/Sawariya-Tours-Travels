import { useMemo, useState } from 'react';
import { PACKAGES } from '../data/catalog';
import PackageCard from '../components/packages/PackageCard';

export default function Packages() {
  const [category, setCategory] = useState('All');
  const [stateFilter, setStateFilter] = useState('all');
  const [maxBudget, setMaxBudget] = useState(50000);

  const filtered = useMemo(() => PACKAGES.filter((p) =>
    (category === 'All' || p.category === category) &&
    (stateFilter === 'all' || p.state === stateFilter) &&
    p.priceINR <= maxBudget
  ), [category, stateFilter, maxBudget]);

  return (
    <section className="section">
      <div className="container">
        <h1>Tour Packages</h1>
        <p className="muted">Filter fixed company packages by category, state, and indicative budget.</p>
        <div className="grid-3" style={{ margin: '1.25rem 0' }}>
          <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="All">All Categories</option>
            <option value="Golden Triangle">Golden Triangle</option>
            <option value="Same-Day Tours">Same-Day Tours</option>
            <option value="Delhi & UP">Delhi &amp; UP</option>
          </select>
          <select className="select" value={stateFilter} onChange={(e) => setStateFilter(e.target.value)}>
            <option value="all">All States</option>
            <option value="rajasthan">Rajasthan</option>
            <option value="uttar-pradesh">Uttar Pradesh</option>
          </select>
          <div>
            <label className="label">Max Budget (INR): ₹{maxBudget.toLocaleString('en-IN')}</label>
            <input type="range" min="2000" max="50000" step="1000" value={maxBudget} onChange={(e) => setMaxBudget(Number(e.target.value))} style={{ width: '100%' }} />
          </div>
        </div>
        <div className="grid-3">{filtered.map((p) => <PackageCard key={p.slug} pkg={p} />)}</div>
      </div>
    </section>
  );
}
