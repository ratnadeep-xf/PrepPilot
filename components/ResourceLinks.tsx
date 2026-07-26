"use client";

import type { ResourceLink } from "@/lib/resources";

type ResourceLinksProps = {
  links: ResourceLink[];
};

export default function ResourceLinks({ links }: ResourceLinksProps) {
  if (links.length === 0) {
    return null;
  }

  return (
    <section className="app-card fade-in w-full max-w-xl space-y-3">
      <div>
        <h3 className="text-sm font-semibold text-slate-900">
          Recommended resources
        </h3>
        <p className="mt-0.5 text-xs text-muted">
          Curated links matched to your improvement areas.
        </p>
      </div>
      <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border">
        {links.map((link) => (
          <li key={link.url}>
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center justify-between gap-3 bg-white px-3 py-2.5 text-sm text-slate-900 transition-colors hover:bg-primary-soft/50"
            >
              <span className="min-w-0 font-medium group-hover:text-primary">
                {link.title}
              </span>
              <span
                className="shrink-0 text-xs font-medium text-muted group-hover:text-primary"
                aria-hidden
              >
                ↗
              </span>
              <span className="sr-only">(opens in new tab)</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
