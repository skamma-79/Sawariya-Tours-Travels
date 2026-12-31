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

function buildInquiryConfirmationTemplate(inquiry = {}, options = {}) {
  const businessEmail = options.businessEmail || BRAND_INFO.defaultEmail;
  const referenceId = sanitizeHeaderText(inquiry.referenceId || 'Reference Pending', 60);
  const customerName = sanitizePlainText(inquiry.name || 'Valued Guest', 120);
  const serviceSubject = sanitizePlainText(
    inquiry.serviceCategory || inquiry.tripCategory || inquiry.selectedRoute || 'Travel & Chauffeur Inquiry',
    120
  );
  const amountFormatted = formatINR(inquiry.estimatedAmountINR);
  const passengers = formatPassengersSummary(inquiry);
  const routeSummary = inquiry.selectedRoute || inquiry.customRoute || (
    inquiry.pickup && inquiry.destination ? `${inquiry.pickup} -> ${inquiry.destination}` : ''
  );

  const subject = sanitizeHeaderText(`Thank You for Your Inquiry (${referenceId}) — ${BRAND_INFO.name}`);

  const detailRows = [
    { label: 'Inquiry Reference ID', value: referenceId },
    { label: 'Current Status', value: inquiry.status || 'Inquiry Received' },
    { label: 'Name', value: customerName },
    { label: 'Inquiry Subject / Type', value: serviceSubject },
    { label: 'State / Region', value: inquiry.destinationState || inquiry.state },
    { label: 'Cities', value: inquiry.cities },
    { label: 'Route', value: routeSummary },
    { label: 'Pickup Location', value: inquiry.pickup },
    { label: 'Destination', value: inquiry.destination },
    { label: 'Travel Date', value: formatDateLabel(inquiry.pickupDate) },
    { label: 'Preferred Vehicle', value: inquiry.vehicle },
    { label: 'Guests', value: passengers },
    { label: 'Estimated Reference Quote', value: amountFormatted ? `${amountFormatted} (Indicative estimate)` : '' },
    { label: 'Submission Date', value: formatDateLabel(inquiry.createdAt || new Date()) }
  ];

  const submittedNote = inquiry.message || inquiry.preferences || '';

  const introHtml = `
    <p style="margin:0 0 12px;">Dear <strong>${escapeHtml(customerName)}</strong>,</p>
    <p style="margin:0;">
      Thank you for contacting <strong>${escapeHtml(BRAND_INFO.name)}</strong>. We have received your inquiry and our travel coordinator will review your requirements and get back to you shortly with availability and an itemized quote.
    </p>
  `;

  const html = renderEmailShell({
    preheader: `Thank you for your inquiry (${referenceId}). Our team will respond shortly.`,
    eyebrow: 'INQUIRY ACKNOWLEDGMENT',
    title: BRAND_INFO.name,
    subtitle: 'Private Chauffeur Cars & Custom India Journeys',
    badgeText: `Reference: ${referenceId}`,
    badgeTone: 'gold',
    introHtml,
    detailRows,
    messageBlockTitle: submittedNote ? 'Your Message / Preferences' : '',
    messageBlockBody: submittedNote,
    noticeTitle: 'What Happens Next',
    noticeBody: 'Submitting an inquiry carries no obligation or payment charge. For urgent schedule updates, reply to this email or contact our team on phone/WhatsApp with your Inquiry Reference ID.',
    businessEmail
  });

  const textLines = [
    `Dear ${customerName},`,
    '',
    `Thank you for contacting ${BRAND_INFO.name}. We have received your inquiry (${referenceId}) and our team will reach out shortly.`,
    '',
    'INQUIRY SUMMARY',
    ...detailRows
      .filter((r) => r.value !== undefined && r.value !== null && String(r.value).trim() !== '')
      .map((r) => `- ${r.label}: ${sanitizePlainText(r.value, 500)}`),
    ...(submittedNote ? ['', `Message / Preferences: ${sanitizePlainText(submittedNote, 1500)}`] : []),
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
  buildInquiryConfirmationTemplate
};
