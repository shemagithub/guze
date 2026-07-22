import { Link } from 'react-router-dom';

/**
 * Visible breadcrumb navigation for users and crawlers.
 * Pair with Seo breadcrumbs prop for BreadcrumbList JSON-LD.
 */
export default function Breadcrumbs({ items = [], className = '' }) {
  if (!items.length) return null;

  return (
    <nav aria-label="Breadcrumb" className={`text-sm ${className}`}>
      <ol className="flex flex-wrap items-center gap-1 text-[#333B8A]/80">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;

          return (
            <li key={`${item.name}-${index}`} className="flex items-center gap-1">
              {index > 0 && <span aria-hidden="true" className="text-[#333B8A]/40">/</span>}
              {isLast || !item.path ? (
                <span className="font-medium text-[#333B8A]" aria-current="page">
                  {item.name}
                </span>
              ) : (
                <Link
                  to={item.path}
                  className="hover:text-[#FFA500] transition-colors underline-offset-2 hover:underline"
                >
                  {item.name}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
