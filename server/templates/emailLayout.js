const BRAND_INFO = Object.freeze({
  name: 'Sawariya Tour and Travels',
  tagline: 'Bespoke Private Chauffeur Journeys Across India',
  phones: ['+91 7374817474', '+91 8561997438'],
  defaultEmail: 'info@sawariyatourtravels.in',
  serviceRegions: 'Delhi, UP & Rajasthan, India'
});

function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeHeaderText(value, maxLen = 180) {
  return String(value || '')
    .replace(/[\r\n\t\u0000-\u001F\u007F]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function sanitizePlainText(value, maxLen = 2000) {
  return String(value || '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function sanitizeUrl(url) {
  const clean = String(url || '').trim();
  if (/^https?:\/\/[^\s"'<>]+$/i.test(clean)) {
    return clean;
  }
  return '';
}

function formatINR(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num) || num <= 0) return '';
  return `₹${Math.round(num).toLocaleString('en-IN')}`;
}

function formatDateLabel(value) {
  if (!value) return '';
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Kolkata'
    }) + ' IST';
  }
  const str = sanitizePlainText(value, 80);
  if (/^\d{4}-\d{2}-\d{2}T/.test(str)) {
    const dt = new Date(str);
    if (!Number.isNaN(dt.getTime())) {
      return dt.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
        timeZone: 'Asia/Kolkata'
      }) + ' IST';
    }
  }
  return str;
}

function formatPassengersSummary({ adults, children, passengers } = {}) {
  const parts = [];
  if (Number.isFinite(Number(adults)) && Number(adults) > 0) {
    parts.push(`${Number(adults)} Adult${Number(adults) === 1 ? '' : 's'}`);
  }
  if (Number.isFinite(Number(children)) && Number(children) > 0) {
    parts.push(`${Number(children)} Child${Number(children) === 1 ? '' : 'ren'}`);
  }
  if (!parts.length && Number.isFinite(Number(passengers)) && Number(passengers) > 0) {
    parts.push(`${Number(passengers)} Guest${Number(passengers) === 1 ? '' : 's'}`);
  }
  return parts.join(', ');
}

function renderKeyValueRows(rows = []) {
  const validRows = rows.filter((r) => r && r.value !== undefined && r.value !== null && String(r.value).trim() !== '');
  if (!validRows.length) return '';

  return `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;margin:16px 0;background-color:#FFFFFF;border:1px solid #E6DFD1;border-radius:8px;">
      <tbody>
        ${validRows.map((row, idx) => {
          const isLast = idx === validRows.length - 1;
          const borderBottom = isLast ? 'none' : '1px solid #EFEAE0';
          const escapedLabel = escapeHtml(row.label);
          const rawVal = sanitizePlainText(row.value, 2000);
          let valueHtml = escapeHtml(rawVal).replace(/\r?\n/g, '<br />');
          if (row.type === 'email' && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(rawVal)) {
            const safeMail = escapeHtml(rawVal);
            valueHtml = `<a href="mailto:${safeMail}" style="color:#0F1B2E;font-weight:600;text-decoration:underline;">${safeMail}</a>`;
          } else if (row.type === 'phone') {
            const telHref = rawVal.replace(/[^+\d]/g, '');
            if (telHref.length >= 6) {
              valueHtml = `<a href="tel:${escapeHtml(telHref)}" style="color:#0F1B2E;font-weight:600;text-decoration:underline;">${escapeHtml(rawVal)}</a>`;
            }
          }
          return `
            <tr>
              <td valign="top" style="padding:11px 14px;width:36%;font-size:13px;line-height:1.45;color:#5A6475;font-weight:600;border-bottom:${borderBottom};background-color:#FCFBF8;">
                ${escapedLabel}
              </td>
              <td valign="top" style="padding:11px 14px;width:64%;font-size:14px;line-height:1.5;color:#141E2F;font-weight:500;border-bottom:${borderBottom};word-break:break-word;">
                ${valueHtml}
              </td>
            </tr>`;
        }).join('')}
      </tbody>
    </table>
  `;
}

function getBadgeStyle(tone = 'gold') {
  if (tone === 'navy') {
    return 'background-color:#0F1B2E;color:#E7C87D;border:1px solid #C89B3C;';
  }
  return 'background-color:#FBF3E0;color:#7C5810;border:1px solid #D9B768;';
}

