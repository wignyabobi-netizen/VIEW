import { BarChart3 } from 'lucide-react';
import { PERIOD_LABELS, PERIOD_ORDER } from '../data/periods';
import type {
  CandidateRow,
  PeriodRankingStats,
  PredictionPeriod,
  StatusMeta,
} from '../types/ranking';

const COLUMN_COUNT = 7;

interface RankingTableProps {
  rows: CandidateRow[];
  selectedPeriod: PredictionPeriod;
  onSelectPeriod: (period: PredictionPeriod) => void;
  periodCounts: Record<PredictionPeriod, number>;
  meta: StatusMeta;
  periodStats: PeriodRankingStats;
}

export function getEmptyStateMessage(
  meta: StatusMeta,
  periodStats: PeriodRankingStats,
  selectedPeriod?: PredictionPeriod
): string {
  const periodSuffix = selectedPeriod ? ` (${PERIOD_LABELS[selectedPeriod].toUpperCase()})` : '';
  if (meta.streamConnectionStatus === 'CONNECTING') {
    return 'MEMUAT DATA...';
  }
  const coverage = meta.coverage;
  if (coverage) {
    const reason = coverage.error ?? meta.lastError ?? (coverage.partial ? coverage.note : null);
    if (coverage.status === 'UNAVAILABLE') {
      return reason
        ? `DATA TIDAK TERSEDIA (UNAVAILABLE): ${reason.toUpperCase()}`
        : 'DATA TIDAK TERSEDIA (UNAVAILABLE)';
    }
    if (coverage.status === 'PARTIAL' && reason) {
      return `CAKUPAN PARSIAL (PARTIAL): ${reason.toUpperCase()}`;
    }
    if (coverage.status === 'EMPTY') {
      return reason
        ? `DATA KOSONG (EMPTY): ${reason.toUpperCase()}`
        : `BELUM ADA DATA${periodSuffix}`;
    }
    if (coverage.status === 'ERROR') {
      return reason ? `ERROR DATA: ${reason.toUpperCase()}` : 'ERROR DATA';
    }
  }
  if (periodStats.totalReceived > 0 && periodStats.eligibleCount === 0) {
    return `TIDAK ADA DATA MEMENUHI SYARAT${periodSuffix}`;
  }
  if (meta.exportMeta?.note && meta.exportMeta.status === 'EMPTY') {
    return meta.exportMeta.note.toUpperCase();
  }
  if (meta.lastError) {
    return meta.lastError.toUpperCase();
  }
  if (meta.streamConnectionStatus === 'OFFLINE') {
    return 'DATA BELUM TERSEDIA';
  }
  return `BELUM ADA DATA${periodSuffix}`;
}

