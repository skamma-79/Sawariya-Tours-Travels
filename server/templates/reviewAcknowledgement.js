const {
  BRAND_INFO,
  escapeHtml,
  sanitizeHeaderText,
  sanitizePlainText,
  formatDateLabel,
  renderEmailShell,
  buildPlainTextFooter
} = require('./emailLayout');

function buildReviewAcknowledgementTemplate(review = {}, options = {}) {
  const businessEmail = options.businessEmail || BRAND_INFO.defaultEmail;
  const customerName = sanitizePlainText(review.customerName || 'Valued Guest', 80);
  const serviceType = sanitizePlainText(review.serviceType || review.trip || 'Private Chauffeur Tour', 100);
  const rating = Number(review.rating) || 5;
  const starsText = `${'★'.repeat(rating)}${'☆'.repeat(Math.max(0, 5 - rating))} (${rating}/5)`;

  const subject = sanitizeHeaderText(`Thank You for Your Review — ${BRAND_INFO.name}`);

  const detailRows = [
    { label: 'Traveller Name', value: customerName },
    { label: 'Rating Submitted', value: starsText },
    { label: 'Service / Tour', value: serviceType },
    { label: 'Location', value: review.location },
    { label: 'Moderation Status', value: 'Pending Review (Will publish once verified by our team)' },
    { label: 'Submitted At', value: formatDateLabel(review.createdAt || new Date()) }
  ];

  const introHtml = `
    <p style="margin:0 0 12px;">Dear <strong>${escapeHtml(customerName)}</strong>,</p>
    <p style="margin:0;">
      Thank you for sharing your feedback with <strong>${escapeHtml(BRAND_INFO.name)}</strong>. Your review has been received safely and placed in our moderation queue before publishing on our website.
    </p>
  `;

  const html = renderEmailShell({
    preheader: 'Thank you for submitting your guest review to Sawariya Tour and Travels.',
    eyebrow: 'REVIEW ACKNOWLEDGMENT',
    title: BRAND_INFO.name,
    subtitle: 'Bespoke Private Chauffeur Journeys Across India',
    badgeText: 'Pending Moderation',
    badgeTone: 'gold',
    introHtml,
    detailRows,
    messageBlockTitle: 'Your Submitted Feedback',
    messageBlockBody: sanitizePlainText(review.reviewText || '', 500),
    noticeTitle: 'Privacy & Publication Note',
    noticeBody: 'Your email address stays private and is never published publicly on our website. Once reviewed by our team, approved reviews appear in the Guest Reviews section.',
    businessEmail
  });

  const textLines = [
    `Dear ${customerName},`,
    '',
    `Thank you for sharing your review with ${BRAND_INFO.name}. It is currently pending moderation and will be published once reviewed by our team.`,
    '',
    ...detailRows
      .filter((r) => r.value)
      .map((r) => `- ${r.label}: ${sanitizePlainText(r.value, 200)}`),
    '',
    `Your Feedback: ${sanitizePlainText(review.reviewText || '', 500)}`,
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
  buildReviewAcknowledgementTemplate
};
