import React, { useEffect, useState } from 'react';
import { ShoppingBasket } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export const ResilientImage: React.FC<ResilientImageProps> = ({
  src,
  alt,
  className = '',
  fallbackLabel,
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-emerald-50 via-stone-100 to-emerald-100 text-emerald-900 p-3 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <ShoppingBasket className="w-7 h-7 text-emerald-700 mb-1.5" aria-hidden="true" />
        <span className="text-xs font-semibold leading-tight line-clamp-2">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  const resolvedSrc = src.startsWith('/src/assets/') ? `.${src}` : src;

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
};
