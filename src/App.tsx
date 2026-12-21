import { RankingTable } from './components/RankingTable';
import { TerminalHeader } from './components/TerminalHeader';
import { ViewAccessOverlay } from './components/ViewAccessOverlay';
import { useSahamData } from './hooks/useSahamData';

export default function App() {
  const {
    meta,
    activeRows,
    activePeriodStats,
    periodCounts,
    selectedPeriod,
    setSelectedPeriod,
    cellChanges,
    rowChanges,
    loadSymbolDetail,
  } = useSahamData();

  return (
    <div className="min-h-dvh flex flex-col bg-background text-on-background p-sm sm:p-xl">
      <ViewAccessOverlay />
      <div className="w-full min-w-0 flex-1 border border-outline bg-surface flex flex-col">
        <TerminalHeader meta={meta} />
        <RankingTable
          rows={activeRows}
          selectedPeriod={selectedPeriod}
          onSelectPeriod={setSelectedPeriod}
          periodCounts={periodCounts}
          meta={meta}
          periodStats={activePeriodStats}
          cellChanges={cellChanges}
          rowChanges={rowChanges}
          onExpandSymbol={(symbol) => {
            void loadSymbolDetail(symbol);
          }}
        />
      </div>
    </div>
  );
}
