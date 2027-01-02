import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Lock, ShieldCheck, Star, X } from 'lucide-react';
import { submitReview } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  countMeaningfulWords,
  createReviewIdempotencyKey,
  RATING_LABELS,
  REVIEW_MESSAGE_MAX,
  REVIEW_MIN_WORDS,
  REVIEW_NAME_MAX,
  SERVICE_TYPE_OPTIONS,
  validateReviewForm
} from '../../utils/reviewValidation';

const INITIAL_FORM = {
  customerName: '',
  rating: 0,
  reviewText: '',
  city: '',
  country: '',
  serviceType: 'Private Chauffeur Tour',
  customerEmail: '',
  bookingNumber: '',
  website: '' // Honeypot
};

export default function ReviewSubmissionModal({ open, onClose }) {
  const { user } = useAuth();
  const dialogRef = useRef(null);
  const nameInputRef = useRef(null);
  const ratingLegendRef = useRef(null);
  const messageInputRef = useRef(null);
  const emailInputRef = useRef(null);
  const titleId = useId();
  const starGroupId = useId();

  const [form, setForm] = useState(INITIAL_FORM);
  const [touched, setTouched] = useState({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [hoverRating, setHoverRating] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [submittedResult, setSubmittedResult] = useState(null);
  const idempotencyKeyRef = useRef(createReviewIdempotencyKey());

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      setServerError('');
      setSubmittedResult(null);
      setSubmitAttempted(false);
      setTouched({});
      setHoverRating(0);
      idempotencyKeyRef.current = createReviewIdempotencyKey();
      setForm({
        ...INITIAL_FORM,
        customerName: user?.name || '',
        customerEmail: user?.email || ''
      });
      if (!dialog.open) {
        if (typeof dialog.showModal === 'function') dialog.showModal();
        else dialog.setAttribute('open', '');
      }
    } else if (dialog.open) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    }
  }, [open, user?.name, user?.email]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    const handleClose = () => {
      dialog.returnValue = '';
      if (open && !submitting) onClose?.();
    };
    const handleCancel = (e) => {
      if (submitting) {
        e.preventDefault();
      }
    };

    dialog.addEventListener('close', handleClose);
    dialog.addEventListener('cancel', handleCancel);

    // Progressive fallback light-dismiss outside rect where closedby="any" is unsupported
    let pressedOutside = false;
    let pointerListenersAdded = false;
    const isOutside = (ev) => {
      const r = dialog.getBoundingClientRect();
      return ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom;
    };
    const onPointerDown = (ev) => { pressedOutside = isOutside(ev); };
    const onPointerUp = (ev) => {
      if (!submitting && pressedOutside && isOutside(ev)) {
        onClose?.();
      }
      pressedOutside = false;
    };
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      pointerListenersAdded = true;
      dialog.addEventListener('pointerdown', onPointerDown);
      dialog.addEventListener('pointerup', onPointerUp);
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('cancel', handleCancel);
      if (pointerListenersAdded) {
        dialog.removeEventListener('pointerdown', onPointerDown);
        dialog.removeEventListener('pointerup', onPointerUp);
      }
    };
  }, [open, submitting, onClose]);

  const validation = useMemo(() => validateReviewForm(form), [form]);
  const visibleError = (field) => ((submitAttempted || touched[field]) ? validation.errors[field] : '');

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (serverError) setServerError('');
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitAttempted(true);
    setServerError('');

    const check = validateReviewForm(form);
    if (!check.valid) {
      if (check.errors.customerName) nameInputRef.current?.focus();
      else if (check.errors.rating) ratingLegendRef.current?.focus();
      else if (check.errors.reviewText) messageInputRef.current?.focus();
      else if (check.errors.customerEmail) emailInputRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        customerName: form.customerName.trim(),
        rating: Number(form.rating),
        reviewText: form.reviewText.trim(),
        city: form.city.trim(),
        country: form.country.trim(),
        serviceType: form.serviceType,
        ...(form.customerEmail.trim() ? { customerEmail: form.customerEmail.trim() } : {}),
        ...(form.bookingNumber.trim() ? { bookingNumber: form.bookingNumber.trim().toUpperCase() } : {}),
        ...(form.website ? { website: form.website } : {})
      };
      const res = await submitReview(payload, idempotencyKeyRef.current);
      const data = res?.data?.data || res?.data || {};
      setSubmittedResult({
        message: res?.data?.message || 'Thank you! Your review has been received and awaits moderation.',
        verified: Boolean(data.review?.verified),
        deduplicated: Boolean(data.deduplicated)
      });
    } catch (err) {
      setServerError(
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        'Unable to submit your review right now. Please try again shortly.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const activeStarVisual = hoverRating || Number(form.rating) || 0;
  const wordCount = countMeaningfulWords(form.reviewText);

  return (
    <dialog
      ref={dialogRef}
      className="review-submit-dialog"
      aria-labelledby={titleId}
      {...({ closedby: submitting ? 'none' : 'any' })}
    >
      <div className="review-dialog-surface">
        <div className="review-dialog-header">
          <div>
            <span className="section-kicker" style={{ marginBottom: '0.25rem' }}>
              GUEST FEEDBACK DESK · MODERATED FOR AUTHENTICITY
            </span>
            <h2 id={titleId} className="review-dialog-title">Share Your Journey With Sawariya</h2>
          </div>
          <button
            type="button"
            className="review-dialog-close"
            aria-label="Close review submission modal"
            disabled={submitting}
            onClick={() => onClose?.()}
          >
            <X size={18} />
          </button>
        </div>

        {submittedResult ? (
          <div className="review-submit-success" role="status" aria-live="polite">
            <span className="review-success-badge">
              <CheckCircle2 size={28} aria-hidden="true" />
            </span>
            <h3>Thank You for Sharing Your Feedback</h3>
            <p>{submittedResult.message}</p>
            <div className="review-success-meta">
              <span>Status: Pending Admin Moderation</span>
              {submittedResult.verified && (
                <span><ShieldCheck size={14} aria-hidden="true" /> Booking Reference Verified</span>
              )}
            </div>
            <p className="muted" style={{ fontSize: '0.84rem', margin: '0.65rem 0 1.25rem' }}>
              New submissions remain private until reviewed by our team. Your email address is never displayed publicly.
            </p>
            <button type="button" className="btn btn-primary" onClick={() => onClose?.()}>
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="review-dialog-form">
            {/* Honeypot field for bot mitigation */}
            <div className="visually-hidden" aria-hidden="true">
              <label htmlFor={`${starGroupId}-website`}>Leave this empty</label>
              <input
                id={`${starGroupId}-website`}
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={form.website}
                onChange={(e) => updateField('website', e.target.value)}
              />
            </div>

            {serverError && (
              <div className="review-form-alert" role="alert">
                {serverError}
              </div>
            )}

            <div className="review-form-row-2">
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="label" htmlFor={`${starGroupId}-name`}>
                  Full Name <span aria-hidden="true">*</span>
                </label>
                <input
                  ref={nameInputRef}
                  id={`${starGroupId}-name`}
                  name="customerName"
                  type="text"
                  className="input"
                  required
                  minLength={2}
                  maxLength={REVIEW_NAME_MAX}
                  autoComplete="name"
                  placeholder="e.g. Rajesh & Ananya Sharma"
                  value={form.customerName}
                  aria-invalid={Boolean(visibleError('customerName'))}
                  aria-describedby={visibleError('customerName') ? `${starGroupId}-name-err` : undefined}
                  onChange={(e) => updateField('customerName', e.target.value)}
                  onBlur={() => handleBlur('customerName')}
                />
                {visibleError('customerName') && (
                  <p id={`${starGroupId}-name-err`} className="review-field-error">
                    {visibleError('customerName')}
                  </p>
                )}
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="label" htmlFor={`${starGroupId}-service`}>
                  Service or Trip Type
                </label>
                <select
                  id={`${starGroupId}-service`}
                  name="serviceType"
                  className="select"
                  value={form.serviceType}
                  onChange={(e) => updateField('serviceType', e.target.value)}
                >
                  {SERVICE_TYPE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>
            </div>

            <fieldset
              ref={ratingLegendRef}
              tabIndex={-1}
              className="review-star-fieldset"
              aria-describedby={visibleError('rating') ? `${starGroupId}-rating-err` : undefined}
            >
              <legend className="label" style={{ marginBottom: '0.35rem' }}>
                Star Rating <span aria-hidden="true">*</span>
              </legend>
              <div
                className="review-star-picker"
                onMouseLeave={() => setHoverRating(0)}
              >
                {[1, 2, 3, 4, 5].map((starValue) => {
                  const selected = Number(form.rating) === starValue;
                  const lit = starValue <= activeStarVisual;
                  return (
                    <label
                      key={starValue}
                      className={`review-star-option ${lit ? 'is-lit' : ''} ${selected ? 'is-selected' : ''}`}
                      onMouseEnter={() => setHoverRating(starValue)}
                    >
                      <input
                        type="radio"
                        name="rating"
                        value={starValue}
                        checked={selected}
                        required
                        className="visually-hidden"
                        aria-label={RATING_LABELS[starValue]}
                        onChange={() => {
                          updateField('rating', starValue);
                          handleBlur('rating');
                        }}
                      />
                      <Star
                        size={26}
                        fill={lit ? 'currentColor' : 'none'}
                        aria-hidden="true"
                      />
                      <span className="review-star-num">{starValue}</span>
                    </label>
                  );
                })}
                <span className="review-star-caption" aria-live="polite">
                  {activeStarVisual > 0
                    ? RATING_LABELS[activeStarVisual]
                    : 'Tap or use arrow keys to select 1–5 stars'}
                </span>
              </div>
              {visibleError('rating') && (
                <p id={`${starGroupId}-rating-err`} className="review-field-error">
                  {visibleError('rating')}
                </p>
              )}
            </fieldset>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <div className="review-label-split">
                <label className="label" htmlFor={`${starGroupId}-msg`} style={{ marginBottom: 0 }}>
                  Your Review <span aria-hidden="true">*</span>
                </label>
                <span className={`review-char-counter ${form.reviewText.length > REVIEW_MESSAGE_MAX ? 'is-over' : ''}`}>
                  {wordCount}/{REVIEW_MIN_WORDS} min words · {form.reviewText.length}/{REVIEW_MESSAGE_MAX}
                </span>
              </div>
              <textarea
                ref={messageInputRef}
                id={`${starGroupId}-msg`}
                name="reviewText"
                rows={4}
                required
                maxLength={REVIEW_MESSAGE_MAX}
                className="textarea"
                placeholder="Share details on vehicle cleanliness, chauffeur punctuality, route comfort, or trip coordination..."
                value={form.reviewText}
                aria-invalid={Boolean(visibleError('reviewText'))}
                aria-describedby={`${starGroupId}-msg-help ${visibleError('reviewText') ? `${starGroupId}-msg-err` : ''}`.trim()}
                onChange={(e) => updateField('reviewText', e.target.value)}
                onBlur={() => handleBlur('reviewText')}
              />
              <span id={`${starGroupId}-msg-help`} className="review-field-hint">
                Minimum {REVIEW_MIN_WORDS} meaningful words, maximum {REVIEW_MESSAGE_MAX} characters.
              </span>
              {visibleError('reviewText') && (
                <p id={`${starGroupId}-msg-err`} className="review-field-error">
                  {visibleError('reviewText')}
                </p>
              )}
            </div>

            <div className="review-form-row-2">
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="label" htmlFor={`${starGroupId}-city`}>City (Optional)</label>
                <input
                  id={`${starGroupId}-city`}
                  name="city"
                  type="text"
                  className="input"
                  maxLength={80}
                  autoComplete="address-level2"
                  placeholder="e.g. Mumbai or London"
                  value={form.city}
                  onChange={(e) => updateField('city', e.target.value)}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="label" htmlFor={`${starGroupId}-country`}>Country (Optional)</label>
                <input
                  id={`${starGroupId}-country`}
                  name="country"
                  type="text"
                  className="input"
                  maxLength={80}
                  autoComplete="country-name"
                  placeholder="e.g. India, UK, Australia"
                  value={form.country}
                  onChange={(e) => updateField('country', e.target.value)}
                />
              </div>
            </div>

            <div className="review-form-row-2">
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="label" htmlFor={`${starGroupId}-email`}>
                  Email Address (Optional)
                </label>
                <input
                  ref={emailInputRef}
                  id={`${starGroupId}-email`}
                  name="customerEmail"
                  type="email"
                  className="input"
                  maxLength={160}
                  autoComplete="email"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="you@example.com"
                  value={form.customerEmail}
                  aria-invalid={Boolean(visibleError('customerEmail'))}
                  aria-describedby={`${starGroupId}-email-help ${visibleError('customerEmail') ? `${starGroupId}-email-err` : ''}`.trim()}
                  onChange={(e) => updateField('customerEmail', e.target.value)}
                  onBlur={() => handleBlur('customerEmail')}
                />
                <span id={`${starGroupId}-email-help`} className="review-field-hint">
                  <Lock size={11} aria-hidden="true" /> Kept private (never shown publicly); sent only as submission confirmation.
                </span>
                {visibleError('customerEmail') && (
                  <p id={`${starGroupId}-email-err`} className="review-field-error">
                    {visibleError('customerEmail')}
                  </p>
                )}
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="label" htmlFor={`${starGroupId}-booking`}>
                  Booking Reference (Optional)
                </label>
                <input
                  id={`${starGroupId}-booking`}
                  name="bookingNumber"
                  type="text"
                  className="input"
                  maxLength={40}
                  autoCorrect="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  placeholder="e.g. STT-BK-2026-..."
                  value={form.bookingNumber}
                  aria-describedby={`${starGroupId}-bk-help`}
                  onChange={(e) => updateField('bookingNumber', e.target.value)}
                />
                <span id={`${starGroupId}-bk-help`} className="review-field-hint">
                  Matching confirmed bookings display a Verified Traveller badge after approval.
                </span>
              </div>
            </div>

            <div className="review-dialog-actions">
              <button
                type="button"
                className="btn btn-outline"
                disabled={submitting}
                onClick={() => onClose?.()}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
              >
                {submitting ? 'Submitting Review…' : 'Submit Review for Moderation'}
              </button>
            </div>
          </form>
        )}
      </div>
    </dialog>
  );
}
