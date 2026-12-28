import React, { useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { getImageUrl } from '@/core/api/httpClient';
import { branchImageFailures } from '../utils/branchImageFailures';

function ImageSource({
  src,
  alt,
  fallback,
  className = '',
  loading = 'lazy',
  decoding = 'async',
  onLoad,
  onError,
  ...props
}) {
  const [failed, setFailed] = useState(() => branchImageFailures.has(src));
  const [loaded, setLoaded] = useState(false);

  if (!src || failed) {
    return (
      <span
        role="img"
        aria-label={`${alt || 'Branch image'} unavailable`}
        className={`inline-flex items-center justify-center ${fallback ? '' : 'bg-slate-100 text-slate-400'} ${className}`}
      >
        {fallback || <ImageIcon aria-hidden="true" className="h-1/2 w-1/2" />}
      </span>
    );
  }

  return (
    <img
      {...props}
      src={src}
      alt={alt || ''}
      loading={loading}
      decoding={decoding}
      className={`${className} transition-opacity duration-200 ${loaded ? 'opacity-100' : 'opacity-95 bg-muted/40'}`}
      onLoad={(event) => {
        setLoaded(true);
        onLoad?.(event);
      }}
      onError={(event) => {
        branchImageFailures.add(src);
        setFailed(true);
        onError?.(event);
      }}
    />
  );
}

// Replacements get a new upload UUID/URL and a fresh image state. A failed URL
// is never reassigned to a placeholder URL, so placeholder failures cannot loop.
export default function BranchImage({ src, ...props }) {
  const resolved = src ? getImageUrl(src) : '';
  return <ImageSource key={resolved} {...props} src={resolved} />;
}
