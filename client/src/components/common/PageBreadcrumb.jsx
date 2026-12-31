import { Link } from 'react-router-dom';

export default function PageBreadcrumb({ items = [], className = 'pkg-breadcrumb' }) {
  const cleanItems = (Array.isArray(items) ? items : []).filter((item) => item && item.name && item.path);
  if (!cleanItems.length) return null;

  return (
    <nav className={className} aria-label="Breadcrumbs">
      <ol className="breadcrumb-list">
        {cleanItems.map((item, idx) => {
          const isLast = idx === cleanItems.length - 1;
          return (
            <li key={`${item.path}-${item.name}`}>
              {isLast ? (
                <span aria-current="page">{item.name}</span>
              ) : (
                <Link to={item.path}>{item.name}</Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
