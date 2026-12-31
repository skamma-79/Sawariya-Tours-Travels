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

function buildBookingNotificationTemplate(booking = {}, options = {}) {
  const businessEmail = options.businessEmail || BRAND_INFO.defaultEmail;
  const adminUrl = options.adminUrl || '';
  const bookingRef = sanitizeHeaderText(booking.bookingNumber || 'N/A', 60);
  const customerName = sanitizePlainText(booking.customerName || 'Customer', 120);
  const customerPhone = sanitizePlainText(booking.customerPhone || 'Not provided', 60);
  const customerEmail = sanitizePlainText(booking.customerEmail || 'Not provided', 160);
  const amountFormatted = formatINR(booking.finalAmountINR);
  const passengers = formatPassengersSummary(booking);

  const summaryDestination = sanitizeHeaderText(
    booking.packageTitle || booking.destinationCity || booking.routeSlug || booking.bookingType || 'Trip Request',
    80
  );

  const subject = sanitizeHeaderText(`[New Booking] ${bookingRef} — ${customerName} (${summaryDestination})`);

  const durationLabel = booking.days
    ? `${booking.days}D / ${booking.nights ?? Math.max(0, booking.days - 1)}N`
    : (booking.plannedHours ? `${booking.plannedHours} hrs / ${booking.plannedKilometers || '-'} km` : '');

  const detailRows = [
    { label: 'Booking Reference ID', value: bookingRef },
    { label: 'Customer Name', value: customerName },
    { label: 'Customer Phone', value: customerPhone, type: 'phone' },
    { label: 'Customer Email', value: customerEmail, type: 'email' },
    { label: 'Booking Status', value: booking.bookingStatus || 'Pending Confirmation' },
    { label: 'Payment Status', value: booking.paymentStatus || 'Unpaid' },
    { label: 'Booking Type', value: booking.bookingType },
    { label: 'Package / Route', value: booking.packageTitle || booking.packageSlug || booking.routeSlug },
    { label: 'Vehicle Selected', value: booking.vehicleName || booking.vehicleSlug },
    { label: 'Pickup Location', value: booking.pickupCity || 'To be confirmed' },
    { label: 'Destination', value: booking.destinationCity || 'To be confirmed' },
    { label: 'Travel Date', value: formatDateLabel(booking.pickupDate) || 'Not specified' },
    { label: 'Pickup Time', value: booking.pickupTime || 'Not specified' },
    { label: 'Duration / Plan', value: durationLabel },
    { label: 'Passengers', value: passengers },
    { label: 'Accommodation Tier', value: booking.accommodation },
    { label: 'Estimated Amount', value: amountFormatted ? `${amountFormatted} (Preferred: ${booking.preferredCurrency || 'INR'})` : 'Pending quote calculation' },
    { label: 'Submitted At', value: formatDateLabel(booking.createdAt || new Date()) }
  ];

  const introHtml = `
    <p style="margin:0;">
      A new booking request (<strong>${escapeHtml(bookingRef)}</strong>) has been submitted on the website and saved in MongoDB. Review the customer contact and trip details below to verify availability and follow up promptly.
    </p>
  `;

  const html = renderEmailShell({
    preheader: `New booking ${bookingRef} from ${customerName} (${customerPhone}).`,
    eyebrow: 'NEW BOOKING NOTIFICATION · OPERATIONS DESK',
    title: `New Booking: ${bookingRef}`,
    subtitle: `${customerName} · ${summaryDestination}`,
    badgeText: `Action Needed: ${booking.bookingStatus || 'Pending Confirmation'}`,
    badgeTone: 'navy',
    introHtml,
    detailRows,
    messageBlockTitle: booking.specialRequests ? 'Customer Special Requests / Notes' : '',
    messageBlockBody: booking.specialRequests || '',
    ctaLabel: adminUrl ? 'Open Admin Dashboard' : '',
    ctaUrl: adminUrl,
    noticeTitle: 'Follow-Up Reminder',
    noticeBody: 'Please verify vehicle/hotel availability and contact the customer directly before marking the booking as Confirmed.',
    businessEmail
  });

  const textLines = [
    `NEW BOOKING REQUEST: ${bookingRef}`,
    '',
    ...detailRows
      .filter((r) => r.value !== undefined && r.value !== null && String(r.value).trim() !== '')
      .map((r) => `- ${r.label}: ${sanitizePlainText(r.value, 500)}`),
    ...(booking.specialRequests ? ['', `Special Requests: ${sanitizePlainText(booking.specialRequests, 1000)}`] : []),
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
  buildBookingNotificationTemplate
};
