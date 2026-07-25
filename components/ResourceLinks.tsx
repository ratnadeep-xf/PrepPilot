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
    <section className="w-full max-w-xl space-y-3 rounded-xl border border-zinc-200 bg-white p-5">
      <h3 className="text-sm font-semibold text-zinc-900">
        Recommended resources
      </h3>
      <p className="text-xs text-zinc-500">
        Curated links matched to your improvement areas.
      </p>
      <ul className="space-y-2">
        {links.map((link) => (
          <li key={link.url}>
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-md bg-zinc-50 px-2.5 py-2 text-sm text-zinc-900 underline-offset-2 hover:bg-zinc-100 hover:underline"
            >
              {link.title}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
