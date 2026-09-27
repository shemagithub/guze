import React, { useEffect, useState } from 'react';

interface ImageWithFallbackProps {
  src: string;
  alt: string;
  className?: string;
  fallbackText?: string;
  fallbackClassName?: string;
  showLoading?: boolean;
}

const ImageWithFallback: React.FC<ImageWithFallbackProps> = ({
  src,
  alt,
  className = '',
  fallbackText = 'Image not available',
  fallbackClassName = 'text-center text-primary/70 dark:text-secondary/80',
  showLoading = false
}) => {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setHasError(false);
    setIsLoading(true);
  }, [src]);

  const handleLoad = () => {
    setIsLoading(false);
    setHasError(false);
  };

  const handleError = () => {
    setIsLoading(false);
    setHasError(true);
  };

  if (!src) {
    return (
      <div className={`${fallbackClassName} ${className} flex items-center justify-center`}>
        <div className="text-xs text-center">
          <div className="text-gray-400 mb-1">📷</div>
          {fallbackText}
        </div>
      </div>
    );
  }

  if (hasError) {
    return (
      <div className={`${fallbackClassName} ${className} flex items-center justify-center`}>
        <div className="text-xs text-center">
          <div className="text-gray-400 mb-1">📷</div>
          {fallbackText}
        </div>
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      {isLoading && showLoading && (
        <div className="absolute inset-0 bg-gray-200 dark:bg-gray-700 rounded flex items-center justify-center">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
        </div>
      )}
      <img
        key={src}
        src={src}
        alt={alt}
        className={`${className} ${isLoading ? 'opacity-0' : 'opacity-100'} transition-opacity duration-200`}
        onLoad={handleLoad}
        onError={handleError}
        loading="lazy"
        decoding="async"
      />
    </div>
  );
};

export default ImageWithFallback;