export function RankingTable({
  rows,
  selectedPeriod,
  onSelectPeriod,
  periodCounts,
  meta,
  periodStats,
}: RankingTableProps) {
  return (
    <main className="flex-1 w-full min-w-0 bg-[#050506] flex flex-col">
      <div
        role="tablist"
        aria-label="Periode prediksi"
        className="border-b border-[#1A1A20] bg-[#070709] grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#16161C]"
      >
        {PERIOD_ORDER.map((period) => {
          const count = periodCounts[period];
          const isSelected = period === selectedPeriod;
          return (
            <button
              key={period}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`ranking-tabpanel-${period}`}
              onClick={() => onSelectPeriod(period)}
              className={`relative px-4 sm:px-6 py-3.5 flex items-baseline justify-between gap-3 text-left transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#A78BFA] ${
                isSelected
                  ? 'bg-[#0D0D12]'
                  : 'bg-[#070709] hover:bg-[#0A0A0E]'
              }`}
            >
              <span
                className={`font-label text-[12px] font-medium tracking-[0.02em] whitespace-nowrap transition-colors ${
                  isSelected ? 'text-white' : 'text-[#CBD5E1]'
                }`}
              >
                {PERIOD_LABELS[period]}
              </span>
              <span
                className={`font-mono text-[18px] font-semibold tabular-nums leading-none transition-colors ${
                  isSelected ? 'text-white' : 'text-[#E2E8F0]'
                }`}
              >
                {count}
              </span>
              {isSelected ? (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-[#A78BFA]"
                />
              ) : null}
            </button>
          );
        })}
      </div>

      <div
        id={`ranking-tabpanel-${selectedPeriod}`}
        role="tabpanel"
        aria-label={`Tabel ${PERIOD_LABELS[selectedPeriod]}`}
        className="w-full table-scroll flex-1 bg-[#050506]"
      >
        <table className="w-full min-w-[780px] table-fixed border-collapse text-center">
          <colgroup>
            <col className="w-[calc(100%/7)]" />
            <col className="w-[calc(100%/7)]" />
            <col className="w-[calc(100%/7)]" />
            <col className="w-[calc(100%/7)]" />
            <col className="w-[calc(100%/7)]" />
            <col className="w-[calc(100%/7)]" />
            <col className="w-[calc(100%/7)]" />
          </colgroup>
          <thead className="sticky top-0 z-10 bg-[#0B0B0E] border-b border-[#1E1E26]">
            <tr className="divide-x divide-[#18181F]">
              <th
                scope="col"
                className="py-3.5 px-3 font-label text-[11.5px] font-semibold text-[#CBD5E1] tracking-[0.04em] text-center whitespace-nowrap"
              >
                Nama saham
              </th>
              <th
                scope="col"
                className="py-3.5 px-3 font-label text-[11.5px] font-semibold text-[#CBD5E1] tracking-[0.04em] text-center whitespace-nowrap"
              >
                Harga beli
              </th>
              <th
                scope="col"
                className="py-3.5 px-3 font-label text-[11.5px] font-semibold text-[#CBD5E1] tracking-[0.04em] text-center whitespace-nowrap"
              >
                Harga jual
              </th>
              <th
                scope="col"
                className="py-3.5 px-3 font-label text-[11.5px] font-semibold text-[#CBD5E1] tracking-[0.04em] text-center whitespace-nowrap"
              >
                Skor
              </th>
              <th
                scope="col"
                className="py-3.5 px-3 font-label text-[11.5px] font-semibold text-[#CBD5E1] tracking-[0.04em] text-center whitespace-nowrap"
              >
                Kekuatan bukti
              </th>
              <th
                scope="col"
                className="py-3.5 px-3 font-label text-[11.5px] font-semibold text-[#CBD5E1] tracking-[0.04em] text-center whitespace-nowrap"
              >
                Status
              </th>
              <th
                scope="col"
                className="py-3.5 px-3 font-label text-[11.5px] font-semibold text-[#CBD5E1] tracking-[0.04em] text-center whitespace-nowrap"
              >
                Keakuratan
              </th>
            </tr>
          </thead>
          <tbody id="ranking-tbody" className="divide-y divide-[#15151A]">
            {rows.length === 0 ? (
              <tr className="bg-[#050506]">
                <td
                  colSpan={COLUMN_COUNT}
                  data-empty-state="true"
                  className="py-20 px-6 text-center"
                >
                  <div className="w-full inline-flex flex-col sm:flex-row items-center justify-center gap-3.5">
                    <div className="w-9 h-9 shrink-0 rounded-[3px] bg-[#A78BFA]/15 border border-[#A78BFA]/35 flex items-center justify-center text-[#C4B5FD]">
                      <BarChart3 className="w-4 h-4" strokeWidth={1.7} aria-hidden="true" />
                    </div>
                    <p className="font-body text-[13px] text-[#E2E8F0] leading-relaxed text-center sm:text-left">
                      {getEmptyStateMessage(meta, periodStats, selectedPeriod)}
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              rows.map((item, idx) => {
                const isRemoved = item.trend === 'REMOVED';
                const rowBg = isRemoved
                  ? 'bg-[#050506]'
                  : idx % 2 === 0
                    ? 'bg-[#050506]'
                    : 'bg-[#09090D]';
                const stockDisplay =
                  item.ticker && !item.ticker.startsWith('ROW-')
                    ? item.ticker
                    : item.companyName?.trim() || '—';
                const accuracyDisplay = item.accuracyMeasured
                  ? item.accuracy
                  : 'Data belum mencukupi';

                return (
                  <tr
                    key={`${item.predictionPeriod ?? 'ALL'}-${item.ticker}-${idx}`}
                    className={`${rowBg} ${isRemoved ? 'text-[#94A3B8]' : ''} align-middle`}
                  >
                    <td
                      data-col="stockName"
                      className="py-3.5 px-3 font-mono text-[13px] font-semibold text-center text-white tracking-[0.02em] whitespace-nowrap"
                    >
                      {stockDisplay}
                    </td>

                    <td
                      data-col="buyPrice"
                      className="py-3.5 px-3 font-mono text-[13px] font-medium text-center text-[#7DD3FC] tabular-nums whitespace-nowrap"
                    >
                      {item.buyPrice || '—'}
                    </td>

                    <td
                      data-col="sellPrice"
                      className="py-3.5 px-3 font-mono text-[13px] font-medium text-center text-[#6EE7B7] tabular-nums whitespace-nowrap"
                    >
                      {item.sellPrice || '—'}
                    </td>

                    <td
                      data-col="score"
                      className="py-3.5 px-3 font-mono text-[13px] font-semibold text-center text-white tabular-nums whitespace-nowrap"
                    >
                      {item.scoreFormatted}
                    </td>

                    <td
                      data-col="evidenceStrength"
                      className="py-3.5 px-3 font-mono text-[12px] font-medium text-center text-[#E2E8F0] uppercase whitespace-nowrap"
                    >
                      {item.evidenceStrength || '—'}
                    </td>

                    <td
                      data-col="candidateStatus"
                      className="py-3.5 px-3 font-mono text-[12px] font-medium text-center text-[#E2E8F0] uppercase whitespace-nowrap"
                    >
                      {item.candidateStatus || '—'}
                    </td>

                    <td
                      data-col="accuracy"
                      className={`py-3.5 px-3 font-mono text-[12.5px] font-medium text-center tabular-nums whitespace-nowrap ${
                        item.accuracyMeasured ? 'text-[#5EEAD4]' : 'text-[#CBD5E1]'
                      }`}
                    >
                      {accuracyDisplay}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}
