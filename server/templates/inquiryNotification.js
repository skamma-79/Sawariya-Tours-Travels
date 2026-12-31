const {
  BRAND_INFO,
  escapeHtml,
  sanitizeHeaderText,
  sanitizePlainText,
  formatINR,
  formatDateLabel,
  formatPassengersSummary,
  renderEmailShell,
  buildPlainTextFooter
} = require('./emailLayout');

function buildInquiryNotificationTemplate(inquiry = {}, options = {}) {
  const businessEmail = options.businessEmail || BRAND_INFO.defaultEmail;
  const adminUrl = options.adminUrl || '';
  const referenceId = sanitizeHeaderText(inquiry.referenceId || 'N/A', 60);
  const customerName = sanitizePlainText(inquiry.name || 'Guest', 120);
  const phoneDisplay = inquiry.countryCode && !String(inquiry.phone || '').startsWith('+')
    ? `${inquiry.countryCode} ${inquiry.phone || ''}`
    : (inquiry.phone || 'Not provided');
  const customerEmail = sanitizePlainText(inquiry.email || 'Not provided', 160);
  const serviceSubject = sanitizeHeaderText(
    inquiry.serviceCategory || inquiry.tripCategory || inquiry.sourcePage || 'Website Inquiry',
    100
  );
  const amountFormatted = formatINR(inquiry.estimatedAmountINR);
  const passengers = formatPassengersSummary(inquiry);
  const routeSummary = inquiry.selectedRoute || inquiry.customRoute || inquiry.routeSlug || inquiry.fixedRouteSlug || '';

  const subject = sanitizeHeaderText(`[New Inquiry] ${referenceId} — ${customerName} (${serviceSubject})`);

  const detailRows = [
    { label: 'Inquiry Reference ID', value: referenceId },
    { label: 'Submission Date', value: formatDateLabel(inquiry.createdAt || new Date()) },
    { label: 'Customer Name', value: customerName },
    { label: 'Email Address', value: customerEmail, type: 'email' },
    { label: 'Phone Number', value: phoneDisplay, type: 'phone' },
    { label: 'Inquiry Subject / Type', value: serviceSubject },
    { label: 'Source Page', value: inquiry.sourcePage },
    { label: 'State / Region', value: inquiry.destinationState || inquiry.state },
    { label: 'Selected Cities', value: inquiry.cities },
    { label: 'Pickup Point', value: [inquiry.pickup, inquiry.pickupType, inquiry.pickupDetails].filter(Boolean).join(' · ') },
    { label: 'Destination', value: inquiry.destination },
    { label: 'Selected Route', value: routeSummary },
    { label: 'Trip Type', value: inquiry.tripType },
    { label: 'Travel Dates', value: [inquiry.pickupDate ? `Start: ${inquiry.pickupDate}${inquiry.pickupTime ? ` (${inquiry.pickupTime})` : ''}` : '', inquiry.returnDate ? `Return: ${inquiry.returnDate}${inquiry.returnTime ? ` (${inquiry.returnTime})` : ''}` : ''].filter(Boolean).join(' | ') },
    { label: 'Duration / Rental Plan', value: inquiry.days ? `${inquiry.days}D / ${inquiry.nights ?? Math.max(0, inquiry.days - 1)}N` : (inquiry.plannedHours ? `${inquiry.plannedHours} hrs / ${inquiry.plannedKilometers || '-'} km` : '') },
    { label: 'Vehicle & Accommodation', value: [inquiry.vehicle, inquiry.accommodation].filter(Boolean).join(' · ') },
    { label: 'Guests & Luggage', value: [passengers, inquiry.luggageCount !== undefined ? `${inquiry.luggageCount} bag(s)` : ''].filter(Boolean).join(' · ') },
    { label: 'Server Estimate (INR)', value: amountFormatted ? `${amountFormatted} (Preferred currency: ${inquiry.preferredCurrency || 'INR'})` : '' },
    { label: 'Current Status', value: inquiry.status || 'Inquiry Received' }
  ];

  const messageText = [inquiry.message, inquiry.preferences].filter(Boolean).join('\n\n');

  const introHtml = `
    <p style="margin:0;">
      A new customer inquiry (<strong>${escapeHtml(referenceId)}</strong>) has been received and saved in MongoDB. Details submitted by <strong>${escapeHtml(customerName)}</strong> are listed below.
    </p>
  `;

  const html = renderEmailShell({
    preheader: `New inquiry ${referenceId} from ${customerName} (${phoneDisplay}) — ${serviceSubject}.`,
    eyebrow: 'NEW WEBSITE INQUIRY · LEAD NOTIFICATION',
    title: `New Inquiry: ${referenceId}`,
    subtitle: `${customerName} · ${serviceSubject}`,
    badgeText: serviceSubject,
    badgeTone: 'navy',
    introHtml,
    detailRows,
    messageBlockTitle: messageText ? 'Customer Message / Custom Requests' : '',
    messageBlockBody: messageText,
    ctaLabel: adminUrl ? 'Review in Admin Dashboard' : '',
    ctaUrl: adminUrl,
    businessEmail
  });

  const textLines = [
    `NEW WEBSITE INQUIRY: ${referenceId}`,
    '',
    ...detailRows
      .filter((r) => r.value !== undefined && r.value !== null && String(r.value).trim() !== '')
      .map((r) => `- ${r.label}: ${sanitizePlainText(r.value, 500)}`),
    ...(messageText ? ['', 'Message:', sanitizePlainText(messageText, 1800)] : []),
    ...(adminUrl ? ['', `Admin Dashboard: ${adminUrl}`] : []),
    '',
    buildPlainTextFooter(businessEmail)
  ];

  return {
    subject,
    html,
    text: textLines.join('\n')
  };
}

module.exports = {
  buildInquiryNotificationTemplate
};
