import { Landmark } from 'lucide-react';

export default function BrandLogo({ variant = 'light' }) {
  return (
    <span className={`brand-lockup brand-lockup-${variant}`}>
      <span className="brand-emblem" aria-hidden="true"><Landmark size={22} strokeWidth={1.8} /></span>
      <span className="brand-copy"><strong>Sawariya</strong><small>TOURS &amp; TRAVELS</small></span>
    </span>
  );
}
