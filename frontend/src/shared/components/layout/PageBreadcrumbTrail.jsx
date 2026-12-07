import React from 'react';
import { useOutletContext } from 'react-router-dom';

/** Standalone pages keep their trail; owner layouts already provide one. */
export default function PageBreadcrumbTrail({ as: Component = 'nav', children, ...props }) {
  const context = useOutletContext();
  if (context?.hasOwnerBreadcrumbs) return null;
  return <Component aria-label="Breadcrumb" data-page-breadcrumb="" {...props}>{children}</Component>;
}
