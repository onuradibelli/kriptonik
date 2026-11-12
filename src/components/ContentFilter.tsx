"use client";
import { useId, useRef, useState } from 'react';

export default function ContentFilter({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const id = useId();
  const [query, setQuery] = useState('');
  const [matches, setMatches] = useState<number | null>(null);
  function filter(value: string) {
    setQuery(value);
    const normalized = value.trim().toLocaleLowerCase('tr');
    let count = 0;
    root.current?.querySelectorAll<HTMLElement>('[data-search-item]').forEach((element) => {
      const visible = element.innerText.toLocaleLowerCase('tr').includes(normalized);
      element.hidden = !visible;
      // Author display rules (e.g. flex cards) otherwise override the UA hidden rule.
      element.style.display = visible ? '' : 'none';
      if (visible) count += 1;
    });
    setMatches(count);
  }
  return <section>
    <label htmlFor={id} className="block mb-2 text-sm font-semibold">İçerikte ara</label>
    <input id={id} type="search" className="block w-full max-w-md border rounded p-3 mb-4 bg-[var(--background)]" value={query} onChange={(event) => filter(event.target.value)} placeholder="Konu veya kavram yazın…" />
    <p role="status" className="text-sm text-[var(--card-muted)] mb-4">{query.trim() && matches !== null ? `${matches} içerik bulundu.` : ''}</p>
    <div ref={root}>{children}</div>
  </section>;
}
