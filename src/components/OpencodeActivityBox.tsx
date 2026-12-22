export interface OpencodeActivityBoxProps {
  /**
   * Daftar judul pekerjaan (terbaru di indeks 0).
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
  const latestTitle = items[0] ?? null;

  return (
    <div
      aria-label="Aktivitas"
      className="col-span-2 sm:col-span-1 flex items-center gap-1.5 whitespace-nowrap min-w-0 max-w-full sm:max-w-80"
    >
      <span className="font-label text-[11px] font-medium tracking-[0.04em] text-[#7F7F9C] shrink-0">
        Aktivitas
      </span>

      <span
        id="hdr-opencode"
        title={latestTitle ?? undefined}
        className={`font-mono text-[11.5px] font-medium truncate min-w-0 ${
          latestTitle ? 'text-[#EDE9FE]' : 'text-[#C4B5FD]/80'
        }`}
      >
        {latestTitle ?? 'Belum ada aktivitas'}
      </span>
    </div>
  );
}