function renderEmailShell({
  preheader = '',
  eyebrow = 'SAWARIYA TOUR AND TRAVELS',
  title = '',
  subtitle = '',
  badgeText = '',
  badgeTone = 'gold',
  introHtml = '',
  detailRows = [],
  messageBlockTitle = '',
  messageBlockBody = '',
  noticeTitle = '',
  noticeBody = '',
  ctaLabel = '',
  ctaUrl = '',
  businessEmail = BRAND_INFO.defaultEmail
}) {
  const safePreheader = escapeHtml(sanitizePlainText(preheader, 220));
  const safeEyebrow = escapeHtml(eyebrow);
  const safeTitle = escapeHtml(title);
  const safeSubtitle = subtitle ? `<p style="margin:6px 0 0;font-size:14px;line-height:1.5;color:#D6DFEC;">${escapeHtml(subtitle)}</p>` : '';
  const safeBadge = badgeText
    ? `<div style="margin:0 0 16px;"><span style="display:inline-block;padding:6px 12px;border-radius:999px;font-size:12px;font-weight:700;letter-spacing:0.4px;${getBadgeStyle(badgeTone)}">${escapeHtml(badgeText)}</span></div>`
    : '';
  const detailsTableHtml = renderKeyValueRows(detailRows);

  const messageHtml = messageBlockBody
    ? `
      <div style="margin:16px 0;padding:14px 16px;background-color:#FAF7F0;border-left:4px solid #C89B3C;border-radius:6px;">
        ${messageBlockTitle ? `<div style="margin:0 0 6px;font-size:12px;font-weight:700;letter-spacing:0.6px;text-transform:uppercase;color:#7C5810;">${escapeHtml(messageBlockTitle)}</div>` : ''}
        <p style="margin:0;font-size:14px;line-height:1.6;color:#1E293B;white-space:pre-line;">${escapeHtml(sanitizePlainText(messageBlockBody, 2000))}</p>
      </div>`
    : '';

  const noticeHtml = noticeBody
    ? `
      <div style="margin:18px 0 0;padding:13px 15px;background-color:#F6F8FB;border:1px solid #DCE3EE;border-radius:6px;">
        ${noticeTitle ? `<div style="margin:0 0 4px;font-size:13px;font-weight:700;color:#0F1B2E;">${escapeHtml(noticeTitle)}</div>` : ''}
        <p style="margin:0;font-size:13px;line-height:1.55;color:#3D4A5D;">${escapeHtml(noticeBody)}</p>
      </div>`
    : '';

  const safeCtaUrl = sanitizeUrl(ctaUrl);
  const ctaHtml = ctaLabel && safeCtaUrl
    ? `
      <div style="margin:22px 0 6px;">
        <a href="${escapeHtml(safeCtaUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background-color:#0F1B2E;color:#E7C87D;border:1px solid #C89B3C;text-decoration:none;font-size:14px;font-weight:700;padding:12px 22px;border-radius:8px;">
          ${escapeHtml(ctaLabel)}
        </a>
      </div>`
    : '';

  const safeBizEmail = escapeHtml(businessEmail || BRAND_INFO.defaultEmail);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <title>${safeTitle}</title>
</head>
<body style="margin:0;padding:0;background-color:#F2ECE1;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#141E2F;-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:transparent;">${safePreheader}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F2ECE1;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:620px;background-color:#FFFFFF;border-radius:12px;overflow:hidden;border:1px solid #DFD5C3;">
          <!-- Header -->
          <tr>
            <td style="background-color:#0F1B2E;padding:26px 28px;border-bottom:3px solid #C89B3C;">
              <div style="font-size:11px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;color:#E2BF6E;margin:0 0 8px;">${safeEyebrow}</div>
              <h1 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:24px;line-height:1.25;font-weight:700;color:#FFFFFF;">${safeTitle}</h1>
              ${safeSubtitle}
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="padding:26px 28px 24px;background-color:#FFFFFF;">
              ${safeBadge}
              <div style="font-size:15px;line-height:1.65;color:#222E40;">
                ${introHtml}
              </div>
              ${detailsTableHtml}
              ${messageHtml}
              ${ctaHtml}
              ${noticeHtml}
            </td>
          </tr>

          <!-- Contact Band & Footer -->
          <tr>
            <td style="padding:20px 28px 24px;background-color:#FAF7F0;border-top:1px solid #EAE2D3;">
              <div style="font-size:13px;font-weight:700;color:#0F1B2E;margin:0 0 6px;">${escapeHtml(BRAND_INFO.name)}</div>
              <div style="font-size:13px;line-height:1.6;color:#475467;">
                ${escapeHtml(BRAND_INFO.tagline)}<br />
                Operating Regions: ${escapeHtml(BRAND_INFO.serviceRegions)}<br />
                Phone / WhatsApp:
                <a href="tel:+917374817474" style="color:#0F1B2E;font-weight:600;text-decoration:none;">${escapeHtml(BRAND_INFO.phones[0])}</a> &bull;
                <a href="tel:+918561997438" style="color:#0F1B2E;font-weight:600;text-decoration:none;">${escapeHtml(BRAND_INFO.phones[1])}</a><br />
                Email: <a href="mailto:${safeBizEmail}" style="color:#0F1B2E;font-weight:600;text-decoration:underline;">${safeBizEmail}</a>
              </div>
              <div style="margin-top:14px;padding-top:12px;border-top:1px solid #E5DEC9;font-size:11px;line-height:1.5;color:#6B7280;">
                This automated notification was generated by the Sawariya Tour and Travels booking &amp; inquiry system.
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildPlainTextFooter(businessEmail = BRAND_INFO.defaultEmail) {
  return [
    '----------------------------------------',
    BRAND_INFO.name,
    BRAND_INFO.tagline,
    `Regions: ${BRAND_INFO.serviceRegions}`,
    `Phone / WhatsApp: ${BRAND_INFO.phones.join(' | ')}`,
    `Email: ${businessEmail}`
  ].join('\n');
}

module.exports = {
  BRAND_INFO,
  escapeHtml,
  sanitizeHeaderText,
  sanitizePlainText,
  sanitizeUrl,
  formatINR,
  formatDateLabel,
  formatPassengersSummary,
  renderEmailShell,
  buildPlainTextFooter
};
