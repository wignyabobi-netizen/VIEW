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
    <main className="flex-1 w-full min-w-0 bg-black flex flex-col">
      <div
        role="tablist"
        aria-label="Periode prediksi"
        className="border-b border-white/[0.09] bg-[#060608] grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.07]"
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
              className={`relative px-4 sm:px-6 py-3.5 flex items-baseline justify-between gap-3 text-left transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#8B5CF6] ${
                isSelected
                  ? 'bg-[#0E0D14]'
                  : 'bg-[#060608] hover:bg-[#0B0B10]'
              }`}
            >
              <span
                className={`font-label text-[12px] font-medium tracking-[0.02em] whitespace-nowrap transition-colors ${
                  isSelected ? 'text-[#EDE9FE]' : 'text-[#8C90A6]'
                }`}
              >
                {PERIOD_LABELS[period]}
              </span>
              <span
                className={`font-mono text-[18px] font-semibold tabular-nums leading-none transition-colors ${
                  isSelected ? 'text-white' : 'text-[#CBD5E1]'
                }`}
              >
                {count}
              </span>
              {isSelected ? (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-[#8B5CF6]"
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
        className="w-full table-scroll flex-1"
      >
        <table className="w-full border-collapse text-left">
          <thead className="sticky top-0 z-10 bg-[#0A0A0D] border-b border-white/[0.1]">
            <tr>
              <th
                scope="col"
                className="py-3.5 px-4 sm:px-6 font-label text-[11.5px] font-semibold text-[#9499B2] tracking-[0.04em] whitespace-nowrap"
              >
                Prediksi
              </th>
              <th
                scope="col"
                className="py-3.5 px-4 sm:px-6 font-label text-[11.5px] font-semibold text-[#9499B2] tracking-[0.04em] text-right whitespace-nowrap"
              >
                Harga beli
              </th>
              <th
                scope="col"
                className="py-3.5 px-4 sm:px-6 font-label text-[11.5px] font-semibold text-[#9499B2] tracking-[0.04em] text-right whitespace-nowrap"
              >
                Harga jual
              </th>
              <th
                scope="col"
                className="py-3.5 px-4 sm:px-6 font-label text-[11.5px] font-semibold text-[#9499B2] tracking-[0.04em] text-right whitespace-nowrap"
              >
                Skor
              </th>
              <th
                scope="col"
                className="py-3.5 px-4 sm:px-6 font-label text-[11.5px] font-semibold text-[#9499B2] tracking-[0.04em] whitespace-nowrap"
              >
                Kekuatan bukti
              </th>
              <th
                scope="col"
                className="py-3.5 px-4 sm:px-6 font-label text-[11.5px] font-semibold text-[#9499B2] tracking-[0.04em] whitespace-nowrap"
              >
                Status
              </th>
              <th
                scope="col"
                className="py-3.5 px-4 sm:px-6 font-label text-[11.5px] font-semibold text-[#9499B2] tracking-[0.04em] text-right whitespace-nowrap"
              >
                Keakuratan
              </th>
            </tr>
          </thead>
          <tbody id="ranking-tbody" className="divide-y divide-white/[0.06]">
            {rows.length === 0 ? (
              <tr className="bg-black">
                <td
                  colSpan={COLUMN_COUNT}
                  data-empty-state="true"
                  className="py-20 px-6 text-center"
                >
                  <div className="w-full inline-flex flex-col sm:flex-row items-center justify-center gap-3.5">
                    <div className="w-9 h-9 shrink-0 rounded-[3px] bg-[#8B5CF6]/10 border border-[#8B5CF6]/25 flex items-center justify-center text-[#A78BFA]">
                      <BarChart3 className="w-4 h-4" strokeWidth={1.7} aria-hidden="true" />
                    </div>
                    <p className="font-body text-[13px] text-[#9499B2] leading-relaxed text-center sm:text-left">
                      {getEmptyStateMessage(meta, periodStats, selectedPeriod)}
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              rows.map((item, idx) => {
                const isRemoved = item.trend === 'REMOVED';
                const rowBg = isRemoved
                  ? 'bg-black'
                  : idx % 2 === 0
                    ? 'bg-[#040406]'
                    : 'bg-[#08080C]';
                const periodLabel = item.predictionPeriod
                  ? PERIOD_LABELS[item.predictionPeriod]
                  : '—';
                const accuracyDisplay = item.accuracyMeasured
                  ? item.accuracy
                  : 'Data belum mencukupi';

                return (
                  <tr
                    key={`${item.predictionPeriod ?? 'ALL'}-${item.ticker}-${idx}`}
                    className={`${rowBg} ${isRemoved ? 'text-[#64687A]' : ''} align-middle`}
                  >
                    <td
                      data-col="prediction"
                      className="py-3.5 px-4 sm:px-6 font-body text-[13px] text-[#E2E8F0] whitespace-nowrap"
                    >
                      {periodLabel}
                    </td>

                    <td
                      data-col="buyPrice"
                      className="py-3.5 px-4 sm:px-6 font-mono text-[13px] text-right text-[#38BDF8] tabular-nums whitespace-nowrap"
                    >
                      {item.buyPrice || '—'}
                    </td>

                    <td
                      data-col="sellPrice"
                      className="py-3.5 px-4 sm:px-6 font-mono text-[13px] text-right text-[#34D399] tabular-nums whitespace-nowrap"
                    >
                      {item.sellPrice || '—'}
                    </td>

                    <td
                      data-col="score"
                      className="py-3.5 px-4 sm:px-6 font-mono text-[13px] font-medium text-right text-[#F1F5F9] tabular-nums whitespace-nowrap"
                    >
                      {item.scoreFormatted}
                    </td>

                    <td
                      data-col="evidenceStrength"
                      className="py-3.5 px-4 sm:px-6 font-mono text-[12px] text-[#CBD5E1] uppercase whitespace-nowrap"
                    >
                      {item.evidenceStrength || '—'}
                    </td>

                    <td
                      data-col="candidateStatus"
                      className="py-3.5 px-4 sm:px-6 font-mono text-[12px] text-[#CBD5E1] uppercase whitespace-nowrap"
                    >
                      {item.candidateStatus || '—'}
                    </td>

                    <td
                      data-col="accuracy"
                      className={`py-3.5 px-4 sm:px-6 font-mono text-[12.5px] text-right tabular-nums whitespace-nowrap ${
                        item.accuracyMeasured ? 'text-[#2DD4BF]' : 'text-[#7F8A9C]'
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
