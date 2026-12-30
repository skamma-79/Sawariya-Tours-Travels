import { useCurrency } from '../../context/CurrencyContext';

export default function PriceWithUsd({
  amount,
  prefix = '',
  suffix = '',
  variant = 'stack',
  strike = false,
  className = ''
}) {
  const { formatPrice, formatUsd } = useCurrency();
  const primaryText = `${prefix}${formatPrice(amount)}${suffix}`;
  const usdText = `${prefix}${formatUsd(amount)}${suffix}`;

  if (variant === 'inline') {
    return (
      <span className={`price-dual-inline ${strike ? 'is-strike' : ''} ${className}`.trim()}>
        <span className="price-dual-main">{strike ? <del>{primaryText}</del> : primaryText}</span>
        <span className="price-dual-usd-inline"> ({strike ? <del>{usdText}</del> : usdText})</span>
      </span>
    );
  }

  return (
    <span className={`price-dual-stack ${strike ? 'is-strike' : ''} ${className}`.trim()}>
      <strong className="price-dual-main">{strike ? <del>{primaryText}</del> : primaryText}</strong>
      <small className="price-dual-usd">{strike ? <del>{usdText}</del> : usdText}</small>
    </span>
  );
}
