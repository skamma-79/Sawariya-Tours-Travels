import React, { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  Info,
  Mail,
  MessageCircle,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { POLICIES, POLICY_META, POLICY_NAV } from '../data/policiesData';
import { buildBreadcrumbListSchema, resolveAbsoluteUrl, updatePageMeta } from '../utils/seo';
import PageBreadcrumb from '../components/common/PageBreadcrumb';

function formatLeadInPoint(text) {
  const raw = String(text || '');
  const colonIdx = raw.indexOf(':');
  if (colonIdx > 0 && colonIdx <= 60) {
    const label = raw.slice(0, colonIdx).trim();
    const rest = raw.slice(colonIdx + 1).trim();
    if (rest) {
      return (
        <>
          <strong>{label}:</strong> {rest}
        </>
      );
    }
  }
  return raw;
}

export default function PolicyPage() {
  const { policyKey } = useParams();
  const activeKey = POLICIES[policyKey] ? policyKey : 'terms';
  const content = POLICIES[activeKey];

  const meta = POLICY_META || {};
  const brandName = meta.brandName || 'Sawariya Tour and Travels';
  const positioning = meta.positioning || 'Premium Private Travel Experiences Across India';
  const effectiveDate = meta.effectiveDate || '1 January 2026';
  const lastUpdated = meta.lastUpdated || '30 December 2026';
  const primaryEmail = meta.primaryEmail || 'info@sawariyatourstravels.in';
  const founderEmail = meta.founderEmail || 'rohit.sawariya@sawariyatourstravels.in';
  const operatingRegions = Array.isArray(meta.operatingRegions)
    ? meta.operatingRegions.join(', ')
    : meta.operatingRegions || 'Delhi / NCR, Uttar Pradesh & Rajasthan, India';

  const phonesList = (Array.isArray(meta.phones) && meta.phones.length > 0
    ? meta.phones
    : ['+91 7374817474', '+91 8561997438']
  ).map((entry) => {
    const display =
      typeof entry === 'string'
        ? entry
        : entry?.display || entry?.number || entry?.label || String(entry || '');
    const digits = display.replace(/\D/g, '');
    const telHref =
      typeof entry === 'object' && entry?.href
        ? entry.href
        : `tel:+${digits.startsWith('91') ? digits : `91${digits}`}`;
    return { display, telHref };
  });

  const reviewTitle =
    typeof content.reviewNotice === 'object' && content.reviewNotice !== null
      ? content.reviewNotice.title || content.reviewNotice.heading || 'Pending Business & Legal Approval'
      : 'Pending Business & Legal Approval';
  const reviewText =
    typeof content.reviewNotice === 'string'
      ? content.reviewNotice
      : content.reviewNotice?.text ||
        content.reviewNotice?.body ||
        content.reviewNotice?.description ||
        '';

  useEffect(() => {
    const policyPath = `/policies/${activeKey}`;
    updatePageMeta({
      title: content.seoTitle || `${content.title} | ${brandName}`,
      description: content.seoDescription || content.intro,
      canonicalPath: policyPath,
      robots: 'index, follow',
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          buildBreadcrumbListSchema([
            { name: 'Home', path: '/' },
            { name: content.title, path: policyPath }
          ]),
          {
            '@type': 'WebPage',
            name: content.title,
            description: content.seoDescription || content.intro,
            url: resolveAbsoluteUrl(policyPath)
          }
        ].filter(Boolean)
      }
    });

    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeKey, brandName, content]);

  return (
    <section className="section policy-page-shell">
      <div className="container policy-container">
        <PageBreadcrumb items={[{ name: 'Home', path: '/' }, { name: content.title, path: `/policies/${activeKey}` }]} />
        <header className="policy-hero-header">
          <span className="section-kicker policy-kicker">
            <ShieldCheck size={14} aria-hidden="true" />
            <span>{content.kicker || positioning}</span>
          </span>

          <h1 className="policy-title">{content.title}</h1>

          <dl className="policy-meta-bar" aria-label="Policy document metadata">
            <div className="policy-meta-item">
              <dt>
                <Calendar size={14} aria-hidden="true" /> Effective Date
              </dt>
              <dd>{effectiveDate}</dd>
            </div>
            <div className="policy-meta-item">
              <dt>Last Updated</dt>
              <dd>{lastUpdated}</dd>
            </div>
            <div className="policy-meta-item">
              <dt>Operating Entity</dt>
              <dd>{brandName}</dd>
            </div>
            <div className="policy-meta-item">
              <dt>Operational Base</dt>
              <dd>{operatingRegions}</dd>
            </div>
          </dl>

          <p className="policy-intro">{content.intro}</p>
        </header>

        <nav className="policy-nav-pills" aria-label="Travel and legal policies">
          {POLICY_NAV.map((item) => {
            const isActive = item.key === activeKey;
            return (
              <Link
                key={item.key}
                to={`/policies/${item.key}`}
                className={`policy-nav-pill ${isActive ? 'active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                title={item.shortDesc || item.label}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {Array.isArray(content.tableHeaders) &&
          content.tableHeaders.length > 0 &&
          Array.isArray(content.tableRows) &&
          content.tableRows.length > 0 && (
            <section className="policy-summary-card" aria-labelledby="policy-summary-heading">
              <div className="policy-summary-head">
                <h2 id="policy-summary-heading">
                  {content.summaryTitle || 'Policy Schedule & Operational Summary'}
                </h2>
              </div>
              <div className="table-wrap">
                <table className="policy-table">
                  <thead>
                    <tr>
                      {content.tableHeaders.map((header) => (
                        <th key={header} scope="col">
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {content.tableRows.map((row, rIdx) => (
                      <tr key={rIdx}>
                        {row.map((cell, cIdx) =>
                          cIdx === 0 ? (
                            <th key={cIdx} scope="row">
                              {cell}
                            </th>
                          ) : (
                            <td key={cIdx}>{cell}</td>
                          )
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

        <div className="policy-clauses-stack">
          {(content.sections || []).map((sec, idx) => (
            <article key={sec.heading || idx} className="policy-clause-card">
              <div className="policy-clause-head">
                <span className="policy-clause-index" aria-hidden="true">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <h2>{sec.heading}</h2>
              </div>

              {Array.isArray(sec.paragraphs) &&
                sec.paragraphs.map((para, pIdx) => (
                  <p key={pIdx} className="policy-clause-para">
                    {para}
                  </p>
                ))}

              {Array.isArray(sec.points) && sec.points.length > 0 && (
                <ul className="policy-clause-list">
                  {sec.points.map((pt, ptIdx) => (
                    <li key={ptIdx}>{formatLeadInPoint(pt)}</li>
                  ))}
                </ul>
              )}
            </article>
          ))}
        </div>

        {reviewText && (
          <aside className="policy-review-note" role="note" aria-label="Business and legal review notice">
            <div className="policy-review-title">
              <Info size={16} aria-hidden="true" />
              <span>{reviewTitle}</span>
            </div>
            <p>{reviewText}</p>
          </aside>
        )}

        <section className="policy-contact-card" aria-labelledby="policy-support-heading">
          <div className="policy-contact-copy">
            <span className="policy-contact-eyebrow">Guest, Corporate &amp; Privacy Support</span>
            <h2 id="policy-support-heading">Need clarification before confirming your journey?</h2>
            <p>
              Speak directly with our reservations and operations desk in {operatingRegions} for
              tailored quotations, corporate GST/bank remittance instructions, or DPDP data requests.
            </p>
            <p className="policy-direct-emails">
              Primary Reservations &amp; Grievance Desk:{' '}
              <a href={`mailto:${primaryEmail}`}>{primaryEmail}</a>
              {' · '}
              Founder Escalation:{' '}
              <a href={`mailto:${founderEmail}`}>{founderEmail}</a>
            </p>
          </div>

          <div className="policy-contact-actions">
            <Link to="/contact" className="btn btn-primary policy-action-btn">
              <span>Contact Operations Desk</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>

            {phonesList.map((phone) => (
              <a
                key={phone.display}
                href={phone.telHref}
                className="btn btn-outline policy-action-btn"
              >
                <Phone size={14} aria-hidden="true" />
                <span>{phone.display}</span>
              </a>
            ))}

            <a
              href={`mailto:${primaryEmail}`}
              className="btn btn-outline policy-action-btn"
            >
              <Mail size={14} aria-hidden="true" />
              <span>Email Desk</span>
            </a>

            <a
              href="https://wa.me/917374817474?text=Hello%20Sawariya%20Tour%20and%20Travels%2C%20I%20have%20a%20question%20about%20your%20policies."
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline policy-action-btn"
            >
              <MessageCircle size={14} aria-hidden="true" />
              <span>WhatsApp Desk</span>
            </a>
          </div>
        </section>
      </div>
    </section>
  );
}
