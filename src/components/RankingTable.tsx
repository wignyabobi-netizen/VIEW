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
  periodCounts: Record<PredictionPeriod, number>;
  meta: StatusMeta;
  periodStats: PeriodRankingStats;
}

export function getEmptyStateMessage(
  meta: StatusMeta,
  periodStats: PeriodRankingStats
): string {
  if (meta.streamConnectionStatus === 'CONNECTING') {
    return 'MEMUAT DATA SAHAM-INTELLIGENCE...';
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
      return reason ? `DATA KOSONG (EMPTY): ${reason.toUpperCase()}` : 'BELUM ADA DATA';
    }
    if (coverage.status === 'ERROR') {
      return reason ? `ERROR DATA: ${reason.toUpperCase()}` : 'ERROR DATA SAHAM-INTELLIGENCE';
    }
  }
  if (periodStats.totalReceived > 0 && periodStats.eligibleCount === 0) {
    return 'TIDAK ADA DATA MEMENUHI SYARAT';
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
  return 'BELUM ADA DATA';
}

export function RankingTable({
  rows,
  periodCounts,
  meta,
  periodStats,
}: RankingTableProps) {
  return (
    <main className="flex-1 w-full min-w-0 bg-black flex flex-col">
      <div className="border-b border-white/[0.08] bg-[#070709] px-4 sm:px-6 py-3 flex flex-wrap items-center gap-x-5 gap-y-1.5">
        {PERIOD_ORDER.map((period) => (
          <div
            key={period}
            className="inline-flex items-center gap-1.5 whitespace-nowrap font-label text-[12px] text-[#9E9EB5]"
          >
            <span>{PERIOD_LABELS[period]}</span>
            <span className="font-mono text-[11.5px] font-medium text-[#E2E8F0] tabular-nums">
              {periodCounts[period]}
            </span>
          </div>
        ))}
      </div>

      <div id="ranking-tabpanel" className="w-full table-scroll flex-1">
        <table className="w-full border-collapse text-left">
          <thead className="sticky top-0 z-10 bg-[#0A0A0E] border-b border-white/[0.09]">
            <tr>
              <th
                scope="col"
                className="py-3 px-4 sm:px-5 font-label text-[11.5px] font-semibold text-[#8E8EA8] tracking-[0.03em] whitespace-nowrap"
              >
                Prediksi
              </th>
              <th
                scope="col"
                className="py-3 px-4 sm:px-5 font-label text-[11.5px] font-semibold text-[#8E8EA8] tracking-[0.03em] text-right whitespace-nowrap"
              >
                Harga beli
              </th>
              <th
                scope="col"
                className="py-3 px-4 sm:px-5 font-label text-[11.5px] font-semibold text-[#8E8EA8] tracking-[0.03em] text-right whitespace-nowrap"
              >
                Harga jual
              </th>
              <th
                scope="col"
                className="py-3 px-4 sm:px-5 font-label text-[11.5px] font-semibold text-[#8E8EA8] tracking-[0.03em] text-right whitespace-nowrap"
              >
                Skor
              </th>
              <th
                scope="col"
                className="py-3 px-4 sm:px-5 font-label text-[11.5px] font-semibold text-[#8E8EA8] tracking-[0.03em] whitespace-nowrap"
              >
                Kekuatan bukti
              </th>
              <th
                scope="col"
                className="py-3 px-4 sm:px-5 font-label text-[11.5px] font-semibold text-[#8E8EA8] tracking-[0.03em] whitespace-nowrap"
              >
                Status
              </th>
              <th
                scope="col"
                className="py-3 px-4 sm:px-5 font-label text-[11.5px] font-semibold text-[#8E8EA8] tracking-[0.03em] text-right whitespace-nowrap"
              >
                Keakuratan
              </th>
            </tr>
          </thead>
          <tbody id="ranking-tbody" className="divide-y divide-white/[0.05]">
            {rows.length === 0 ? (
              <tr className="bg-transparent">
                <td
                  colSpan={COLUMN_COUNT}
                  data-empty-state="true"
                  className="py-16 px-6 text-center"
                >
                  <div className="w-full inline-flex flex-col sm:flex-row items-center justify-center gap-3">
                    <div className="w-9 h-9 shrink-0 rounded-[3px] bg-[#8B5CF6]/10 border border-[#8B5CF6]/20 flex items-center justify-center text-[#A78BFA]">
                      <BarChart3 className="w-4 h-4" strokeWidth={1.7} aria-hidden="true" />
                    </div>
                    <p className="font-body text-[13px] text-[#A1A1B8] leading-relaxed text-center sm:text-left">
                      {getEmptyStateMessage(meta, periodStats)}
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              rows.map((item, idx) => {
                const isRemoved = item.trend === 'REMOVED';
                const isTop = idx === 0 && !isRemoved;
                const rowBg = isRemoved
                  ? 'bg-black'
                  : isTop
                    ? 'bg-[#0C0C12]'
                    : 'bg-[#050507]';
                const periodLabel = item.predictionPeriod
                  ? PERIOD_LABELS[item.predictionPeriod]
                  : '—';
                const accuracyDisplay = item.accuracyMeasured
                  ? item.accuracy
                  : 'Data belum mencukupi';

                return (
                  <tr
                    key={`${item.predictionPeriod ?? 'ALL'}-${item.ticker}-${idx}`}
                    className={`${rowBg} ${isRemoved ? 'text-[#6C6C86]' : ''} align-middle`}
                  >
                    <td
                      data-col="prediction"
                      className="py-3 px-4 sm:px-5 font-body text-[12.5px] text-[#D4D4E4] whitespace-nowrap"
                    >
                      {periodLabel}
                    </td>

                    <td
                      data-col="buyPrice"
                      className="py-3 px-4 sm:px-5 font-mono text-[12.5px] text-right text-[#38BDF8] tabular-nums whitespace-nowrap"
                    >
                      {item.buyPrice || '—'}
                    </td>

                    <td
                      data-col="sellPrice"
                      className="py-3 px-4 sm:px-5 font-mono text-[12.5px] text-right text-[#34D399] tabular-nums whitespace-nowrap"
                    >
                      {item.sellPrice || '—'}
                    </td>

                    <td
                      data-col="score"
                      className="py-3 px-4 sm:px-5 font-mono text-[12.5px] font-medium text-right text-[#E2E8F0] tabular-nums whitespace-nowrap"
                    >
                      {item.scoreFormatted}
                    </td>

                    <td
                      data-col="evidenceStrength"
                      className="py-3 px-4 sm:px-5 font-mono text-[12px] text-[#A1A1B8] uppercase whitespace-nowrap"
                    >
                      {item.evidenceStrength || '—'}
                    </td>

                    <td
                      data-col="candidateStatus"
                      className="py-3 px-4 sm:px-5 font-mono text-[12px] text-[#A1A1B8] uppercase whitespace-nowrap"
                    >
                      {item.candidateStatus || '—'}
                    </td>

                    <td
                      data-col="accuracy"
                      className={`py-3 px-4 sm:px-5 font-mono text-[12px] text-right tabular-nums whitespace-nowrap ${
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
