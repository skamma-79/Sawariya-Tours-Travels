export function buildWhatsAppUrl({ page, item, currency, language, message }) {
  const phone = import.meta.env.VITE_WHATSAPP_PRIMARY || '917374817474';
  const contextLines = [
    'Hello Sawariya Tours and Travels,',
    message || 'I would like to inquire about a trip.',
    `Source Page: ${page || window.location.pathname}`,
    item ? `Selected Item: ${item}` : null,
    `Preferred Language: ${language || 'en'} | Currency: ${currency || 'INR'}`
  ].filter(Boolean);
  return `https://wa.me/${phone}?text=${encodeURIComponent(contextLines.join('\n'))}`;
}
