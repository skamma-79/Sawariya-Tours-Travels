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

const BOOKING_TYPE_LABELS = {
  package: 'Private Tour Package',
  route: 'Outstation Route Transfer',
  rental_12h: 'Chauffeur-Driven Car Rental',
  custom_trip: 'Custom Multi-City Itinerary'
};

function buildBookingConfirmationTemplate(booking = {}, options = {}) {
  const businessEmail = options.businessEmail || BRAND_INFO.defaultEmail;
  const bookingRef = sanitizeHeaderText(booking.bookingNumber || 'Reference Pending', 60);
  const customerName = sanitizePlainText(booking.customerName || 'Valued Guest', 120);
  const bookingStatus = sanitizePlainText(booking.bookingStatus || 'Pending Confirmation', 60);
  const bookingTypeLabel = BOOKING_TYPE_LABELS[booking.bookingType] || sanitizePlainText(booking.bookingType || 'Private Journey', 80);

  const passengers = formatPassengersSummary(booking);
  const amountFormatted = formatINR(booking.finalAmountINR);
  const durationLabel = booking.days
    ? `${booking.days} Day${booking.days > 1 ? 's' : ''}${booking.nights !== undefined ? ` / ${booking.nights} Night${booking.nights === 1 ? '' : 's'}` : ''}`
    : (booking.plannedHours ? `${booking.plannedHours} Hours${booking.plannedKilometers ? ` / ${booking.plannedKilometers} km` : ''}` : '');

  const subject = sanitizeHeaderText(`Booking Request Received (${bookingRef}) — ${BRAND_INFO.name}`);

  const detailRows = [
    { label: 'Booking Reference ID', value: bookingRef },
    { label: 'Current Status', value: bookingStatus },
    { label: 'Customer Name', value: customerName },
    { label: 'Service Type', value: bookingTypeLabel },
    { label: 'Selected Package', value: booking.packageTitle || booking.packageSlug },
    { label: 'Selected Vehicle', value: booking.vehicleName || booking.vehicleSlug },
    { label: 'Route', value: booking.routeSlug },
    { label: 'Pickup Location', value: booking.pickupCity || 'To be coordinated' },
    { label: 'Destination', value: booking.destinationCity || 'To be coordinated' },
    { label: 'Travel Date', value: formatDateLabel(booking.pickupDate) || 'To be coordinated' },
    { label: 'Pickup Time', value: booking.pickupTime },
    { label: 'Duration / Plan', value: durationLabel },
    { label: 'Passengers', value: passengers },
    { label: 'Accommodation Tier', value: booking.accommodation },
    { label: 'Estimated Booking Amount', value: amountFormatted ? `${amountFormatted} (Estimated · ${booking.paymentStatus || 'Unpaid'})` : `Pending Quote Review (${booking.paymentStatus || 'Unpaid'})` },
    { label: 'Submitted On', value: formatDateLabel(booking.createdAt || new Date()) }
  ];

  const isConfirmed = bookingStatus === 'Confirmed' || bookingStatus === 'Driver Assigned';
  const statusNotice = isConfirmed
    ? 'Your reservation status is currently marked as confirmed in our records. Our coordinator will share pickup and driver contact details prior to departure.'
    : 'This email confirms that we have received your booking request. Your reservation is currently Pending Confirmation and no vehicle or driver has been finalized yet. Our team will verify availability and contact you with final confirmation details.';

  const introHtml = `
    <p style="margin:0 0 12px;">Dear <strong>${escapeHtml(customerName)}</strong>,</p>
    <p style="margin:0;">
      Thank you for choosing <strong>${escapeHtml(BRAND_INFO.name)}</strong>. We have received your booking request and logged it with our operations team for availability verification and itinerary review.
    </p>
  `;

  const html = renderEmailShell({
    preheader: `Booking request ${bookingRef} received (${bookingStatus}). We are reviewing availability.`,
    eyebrow: 'BOOKING REQUEST RECEIPT',
    title: BRAND_INFO.name,
    subtitle: 'Private Tours & Chauffeur Journeys Across India',
    badgeText: `Status: ${bookingStatus}`,
    badgeTone: 'gold',
    introHtml,
    detailRows,
    messageBlockTitle: booking.specialRequests ? 'Your Special Requests' : '',
    messageBlockBody: booking.specialRequests || '',
    noticeTitle: 'Important Booking Status Information',
    noticeBody: statusNotice,
    businessEmail
  });

  const textLines = [
    `Dear ${customerName},`,
    '',
    `Thank you for contacting ${BRAND_INFO.name}. Your booking request has been received and logged for review.`,
    '',
    'BOOKING REQUEST DETAILS',
    ...detailRows
      .filter((r) => r.value !== undefined && r.value !== null && String(r.value).trim() !== '')
      .map((r) => `- ${r.label}: ${sanitizePlainText(r.value, 500)}`),
    ...(booking.specialRequests ? ['', `Special Requests: ${sanitizePlainText(booking.specialRequests, 1000)}`] : []),
    '',
    `Note: ${statusNotice}`,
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
  buildBookingConfirmationTemplate
};
