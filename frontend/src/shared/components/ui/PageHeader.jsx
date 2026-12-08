import PageBreadcrumbTrail from '@/shared/components/layout/PageBreadcrumbTrail';
import React from "react";
import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  subtitle,
  badge,
  breadcrumbs = [],
  actions,
  className,
}) {
  return (
    <div data-owner-page-header="" className={cn("sticky top-[var(--owner-sticky-top,0px)] z-20 -mx-1 px-1 pt-2 pb-3 bg-[var(--cafe-page-bg,#F6F7F8)]/95 backdrop-blur-sm border-b border-slate-200/70 space-y-2 mb-4", className)}>
      {breadcrumbs.length > 0 && (
        <PageBreadcrumbTrail as="nav" className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium" aria-label="Breadcrumb">
          {breadcrumbs.map((crumb, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            return (
              <React.Fragment key={idx}>
                {crumb.href && !isLast ? (
                  <Link to={crumb.href} className="hover:text-foreground transition-colors">
                    {crumb.label}
                  </Link>
                ) : (
                  <span className={cn(isLast ? "text-foreground font-semibold" : "")}>
                    {crumb.label}
                  </span>
                )}
                {!isLast && <ChevronRight className="w-3.5 h-3.5 text-border" />}
              </React.Fragment>
            );
          })}
        </PageBreadcrumbTrail>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-display font-bold text-foreground tracking-tight">
              {title}
            </h1>
            {badge}
          </div>
          {subtitle && (
            <p className="text-xs text-muted-foreground leading-relaxed max-w-2xl">
              {subtitle}
            </p>
          )}
        </div>

        {actions && <div className="flex items-center gap-2.5 shrink-0">{actions}</div>}
      </div>
    </div>
  );
}

export default PageHeader;
