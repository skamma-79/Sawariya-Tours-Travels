import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';

export function LoadingSkeletonGrid({ count = 3, columns = 3, compact = false }) {
  const gridClass = columns === 4 ? 'fleet-compare-grid' : columns === 2 ? 'grid-2' : 'grid-3';
  return (
    <div className={gridClass} aria-busy="true" aria-live="polite">
      {Array.from({ length: count }, (_, idx) => (
        <div key={idx} className={`api-skeleton-card ${compact ? 'is-compact' : ''}`}>
          <div className="api-skeleton-media" />
          <div className="api-skeleton-body">
            <span className="api-skeleton-line is-short" />
            <span className="api-skeleton-line is-title" />
            <span className="api-skeleton-line" />
            <span className="api-skeleton-line is-mid" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ApiErrorState({ message, onRetry, retryLabel = 'Retry' }) {
  return (
    <div className="api-state-box is-error" role="alert">
      <div className="api-state-icon">
        <AlertCircle size={22} aria-hidden="true" />
      </div>
      <div className="api-state-copy">
        <strong>Could not load live data</strong>
        <p>{message || 'The server did not respond in time. Please try again.'}</p>
      </div>
      {onRetry && (
        <button type="button" className="btn btn-primary" onClick={onRetry}>
          <RefreshCw size={15} aria-hidden="true" /> {retryLabel}
        </button>
      )}
    </div>
  );
}

export function EmptyCatalogState({ title = 'Nothing here yet', description, action }) {
  return (
    <div className="api-state-box is-empty">
      <div className="api-state-icon">
        <Inbox size={22} aria-hidden="true" />
      </div>
      <div className="api-state-copy">
        <strong>{title}</strong>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}
