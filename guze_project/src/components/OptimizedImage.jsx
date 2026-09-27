/**
 * Lazy-loaded image with async decode for faster page paint.
 */
export default function OptimizedImage({
  src,
  alt = '',
  className = '',
  priority = false,
  fit,
  ...props
}) {
  if (!src) return null;

  const fitClass =
    fit === 'cover' ? 'object-cover' : fit === 'contain' ? 'object-contain' : '';

  return (
    <img
      src={src}
      alt={alt}
      className={[fitClass, className].filter(Boolean).join(' ')}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={priority ? 'high' : 'auto'}
      {...props}
    />
  );
}
