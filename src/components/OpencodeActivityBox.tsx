import { useState } from 'react';

export interface OpencodeActivityBoxProps {
  /**
   * Daftar judul pekerjaan OpenCode (terbaru di indeks 0).
   * Saat belum ada data aktivitas nyata dari API, biarkan kosong.
   */
  activities?: readonly string[];
}

export function normalizeOpencodeActivityTitles(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const titles: string[] = [];
  for (const entry of raw) {
    if (typeof entry === 'string') {
      const cleaned = entry.trim();
      if (cleaned) titles.push(cleaned);
    } else if (entry && typeof entry === 'object' && 'title' in entry) {
      const value = (entry as { title?: unknown }).title;
      if (typeof value === 'string') {
        const cleaned = value.trim();
        if (cleaned) titles.push(cleaned);
      }
    }
  }
  return titles;
}

export function OpencodeActivityBox({ activities = [] }: OpencodeActivityBoxProps) {
  const items = normalizeOpencodeActivityTitles(activities);
  const [expanded, setExpanded] = useState(false);

  const latestTitle = items[0] ?? null;
  const hasMultiple = items.length > 1;

  return (
    <div
      aria-label="Aktivitas OpenCode"
      className="relative col-span-2 sm:col-span-1 flex items-center gap-xs whitespace-nowrap min-w-0 max-w-full sm:max-w-72"
    >
      <span className="font-label text-label-sm text-on-surface-variant uppercase shrink-0 flex items-center gap-xs">
        <span className="inline-block w-xs h-xs bg-primary shrink-0" aria-hidden="true" />
        AKTIVITAS OPENCODE:
      </span>

      {latestTitle === null ? (
        <span
          id="hdr-opencode"
          className="font-mono text-mono-sm text-on-surface-variant uppercase truncate"
        >
          BELUM ADA AKTIVITAS
        </span>
      ) : hasMultiple ? (
        <button
          id="hdr-opencode"
          type="button"
          title={latestTitle}
          aria-expanded={expanded}
          onClick={() => setExpanded((prev) => !prev)}
          className="font-mono text-mono-sm text-on-surface truncate hover:text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary cursor-pointer min-w-0 text-left"
        >
          {latestTitle}
        </button>
      ) : (
        <span
          id="hdr-opencode"
          title={latestTitle}
          className="font-mono text-mono-sm text-on-surface truncate min-w-0"
        >
          {latestTitle}
        </span>
      )}

      {expanded && hasMultiple && (
        <ul
          role="list"
          className="absolute right-0 top-full mt-xs z-30 w-72 max-w-[calc(100vw-2rem)] max-h-48 overflow-y-auto bg-surface-container-low border border-outline divide-y divide-outline-variant"
        >
          {items.map((title, idx) => (
            <li
              key={`${idx}-${title}`}
              title={title}
              className="px-sm py-xs font-body text-body-sm text-on-surface truncate"
            >
              {title}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
