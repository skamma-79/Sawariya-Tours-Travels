export default function BrandLogo({ variant = 'light' }) {
  const isDarkSurface = variant === 'dark';

  return (
    <img
      src={isDarkSurface ? '/images/sawariya-logo-dark.png' : '/images/sawariya-logo.png'}
      alt="Sawariya Tour & Travels"
      width={900}
      height={298}
      decoding="async"
      loading={isDarkSurface ? 'lazy' : 'eager'}
      fetchpriority={isDarkSurface ? 'low' : 'high'}
      className={`brand-logo-img brand-logo-img-${variant}`}
    />
  );
}
