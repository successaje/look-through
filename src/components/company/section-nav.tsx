"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/cn";

export interface SectionLink {
  id: string;
  label: string;
}

/** A sticky strip of the page's sections that tracks where you are as you scroll. */
export function SectionNav({ sections }: { sections: SectionLink[] }) {
  const [active, setActive] = useState(sections[0]?.id ?? "");
  const ids = sections.map((s) => s.id).join(",");

  useEffect(() => {
    const els = ids
      .split(",")
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => !!el);
    if (els.length === 0) return;
    // A section becomes current when its top crosses a line just under the sticky bars.
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-120px 0px -55% 0px", threshold: 0 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [ids]);

  return (
    <nav aria-label="Sections" className="sticky top-14 z-30 -mx-4 mt-10 border-y border-line bg-bg/85 px-4 backdrop-blur-xl sm:-mx-6 sm:px-6">
      <ul className="no-scrollbar flex gap-1 overflow-x-auto py-2">
        {sections.map((s) => {
          const on = s.id === active;
          return (
            <li key={s.id} className="shrink-0">
              <a
                href={`#${s.id}`}
                aria-current={on ? "true" : undefined}
                className={cn("relative block rounded-full px-3 py-1.5 text-[13px] transition-colors", on ? "text-fg" : "text-muted hover:text-fg")}
              >
                {on && <motion.span layoutId="section-pill" className="absolute inset-0 rounded-full bg-fg/[0.07]" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
                <span className="relative">{s.label}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
